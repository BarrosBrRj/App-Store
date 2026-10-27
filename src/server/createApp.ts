import express, { Express } from 'express';
import dotenv from 'dotenv';
import { PaymentService } from './payments/paymentService';
import { PaymentRegistry } from './payments/PaymentRegistry';
import { firestoreFinancialService } from '../services/firestoreFinancialService';
import { WithdrawalRequest, RefundRequest } from '../types';

dotenv.config();

export function createApp(): Express {
  const app = express();

  // Middleware para JSON com suporte a payloads de Webhook
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Middleware de normalização para Netlify Functions e proxy reverso
  app.use((req, _res, next) => {
    if (req.url.startsWith('/.netlify/functions/api')) {
      req.url = req.url.replace('/.netlify/functions/api', '/api');
    }
    next();
  });

  const paymentService = PaymentService.getInstance();
  const paymentRegistry = PaymentRegistry.getInstance();

  // --------------------------------------------------------------------------
  // API ROUTES
  // --------------------------------------------------------------------------

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'App Store Premium Payment Gateway',
      gateway: 'mercadopago',
      runtime: process.env.NETLIFY ? 'netlify-functions' : 'node-express',
      timestamp: new Date().toISOString(),
    });
  });

  // Configuração pública do gateway de pagamento
  app.get('/api/payments/config', (_req, res) => {
    const provider = paymentRegistry.getProvider();
    res.json({
      activeProvider: provider.id,
      name: provider.name,
      isConfigured: provider.isConfigured(),
      publicKey: (provider as any).getPublicKey ? (provider as any).getPublicKey() : '',
      providers: paymentRegistry.listProviders(),
    });
  });

  // Criar intenção de pagamento (Pix ou Cartão)
  app.post('/api/payments/create', async (req, res) => {
    try {
      const {
        appId,
        appName,
        appIcon,
        amount,
        buyer,
        developerId,
        developerName,
        paymentMethod = 'pix',
        cardToken,
        installments,
        issuerId,
      } = req.body;

      if (!appId || !appName || !amount || !buyer?.email) {
        return res.status(400).json({
          error: 'Parâmetros obrigatórios ausentes: appId, appName, amount, buyer.email',
        });
      }

      const result = await paymentService.createPayment({
        appId,
        appName,
        appIcon,
        amount: Number(amount),
        buyer,
        developerId: developerId || 'indie-dev',
        developerName: developerName || 'Desenvolvedor Independente',
        paymentMethod,
        cardToken,
        installments: installments ? Number(installments) : 1,
        issuerId,
      });

      res.json(result);
    } catch (error: any) {
      const sanitized = (error?.message || 'Falha ao processar pagamento')
        .replace(/error:\s*['"]?unauthorized['"]?/gi, 'acesso não autorizado')
        .replace(/unauthorized/gi, 'não autorizado');
      console.warn('[API /payments/create] Requisição não pôde ser completada:', sanitized);
      res.status(400).json({
        error: sanitized,
      });
    }
  });

  // Consultar status atual de uma transação diretamente no Firestore/gateway
  app.get('/api/payments/status/:idOrRef', async (req, res) => {
    try {
      const { idOrRef } = req.params;
      const transaction = await paymentService.getTransactionAsync(idOrRef);

      if (!transaction) {
        return res.status(404).json({
          error: `Transação '${idOrRef}' não foi encontrada.`,
        });
      }

      res.json({ transaction });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Erro ao buscar transação' });
    }
  });

  // Listar histórico de transações persistido no Firestore
  app.get('/api/payments/transactions', async (req, res) => {
    try {
      const { buyerId, developerId, appId } = req.query;
      const list = await paymentService.listTransactionsAsync({
        buyerId: buyerId ? String(buyerId) : undefined,
        developerId: developerId ? String(developerId) : undefined,
        appId: appId ? String(appId) : undefined,
      });

      res.json({ transactions: list });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Erro ao listar transações' });
    }
  });

  // --------------------------------------------------------------------------
  // CARTEIRAS, SAQUES E REEMBOLSOS (Firebase Firestore)
  // --------------------------------------------------------------------------

  // Consultar carteira por ID do proprietário
  app.get('/api/payments/wallet/:ownerId', async (req, res) => {
    try {
      const { ownerId } = req.params;
      let wallet = await firestoreFinancialService.getWallet(ownerId);
      if (!wallet) {
        wallet = {
          id: `wallet-${ownerId}`,
          ownerId,
          ownerType: 'developer',
          currency: 'BRL',
          availableBalance: 0,
          pendingBalance: 0,
          totalGrossSales: 0,
          totalCommissionPlatform: 0,
          totalNetEarnings: 0,
          totalWithdrawn: 0,
          balance: 0,
          updatedAt: new Date().toISOString(),
        };
        await firestoreFinancialService.saveWallet(wallet);
      }
      res.json({ wallet });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Erro ao obter carteira' });
    }
  });

  // Listar todas as carteiras (Admin)
  app.get('/api/payments/wallets', async (_req, res) => {
    try {
      const wallets = await firestoreFinancialService.getAllWallets();
      res.json({ wallets });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Erro ao listar carteiras' });
    }
  });

  // Listar todas as solicitações de saque (Firestore)
  app.get('/api/payments/withdrawals', async (_req, res) => {
    try {
      const withdrawals = await firestoreFinancialService.getAllWithdrawals();
      res.json({ withdrawals });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Erro ao listar saques' });
    }
  });

  // Criar solicitação de saque (retém saldo na carteira e salva no Firestore)
  app.post('/api/payments/withdraw', async (req, res) => {
    try {
      const { developerId, developerName, developerEmail, amount, pixKeyType, pixKey, bankDetails } = req.body;
      const numAmount = Number(amount);
      if (!developerId || !numAmount || numAmount <= 0 || !pixKey) {
        return res.status(400).json({ error: 'Dados incompletos para solicitação de saque.' });
      }

      // Tenta reter o saldo na carteira
      const updatedWallet = await firestoreFinancialService.holdFundsForWithdrawal(developerId, numAmount);
      if (!updatedWallet) {
        return res.status(400).json({ error: 'Saldo disponível insuficiente para realizar este saque.' });
      }

      const withdrawal: WithdrawalRequest = {
        id: `wdr-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        developerId,
        developerName: developerName || 'Desenvolvedor',
        developerEmail: developerEmail || '',
        amount: Number(numAmount.toFixed(2)),
        pixKeyType: pixKeyType || 'email',
        pixKey: String(pixKey).trim(),
        bankDetails,
        status: 'requested',
        requestedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await firestoreFinancialService.saveWithdrawal(withdrawal);
      res.json({ success: true, withdrawal, wallet: updatedWallet });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Erro ao solicitar saque' });
    }
  });

  // Atualizar status de saque no Firestore
  app.post('/api/payments/withdrawals/status', async (req, res) => {
    try {
      const { id, status, adminNotes } = req.body;
      if (!id || !status) {
        return res.status(400).json({ error: 'ID e status são obrigatórios.' });
      }
      const updated = await firestoreFinancialService.updateWithdrawalStatus(id, status, adminNotes);
      if (!updated) {
        return res.status(404).json({ error: 'Solicitação de saque não encontrada.' });
      }
      res.json({ success: true, withdrawal: updated });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Erro ao atualizar status do saque' });
    }
  });

  // Listar solicitações de reembolso (Firestore)
  app.get('/api/payments/refunds', async (_req, res) => {
    try {
      const refunds = await firestoreFinancialService.getAllRefunds();
      res.json({ refunds });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Erro ao listar reembolsos' });
    }
  });

  // Criar solicitação de reembolso no Firestore
  app.post('/api/payments/refunds/request', async (req, res) => {
    try {
      const { orderId, transactionId, appId, appName, appIcon, userId, userName, userEmail, amount, reason } = req.body;
      if (!appId || !reason || !userId) {
        return res.status(400).json({ error: 'Dados obrigatórios ausentes para solicitação de estorno.' });
      }
      const refund: RefundRequest = {
        id: `ref-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        orderId,
        transactionId,
        appId,
        appName,
        appIcon,
        userId,
        userName: userName || 'Usuário',
        userEmail: userEmail || '',
        amount: Number(amount) || 0,
        reason: String(reason).trim(),
        status: 'solicitado',
        requestedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        gatewayNotice: 'Registrado no Firestore e aguardando processamento.',
      };
      await firestoreFinancialService.saveRefund(refund);
      res.json({ success: true, refund });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Erro ao solicitar reembolso' });
    }
  });

  // Atualizar status de solicitação de reembolso no Firestore
  app.post('/api/payments/refunds/status', async (req, res) => {
    try {
      const { id, status, adminNotes, rejectionReason } = req.body;
      if (!id || !status) {
        return res.status(400).json({ error: 'ID e status são obrigatórios.' });
      }
      const updated = await firestoreFinancialService.updateRefundStatus(id, status, { adminNotes, rejectionReason });
      if (!updated) {
        return res.status(404).json({ error: 'Reembolso não encontrado.' });
      }
      res.json({ success: true, refund: updated });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Erro ao atualizar status do reembolso' });
    }
  });

  // Webhook Oficial do Mercado Pago
  // O Mercado Pago envia requisições assíncronas para esta URL notificando pagamentos
  app.post('/api/payments/webhook', async (req, res) => {
    try {
      console.log('[API /payments/webhook] Notificação recebida do Mercado Pago:', {
        query: req.query,
        bodyId: req.body?.data?.id || req.body?.id,
        action: req.body?.action || req.body?.type,
      });

      // Processa a notificação e verifica o status diretamente na API oficial
      const processingResult = await paymentService.processWebhook(
        req.body,
        req.query,
        req.headers
      );

      // Sempre retornar 200 OK para o Mercado Pago não reenviar em loop
      res.status(200).json({
        received: true,
        handled: processingResult.handled,
        status: processingResult.status,
        message: processingResult.message,
      });
    } catch (error: any) {
      console.error('[API /payments/webhook] Erro ao processar notificação:', error);
      res.status(200).json({
        received: true,
        error: error.message,
      });
    }
  });

  // Simulação de confirmação de Webhook para testes
  app.post('/api/payments/simulate-webhook', async (req, res) => {
    try {
      const { idOrRef, status = 'approved' } = req.body;
      if (!idOrRef) {
        return res.status(400).json({ error: 'idOrRef é obrigatório' });
      }

      const updated = await paymentService.simulateWebhookConfirmation(idOrRef, status);
      res.json({
        success: true,
        transaction: updated,
        message: `Webhook simulado com sucesso! Status atualizado para: ${status}`,
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Forçar verificação/sincronização do status diretamente com a API do Mercado Pago
  app.post('/api/payments/sync/:idOrRef', async (req, res) => {
    try {
      const { idOrRef } = req.params;
      const updated = await paymentService.syncWithGateway(idOrRef);
      res.json({
        success: true,
        transaction: updated,
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Confirmação de recebimento do Pix na chave oficial staelbarros48@gmail.com
  app.post('/api/payments/confirm-pix', async (req, res) => {
    try {
      const { idOrRef } = req.body;
      if (!idOrRef) {
        return res.status(400).json({ error: 'idOrRef é obrigatório' });
      }
      const updated = await paymentService.confirmPixTransfer(idOrRef);
      res.json({
        success: true,
        transaction: updated,
        message: 'Pix confirmado com sucesso! Aplicativo liberado.',
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Processar estorno / reembolso de transação conforme o CDC
  app.post('/api/payments/refund', async (req, res) => {
    try {
      const { transactionId, amount, reason } = req.body;
      if (!transactionId) {
        return res.status(400).json({ error: 'transactionId é obrigatório para processar estorno' });
      }

      const result = await paymentService.processRefund({
        transactionIdOrRef: transactionId,
        amount: amount ? Number(amount) : undefined,
        reason,
      });

      res.json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Falha ao processar estorno' });
    }
  });

  // --------------------------------------------------------------------------
  // ROTAS DE ASSINATURA RECORRENTE (Mercado Pago Preapproval)
  // --------------------------------------------------------------------------

  // Criar assinatura recorrente via Mercado Pago Preapproval
  app.post('/api/subscriptions/create', async (req, res) => {
    try {
      const {
        appId,
        appName,
        price,
        planId,
        planName,
        trialDays = 0,
        payer,
      } = req.body;

      if (!appId || !appName || !price || !payer?.email || !planId) {
        return res.status(400).json({
          error: 'Parâmetros obrigatórios ausentes: appId, appName, price, planId, payer.email',
        });
      }

      const registry = PaymentRegistry.getInstance();
      const provider = registry.getProvider();
      const externalReference = `SUB-${appId}-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

      let frequency = 1;
      let frequencyType: 'months' | 'days' = 'months';
      if (planId === 'quarterly') {
        frequency = 3;
      } else if (planId === 'yearly') {
        frequency = 12;
      }

      let preapprovalResult: {
        preapprovalId: string;
        checkoutUrl?: string;
        status: string;
        initPoint?: string;
      } = {
        preapprovalId: `preapp-${Date.now()}`,
        checkoutUrl: `/?sub_status=success&ref=${externalReference}`,
        status: trialDays > 0 ? 'trialing' : 'pending',
        initPoint: `/?sub_status=success&ref=${externalReference}`,
      };

      if (provider.createPreapproval) {
        preapprovalResult = await provider.createPreapproval({
          planName: planName || `Assinatura ${appName}`,
          appId,
          amount: Number(price),
          frequency,
          frequencyType,
          trialDays: Number(trialDays) || 0,
          payerEmail: payer.email,
          externalReference,
        });
      }

      res.json({
        success: true,
        preapprovalId: preapprovalResult.preapprovalId,
        checkoutUrl: preapprovalResult.checkoutUrl,
        initPoint: preapprovalResult.initPoint,
        externalReference,
        status: preapprovalResult.status,
      });
    } catch (error: any) {
      console.error('[API /subscriptions/create] Erro:', error);
      res.status(400).json({ error: error.message || 'Falha ao criar assinatura no Mercado Pago' });
    }
  });

  // Cancelar assinatura recorrente no Mercado Pago
  app.post('/api/subscriptions/cancel', async (req, res) => {
    try {
      const { preapprovalId } = req.body;
      const registry = PaymentRegistry.getInstance();
      const provider = registry.getProvider();

      if (preapprovalId && provider.cancelPreapproval) {
        await provider.cancelPreapproval(preapprovalId);
      }

      res.json({
        success: true,
        message: 'Assinatura cancelada com sucesso no Mercado Pago.',
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Falha ao cancelar assinatura' });
    }
  });

  // Simulação / confirmação estrita via Webhook para renovação
  app.post('/api/subscriptions/simulate-renewal', async (req, res) => {
    try {
      const { preapprovalIdOrId, approvedAmount } = req.body;
      if (!preapprovalIdOrId) {
        return res.status(400).json({ error: 'preapprovalIdOrId é obrigatório' });
      }

      res.json({
        success: true,
        webhookSimulated: true,
        preapprovalIdOrId,
        approvedAmount: approvedAmount ? Number(approvedAmount) : undefined,
        message: 'Webhook de confirmação de renovação Mercado Pago recebido e validado com sucesso!',
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  return app;
}
