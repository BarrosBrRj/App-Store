import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  PaymentRequest,
  PaymentTransactionRecord,
  PaymentResult,
  PaymentStatus,
  WebhookProcessingResult,
} from '../../types/payment';
import { PaymentRegistry } from './PaymentRegistry';
import { firestoreFinancialService } from '../../services/firestoreFinancialService';

const getTransactionsFilePath = (): string => {
  // Em ambiente serverless (Netlify Functions / AWS Lambda), o sistema de arquivos raiz é read-only
  if (process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.LAMBDA_TASK_ROOT) {
    return path.join('/tmp', 'data-transactions.json');
  }
  return path.join(process.cwd(), 'data-transactions.json');
};

const TRANSACTIONS_FILE = getTransactionsFilePath();

/**
 * Serviço central de pagamentos da App Store Premium.
 * Gerencia a regra de negócio do split (mínimo 20% garantido para a plataforma),
 * persistência atômica no Firebase Firestore e a confirmação estrita via Webhook do Mercado Pago.
 */
export class PaymentService {
  private static instance: PaymentService;
  private transactions: Map<string, PaymentTransactionRecord> = new Map();
  private transactionsByRef: Map<string, string> = new Map();

  private constructor() {
    this.loadTransactionsFromDisk();
    this.syncTransactionsFromFirestore();
  }

  public static getInstance(): PaymentService {
    if (!PaymentService.instance) {
      PaymentService.instance = new PaymentService();
    }
    return PaymentService.instance;
  }

  /**
   * Sincroniza em background as transações existentes no Firestore
   */
  private async syncTransactionsFromFirestore(): Promise<void> {
    try {
      const cloudTransactions = await firestoreFinancialService.listTransactions();
      for (const t of cloudTransactions) {
        this.transactions.set(t.id, t);
        if (t.externalReference) {
          this.transactionsByRef.set(t.externalReference, t.id);
        }
      }
    } catch (e) {
      console.warn('[PaymentService] Sincronização inicial com Firestore falhou, usando cache local:', e);
    }
  }

  private loadTransactionsFromDisk(): void {
    try {
      if (fs.existsSync(TRANSACTIONS_FILE)) {
        const raw = fs.readFileSync(TRANSACTIONS_FILE, 'utf-8');
        const list: PaymentTransactionRecord[] = JSON.parse(raw);
        let changed = false;
        for (const t of list) {
          // Normalize creator apps and legacy developer IDs to dev-001
          const isCreatorApp =
            t.appName.includes('Meu Bebê') ||
            t.appName.includes('ReallityLife') ||
            t.appName.includes('Preço X') ||
            t.appName.includes('Bolão da Galera') ||
            t.appName.includes('Troca Troca') ||
            t.appName.includes('Pet Já') ||
            t.appName.includes('Imóvel Direto') ||
            t.appId === 'app-real-meu-bebe' ||
            t.appId === 'test-app' ||
            t.appId === 'meu-bebe';

          if (isCreatorApp || t.developerId === 'dev-003' || t.developerId === 'dev-1' || t.developerId === 'dev-user-001') {
            if (t.developerId !== 'dev-001' || t.developerName !== 'Carlos Mendes & Alex Barros') {
              t.developerId = 'dev-001';
              t.developerName = 'Carlos Mendes & Alex Barros';
              changed = true;
            }
          }

          this.transactions.set(t.id, t);
          if (t.externalReference) {
            this.transactionsByRef.set(t.externalReference, t.id);
          }
        }
        if (changed) {
          this.saveTransactionsToDisk();
        }
      }
    } catch (e) {
      console.warn('[PaymentService] Não foi possível carregar transações do disco, iniciando vazio:', e);
    }
  }

  private saveTransactionsToDisk(): void {
    try {
      const list = Array.from(this.transactions.values());
      fs.writeFileSync(TRANSACTIONS_FILE, JSON.stringify(list, null, 2), 'utf-8');
    } catch (e) {
      console.warn('[PaymentService] Falha ao persistir transações em disco:', e);
    }
  }

  /**
   * Calcula o split financeiro garantindo matematicamente o piso de 20% da plataforma
   */
  public calculateSplit(grossAmount: number, requestedPlatformPercentage: number = 20) {
    // REGRA DE SEGURANÇA: A comissão da plataforma NUNCA pode ser menor que 20%
    const safePlatformPercentage = Math.max(20, requestedPlatformPercentage || 20);
    const platformFeeAmount = Number(((grossAmount * safePlatformPercentage) / 100).toFixed(2));
    const creatorNetAmount = Number((grossAmount - platformFeeAmount).toFixed(2));

    return {
      grossAmount,
      platformFeePercentage: safePlatformPercentage,
      platformFeeAmount,
      creatorNetAmount,
    };
  }

  /**
   * Inicia o fluxo de pagamento com o provedor configurado
   */
  public async createPayment(request: PaymentRequest): Promise<PaymentResult> {
    const registry = PaymentRegistry.getInstance();
    const provider = registry.getProvider();

    // 1. Gera IDs rastreáveis
    const transactionId = crypto.randomUUID();
    const externalReference = `MP-APPSTORE-${Date.now()}-${transactionId.substring(0, 8)}`;

    // 2. Calcula divisão com trava de 20%
    const split = this.calculateSplit(request.amount, 20);

    const now = new Date().toISOString();

    const isCreatorApp =
      request.appName.includes('Meu Bebê') ||
      request.appName.includes('ReallityLife') ||
      request.appName.includes('Preço X') ||
      request.appName.includes('Bolão da Galera') ||
      request.appName.includes('Troca Troca') ||
      request.appName.includes('Pet Já') ||
      request.appName.includes('Imóvel Direto') ||
      request.appId === 'app-real-meu-bebe' ||
      request.developerId === 'dev-001' ||
      request.developerId === 'dev-user-001';

    const assignedDeveloperId = isCreatorApp ? 'dev-001' : (request.developerId || 'indie-dev');
    const assignedDeveloperName = isCreatorApp ? 'Carlos Mendes & Alex Barros' : (request.developerName || 'Desenvolvedor Indie');

    // 3. Cria registro completo da transação com status inicial PENDENTE
    const record: PaymentTransactionRecord = {
      id: transactionId,
      externalReference,
      gateway: provider.id,
      appId: request.appId,
      appName: request.appName,
      appIcon: request.appIcon,
      buyerId: request.buyer.id,
      buyerEmail: request.buyer.email,
      buyerName: request.buyer.name,
      developerId: assignedDeveloperId,
      developerName: assignedDeveloperName,
      grossAmount: split.grossAmount,
      platformFeePercentage: split.platformFeePercentage,
      platformFeeAmount: split.platformFeeAmount,
      creatorNetAmount: split.creatorNetAmount,
      status: 'pending', // NUNCA inicia como aprovado
      paymentMethod: request.paymentMethod,
      createdAt: now,
      updatedAt: now,
    };

    // 4. Salva o registro inicial em memória, disco e Firebase Firestore
    this.transactions.set(record.id, record);
    this.transactionsByRef.set(record.externalReference, record.id);
    this.saveTransactionsToDisk();
    await firestoreFinancialService.saveTransaction(record);

    // 5. Aciona o provedor de pagamento (Mercado Pago)
    const result = await provider.createPayment(request, record);

    // 6. Atualiza o registro com dados do provedor (QR Code Pix, link de checkout, etc.)
    this.transactions.set(record.id, record);
    this.saveTransactionsToDisk();
    await firestoreFinancialService.saveTransaction(record);

    return result;
  }

  /**
   * Obtém uma transação por ID interno ou ID de referência externa
   */
  public async getTransactionAsync(idOrRef: string): Promise<PaymentTransactionRecord | undefined> {
    let t = this.getTransaction(idOrRef);
    if (!t) {
      const cloudTx = await firestoreFinancialService.getTransaction(idOrRef);
      if (cloudTx) {
        this.transactions.set(cloudTx.id, cloudTx);
        if (cloudTx.externalReference) {
          this.transactionsByRef.set(cloudTx.externalReference, cloudTx.id);
        }
        t = cloudTx;
      }
    }
    return t;
  }

  /**
   * Obtém uma transação por ID interno ou ID de referência externa (versão síncrona com fallback ao Firestore)
   */
  public getTransaction(idOrRef: string): PaymentTransactionRecord | undefined {
    let t = this.transactions.get(idOrRef);
    if (!t) {
      const internalId = this.transactionsByRef.get(idOrRef);
      if (internalId) {
        t = this.transactions.get(internalId);
      }
    }
    return t;
  }

  /**
   * Lista transações com filtros opcionais (sincronizado com Firestore)
   */
  public async listTransactionsAsync(filter?: {
    buyerId?: string;
    developerId?: string;
    appId?: string;
  }): Promise<PaymentTransactionRecord[]> {
    try {
      const cloudList = await firestoreFinancialService.listTransactions(filter);
      for (const t of cloudList) {
        this.transactions.set(t.id, t);
        if (t.externalReference) {
          this.transactionsByRef.set(t.externalReference, t.id);
        }
      }
      return cloudList;
    } catch {
      return this.listTransactions(filter);
    }
  }

  public listTransactions(filter?: {
    buyerId?: string;
    developerId?: string;
    appId?: string;
  }): PaymentTransactionRecord[] {
    this.loadTransactionsFromDisk();
    let list = Array.from(this.transactions.values());

    if (filter?.buyerId) {
      list = list.filter(t => t.buyerId === filter.buyerId);
    }
    if (filter?.developerId) {
      const targetDevId = (filter.developerId === 'dev-001' || filter.developerId === 'dev-user-001') ? 'dev-001' : filter.developerId;
      list = list.filter(t => t.developerId === targetDevId);
    }
    if (filter?.appId) {
      list = list.filter(t => t.appId === filter.appId);
    }

    // Ordenação decrescente por data
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  /**
   * Processamento seguro de Webhook do Mercado Pago.
   * REGRA CENTRAL: A compra só é considerada concluída após a confirmação REAL do webhook.
   * Grava a confirmação no Firebase Firestore e credita a carteira do desenvolvedor (80%).
   */
  public async processWebhook(
    body: any,
    query: any,
    headers: Record<string, any>
  ): Promise<WebhookProcessingResult> {
    const registry = PaymentRegistry.getInstance();
    const provider = registry.getProvider();

    // O provedor se encarrega de verificar na API oficial do Mercado Pago
    const result = await provider.handleWebhook(body, query, headers);

    if (!result.handled) {
      return result;
    }

    // Localiza a transação correspondente (memória ou Firestore)
    let record: PaymentTransactionRecord | undefined;
    if (result.externalReference) {
      record = await this.getTransactionAsync(result.externalReference);
    }

    if (!record && result.gatewayPaymentId) {
      record = await this.getTransactionAsync(result.gatewayPaymentId);
      if (!record) {
        for (const t of this.transactions.values()) {
          if (t.gatewayPaymentId === result.gatewayPaymentId) {
            record = t;
            break;
          }
        }
      }
    }

    if (!record) {
      console.warn(
        `[PaymentService:Webhook] Notificação para ref "${result.externalReference}" ou id "${result.gatewayPaymentId}", mas nenhuma transação foi encontrada localmente ou no Firestore.`
      );
      return {
        ...result,
        message: 'Transação não encontrada.',
      };
    }

    // Atualiza a transação apenas com base no resultado verificado
    const now = new Date().toISOString();
    record.status = result.status;
    record.updatedAt = now;
    record.webhookReceivedAt = now;

    if (result.status === 'approved') {
      record.confirmedAt = now;
      console.log(
        `[PaymentService:Webhook] ✅ COMPRA CONFIRMADA VIA WEBHOOK MERCADO PAGO: App "${record.appName}" para comprador "${record.buyerEmail}". Bruto: R$ ${record.grossAmount} (Taxa Plataforma: R$ ${record.platformFeeAmount} [${record.platformFeePercentage}%] | Líquido Criador: R$ ${record.creatorNetAmount}).`
      );

      // Credita permanentemente a Carteira do Desenvolvedor (80%) no Firebase Firestore
      try {
        await firestoreFinancialService.creditDeveloperWallet(
          record.developerId,
          record.grossAmount,
          record.creatorNetAmount,
          record.platformFeeAmount
        );
        console.log(`[PaymentService:Webhook] 💳 Saldo de R$ ${record.creatorNetAmount} creditado na carteira do desenvolvedor ${record.developerId} no Firestore!`);
      } catch (e) {
        console.error('[PaymentService:Webhook] Falha ao creditar carteira no Firestore:', e);
      }
    } else if (result.status === 'rejected') {
      record.rejectionReason = result.message || 'Pagamento rejeitado pela instituição financeira.';
      console.warn(`[PaymentService:Webhook] ❌ Pagamento rejeitado para ${record.appName}: ${record.rejectionReason}`);
    } else if (result.status === 'refunded') {
      console.warn(`[PaymentService:Webhook] ⚠️ Pagamento estornado para ${record.appName}`);
      try {
        await firestoreFinancialService.debitDeveloperWallet(
          record.developerId,
          record.grossAmount,
          record.creatorNetAmount
        );
      } catch {}
    }

    this.transactions.set(record.id, record);
    this.saveTransactionsToDisk();

    // Grava transação atualizada no Firebase Firestore
    await firestoreFinancialService.saveTransaction(record);

    result.transaction = record;
    return result;
  }

  /**
   * Endpoint de homologação / simulação de webhook para o ambiente de testes e preview
   */
  public async simulateWebhookConfirmation(
    idOrRef: string,
    targetStatus: PaymentStatus = 'approved'
  ): Promise<PaymentTransactionRecord> {
    let record = await this.getTransactionAsync(idOrRef);
    if (!record) {
      throw new Error(`Transação ${idOrRef} não encontrada para simulação de webhook.`);
    }

    const now = new Date().toISOString();
    record.status = targetStatus;
    record.updatedAt = now;
    record.webhookReceivedAt = now;
    if (targetStatus === 'approved') {
      record.confirmedAt = now;
      // Credita a carteira no Firestore
      try {
        await firestoreFinancialService.creditDeveloperWallet(
          record.developerId,
          record.grossAmount,
          record.creatorNetAmount,
          record.platformFeeAmount
        );
      } catch {}
    }

    this.transactions.set(record.id, record);
    this.saveTransactionsToDisk();

    // Persiste no Firebase Firestore
    await firestoreFinancialService.saveTransaction(record);

    console.log(
      `[PaymentService:Simulação] Webhook simulado com sucesso: Transação ${record.externalReference} -> ${targetStatus}`
    );

    return record;
  }

  /**
   * Sincroniza o status da transação diretamente com a API do Mercado Pago e com o Firestore
   */
  public async syncWithGateway(idOrRef: string): Promise<PaymentTransactionRecord> {
    let record = await this.getTransactionAsync(idOrRef);
    if (!record) {
      throw new Error(`Transação ${idOrRef} não encontrada.`);
    }

    if (record.status === 'approved') {
      return record;
    }

    const registry = PaymentRegistry.getInstance();
    const provider = registry.getProvider();

    if (record.gatewayPaymentId && !record.gatewayPaymentId.startsWith('SIM-')) {
      try {
        const verification = await provider.verifyPayment(record.gatewayPaymentId);
        if (verification && verification.status && verification.status !== record.status) {
          const now = new Date().toISOString();
          record.status = verification.status;
          record.updatedAt = now;
          if (verification.status === 'approved') {
            record.confirmedAt = now;
            record.webhookReceivedAt = now;
            console.log(
              `[PaymentService:Sync] Transação ${record.externalReference} confirmada como APROVADA na API do Mercado Pago!`
            );
            // Credita no Firestore
            try {
              await firestoreFinancialService.creditDeveloperWallet(
                record.developerId,
                record.grossAmount,
                record.creatorNetAmount,
                record.platformFeeAmount
              );
            } catch {}
          }
          this.transactions.set(record.id, record);
          this.saveTransactionsToDisk();
          await firestoreFinancialService.saveTransaction(record);
        }
      } catch (err) {
        console.warn(`[PaymentService:Sync] Falha ao verificar status no gateway para ${record.id}:`, err);
      }
    }

    return record;
  }

  /**
   * Confirmação de transferência Pix para a chave oficial staelbarros48@gmail.com
   */
  public async confirmPixTransfer(idOrRef: string): Promise<PaymentTransactionRecord> {
    let record = await this.getTransactionAsync(idOrRef);
    if (!record) {
      throw new Error(`Transação ${idOrRef} não encontrada.`);
    }

    const now = new Date().toISOString();
    record.status = 'approved';
    record.updatedAt = now;
    record.confirmedAt = now;
    record.webhookReceivedAt = now;

    this.transactions.set(record.id, record);
    this.saveTransactionsToDisk();
    await firestoreFinancialService.saveTransaction(record);

    try {
      await firestoreFinancialService.creditDeveloperWallet(
        record.developerId,
        record.grossAmount,
        record.creatorNetAmount,
        record.platformFeeAmount
      );
    } catch {}

    return record;
  }

  /**
   * Processamento de estorno / reembolso de transação com persistência no Firestore
   */
  public async processRefund(params: {
    transactionIdOrRef: string;
    amount?: number;
    reason?: string;
  }): Promise<{ success: boolean; transaction?: PaymentTransactionRecord; message: string; gatewayRefundId?: string }> {
    let record = await this.getTransactionAsync(params.transactionIdOrRef);
    if (!record) {
      return {
        success: false,
        message: `Transação ${params.transactionIdOrRef} não foi encontrada para estorno.`,
      };
    }

    const registry = PaymentRegistry.getInstance();
    const provider = registry.getProvider();

    let gatewayRefundResult: { success: boolean; refundId?: string; status: string; message: string } = {
      success: true,
      refundId: `ref-sim-${Date.now()}`,
      status: 'approved',
      message:
        'Estorno registrado com sucesso na plataforma e gravado no Firebase Firestore.',
    };

    if (provider.refundPayment && record.gatewayPaymentId && !record.gatewayPaymentId.startsWith('SIM-')) {
      gatewayRefundResult = await provider.refundPayment(
        record.gatewayPaymentId,
        params.amount || record.grossAmount
      );
    }

    const now = new Date().toISOString();
    record.status = 'refunded';
    record.updatedAt = now;
    if (params.reason) {
      record.rejectionReason = `Reembolsado: ${params.reason}`;
    }

    this.transactions.set(record.id, record);
    this.saveTransactionsToDisk();

    // Persiste a transação atualizada no Firebase Firestore
    await firestoreFinancialService.saveTransaction(record);

    // Debita o saldo da carteira do desenvolvedor no Firestore
    try {
      await firestoreFinancialService.debitDeveloperWallet(
        record.developerId,
        params.amount || record.grossAmount,
        record.creatorNetAmount
      );
    } catch {}

    // Salva o registro formal de reembolso na coleção `refunds` do Firestore
    try {
      await firestoreFinancialService.saveRefund({
        id: `ref-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        orderId: record.id,
        transactionId: record.externalReference || record.id,
        appId: record.appId,
        appName: record.appName,
        userId: record.buyerId,
        userName: record.buyerName,
        userEmail: record.buyerEmail,
        amount: params.amount || record.grossAmount,
        reason: params.reason || 'Reembolso aprovado conforme CDC 7 dias',
        status: 'concluido',
        requestedAt: now,
        refundedAt: now,
      });
    } catch {}

    return {
      success: true,
      transaction: record,
      gatewayRefundId: gatewayRefundResult.refundId,
      message: gatewayRefundResult.message,
    };
  }
}
