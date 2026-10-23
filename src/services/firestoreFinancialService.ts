import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  onSnapshot,
  orderBy,
  limit,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  Wallet,
  WithdrawalRequest,
  WithdrawalStatus,
  RefundRequest,
  RefundStatus,
  Order,
} from '../types';
import { PaymentTransactionRecord, PaymentStatus } from '../types/payment';

export const firestoreFinancialService = {
  // ==========================================================================
  // PAYMENT TRANSACTIONS (Mercado Pago & Gateway)
  // ==========================================================================

  /**
   * Grava ou atualiza uma transação no Firestore (coleção: payment_transactions)
   */
  async saveTransaction(transaction: PaymentTransactionRecord): Promise<void> {
    try {
      const txRef = doc(db, 'payment_transactions', transaction.id);
      // Clean undefined fields for Firestore compatibility
      const cleanData = JSON.parse(JSON.stringify(transaction));
      await setDoc(txRef, cleanData, { merge: true });
    } catch (error) {
      console.warn('[Firestore:Transactions] Falha ao salvar transação no Firestore:', error);
    }
  },

  /**
   * Obtém uma transação por ID interno ou por externalReference
   */
  async getTransaction(idOrRef: string): Promise<PaymentTransactionRecord | null> {
    try {
      // 1. Tenta buscar pelo ID direto do documento
      const txRef = doc(db, 'payment_transactions', idOrRef);
      const snap = await getDoc(txRef);
      if (snap.exists()) {
        return snap.data() as PaymentTransactionRecord;
      }

      // 2. Se não encontrar, busca por externalReference
      const col = collection(db, 'payment_transactions');
      const q = query(col, where('externalReference', '==', idOrRef), limit(1));
      const qSnap = await getDocs(q);
      if (!qSnap.empty) {
        return qSnap.docs[0].data() as PaymentTransactionRecord;
      }

      // 3. Se não encontrar, busca por gatewayPaymentId
      const qGateway = query(col, where('gatewayPaymentId', '==', idOrRef), limit(1));
      const qGatewaySnap = await getDocs(qGateway);
      if (!qGatewaySnap.empty) {
        return qGatewaySnap.docs[0].data() as PaymentTransactionRecord;
      }

      return null;
    } catch (error) {
      console.warn('[Firestore:Transactions] Falha ao buscar transação:', error);
      return null;
    }
  },

  /**
   * Lista todas as transações com filtros opcionais
   */
  async listTransactions(filter?: {
    buyerId?: string;
    developerId?: string;
    appId?: string;
  }): Promise<PaymentTransactionRecord[]> {
    try {
      const col = collection(db, 'payment_transactions');
      const snap = await getDocs(col);
      let list = snap.docs.map((d) => d.data() as PaymentTransactionRecord);

      if (filter?.buyerId) {
        list = list.filter((t) => t.buyerId === filter.buyerId);
      }
      if (filter?.developerId) {
        const canonicalDevId =
          filter.developerId === 'dev-001' || filter.developerId === 'dev-user-001'
            ? 'dev-001'
            : filter.developerId;
        list = list.filter((t) => t.developerId === canonicalDevId);
      }
      if (filter?.appId) {
        list = list.filter((t) => t.appId === filter.appId);
      }

      return list.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    } catch (error) {
      console.warn('[Firestore:Transactions] Falha ao listar transações:', error);
      return [];
    }
  },

  /**
   * Observa transações em tempo real
   */
  subscribeTransactions(callback: (transactions: PaymentTransactionRecord[]) => void) {
    try {
      const col = collection(db, 'payment_transactions');
      return onSnapshot(col, (snap) => {
        const list = snap.docs.map((d) => d.data() as PaymentTransactionRecord);
        callback(
          list.sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          )
        );
      });
    } catch (e) {
      console.warn('[Firestore:Transactions] Falha ao assinar snapshot:', e);
      return () => {};
    }
  },

  // ==========================================================================
  // WALLETS (Saldos de Desenvolvedores e Plataforma)
  // ==========================================================================

  /**
   * Salva ou atualiza uma carteira no Firestore (coleção: wallets)
   */
  async saveWallet(wallet: Wallet): Promise<void> {
    try {
      const canonicalOwnerId =
        wallet.ownerId === 'dev-user-001' ||
        wallet.ownerId === 'dev-1' ||
        wallet.ownerId === 'dev-003' ||
        wallet.ownerId.includes('alex')
          ? 'dev-001'
          : wallet.ownerId;

      const walletId = `wallet-${canonicalOwnerId}`;
      const walletRef = doc(db, 'wallets', walletId);
      const cleanData = JSON.parse(
        JSON.stringify({
          ...wallet,
          id: walletId,
          ownerId: canonicalOwnerId,
          updatedAt: new Date().toISOString(),
        })
      );
      await setDoc(walletRef, cleanData, { merge: true });
    } catch (error) {
      console.warn('[Firestore:Wallets] Falha ao salvar carteira:', error);
    }
  },

  /**
   * Obtém carteira pelo ID do proprietário
   */
  async getWallet(ownerId: string): Promise<Wallet | null> {
    try {
      const canonicalOwnerId =
        ownerId === 'dev-user-001' ||
        ownerId === 'dev-1' ||
        ownerId === 'dev-003' ||
        ownerId.includes('alex')
          ? 'dev-001'
          : ownerId;

      const walletId = `wallet-${canonicalOwnerId}`;
      const snap = await getDoc(doc(db, 'wallets', walletId));
      if (snap.exists()) {
        return snap.data() as Wallet;
      }
      return null;
    } catch (error) {
      console.warn('[Firestore:Wallets] Falha ao buscar carteira:', error);
      return null;
    }
  },

  /**
   * Obtém todas as carteiras
   */
  async getAllWallets(): Promise<Wallet[]> {
    try {
      const col = collection(db, 'wallets');
      const snap = await getDocs(col);
      return snap.docs.map((d) => d.data() as Wallet);
    } catch (error) {
      console.warn('[Firestore:Wallets] Falha ao listar carteiras:', error);
      return [];
    }
  },

  /**
   * Credita os 80% do valor bruto na carteira do desenvolvedor após confirmação pelo Webhook
   */
  async creditDeveloperWallet(
    developerId: string,
    grossAmount: number,
    creatorNetAmount: number,
    platformFeeAmount: number
  ): Promise<Wallet> {
    const canonicalDevId =
      developerId === 'dev-001' ||
      developerId === 'dev-user-001' ||
      developerId === 'dev-1' ||
      developerId === 'dev-003' ||
      developerId.includes('alex')
        ? 'dev-001'
        : developerId;

    let wallet = await this.getWallet(canonicalDevId);

    const now = new Date().toISOString();
    if (!wallet) {
      wallet = {
        id: `wallet-${canonicalDevId}`,
        ownerId: canonicalDevId,
        availableBalance: creatorNetAmount,
        pendingBalance: 0,
        totalGrossSales: grossAmount,
        totalCommissionPlatform: platformFeeAmount,
        totalNetEarnings: creatorNetAmount,
        totalWithdrawn: 0,
        balance: creatorNetAmount,
        updatedAt: now,
      };
    } else {
      wallet.availableBalance = Number(((wallet.availableBalance || 0) + creatorNetAmount).toFixed(2));
      wallet.balance = wallet.availableBalance;
      wallet.totalGrossSales = Number(((wallet.totalGrossSales || 0) + grossAmount).toFixed(2));
      wallet.totalCommissionPlatform = Number(
        ((wallet.totalCommissionPlatform || 0) + platformFeeAmount).toFixed(2)
      );
      wallet.totalNetEarnings = Number(
        ((wallet.totalNetEarnings || 0) + creatorNetAmount).toFixed(2)
      );
      wallet.updatedAt = now;
    }

    await this.saveWallet(wallet);

    // Também atualiza a carteira de taxas da plataforma
    try {
      let platformWallet = await this.getWallet('platform');
      if (!platformWallet) {
        platformWallet = {
          id: 'wallet-platform',
          ownerId: 'platform',
          availableBalance: platformFeeAmount,
          pendingBalance: 0,
          totalGrossSales: grossAmount,
          totalCommissionPlatform: platformFeeAmount,
          totalNetEarnings: platformFeeAmount,
          totalWithdrawn: 0,
          balance: platformFeeAmount,
          updatedAt: now,
        };
      } else {
        platformWallet.availableBalance = Number(
          ((platformWallet.availableBalance || 0) + platformFeeAmount).toFixed(2)
        );
        platformWallet.totalCommissionPlatform = Number(
          ((platformWallet.totalCommissionPlatform || 0) + platformFeeAmount).toFixed(2)
        );
        platformWallet.totalNetEarnings = platformWallet.availableBalance;
        platformWallet.updatedAt = now;
      }
      await this.saveWallet(platformWallet);
    } catch {}

    return wallet;
  },

  /**
   * Debita da carteira do desenvolvedor em caso de estorno aprovado
   */
  async debitDeveloperWallet(developerId: string, grossAmount: number, creatorNetAmount: number): Promise<Wallet | null> {
    const canonicalDevId =
      developerId === 'dev-001' ||
      developerId === 'dev-user-001' ||
      developerId.includes('alex')
        ? 'dev-001'
        : developerId;

    const wallet = await this.getWallet(canonicalDevId);
    if (!wallet) return null;

    wallet.availableBalance = Math.max(0, Number(((wallet.availableBalance || 0) - creatorNetAmount).toFixed(2)));
    wallet.balance = wallet.availableBalance;
    wallet.totalGrossSales = Math.max(0, Number(((wallet.totalGrossSales || 0) - grossAmount).toFixed(2)));
    wallet.totalNetEarnings = Math.max(0, Number(((wallet.totalNetEarnings || 0) - creatorNetAmount).toFixed(2)));
    wallet.updatedAt = new Date().toISOString();

    await this.saveWallet(wallet);
    return wallet;
  },

  /**
   * Retém saldo disponível para saque (move para pendingBalance)
   */
  async holdFundsForWithdrawal(developerId: string, amount: number): Promise<Wallet | null> {
    const canonicalDevId =
      developerId === 'dev-001' ||
      developerId === 'dev-user-001' ||
      developerId.includes('alex')
        ? 'dev-001'
        : developerId;

    const wallet = await this.getWallet(canonicalDevId);
    if (!wallet) return null;

    if (wallet.availableBalance < amount) {
      return null;
    }

    wallet.availableBalance = Number((wallet.availableBalance - amount).toFixed(2));
    wallet.balance = wallet.availableBalance;
    wallet.pendingBalance = Number(((wallet.pendingBalance || 0) + amount).toFixed(2));
    wallet.updatedAt = new Date().toISOString();

    await this.saveWallet(wallet);
    return wallet;
  },

  /**
   * Conclui o saque (baixa o saldo retido e soma no totalWithdrawn)
   */
  async finalizeWithdrawal(developerId: string, amount: number): Promise<Wallet | null> {
    const canonicalDevId =
      developerId === 'dev-001' ||
      developerId === 'dev-user-001' ||
      developerId.includes('alex')
        ? 'dev-001'
        : developerId;

    const wallet = await this.getWallet(canonicalDevId);
    if (!wallet) return null;

    wallet.pendingBalance = Math.max(0, Number(((wallet.pendingBalance || 0) - amount).toFixed(2)));
    wallet.totalWithdrawn = Number(((wallet.totalWithdrawn || 0) + amount).toFixed(2));
    wallet.updatedAt = new Date().toISOString();

    await this.saveWallet(wallet);
    return wallet;
  },

  /**
   * Rejeita o saque (estorna o saldo retido de volta para o availableBalance)
   */
  async releaseWithdrawalFunds(developerId: string, amount: number): Promise<Wallet | null> {
    const canonicalDevId =
      developerId === 'dev-001' ||
      developerId === 'dev-user-001' ||
      developerId.includes('alex')
        ? 'dev-001'
        : developerId;

    const wallet = await this.getWallet(canonicalDevId);
    if (!wallet) return null;

    wallet.pendingBalance = Math.max(0, Number(((wallet.pendingBalance || 0) - amount).toFixed(2)));
    wallet.availableBalance = Number(((wallet.availableBalance || 0) + amount).toFixed(2));
    wallet.balance = wallet.availableBalance;
    wallet.updatedAt = new Date().toISOString();

    await this.saveWallet(wallet);
    return wallet;
  },

  subscribeWallets(callback: (wallets: Wallet[]) => void) {
    try {
      const col = collection(db, 'wallets');
      return onSnapshot(col, (snap) => {
        callback(snap.docs.map((d) => d.data() as Wallet));
      });
    } catch {
      return () => {};
    }
  },

  // ==========================================================================
  // WITHDRAWALS (Solicitações de Saque)
  // ==========================================================================

  /**
   * Salva solicitação de saque no Firestore (coleção: withdrawals)
   */
  async saveWithdrawal(withdrawal: WithdrawalRequest): Promise<void> {
    try {
      const wdrRef = doc(db, 'withdrawals', withdrawal.id);
      const cleanData = JSON.parse(JSON.stringify(withdrawal));
      await setDoc(wdrRef, cleanData, { merge: true });
    } catch (error) {
      console.warn('[Firestore:Withdrawals] Falha ao salvar solicitação de saque:', error);
    }
  },

  /**
   * Obtém todas as solicitações de saque do Firestore
   */
  async getAllWithdrawals(): Promise<WithdrawalRequest[]> {
    try {
      const col = collection(db, 'withdrawals');
      const snap = await getDocs(col);
      return snap.docs
        .map((d) => d.data() as WithdrawalRequest)
        .sort((a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime());
    } catch (error) {
      console.warn('[Firestore:Withdrawals] Falha ao listar saques:', error);
      return [];
    }
  },

  /**
   * Atualiza status do saque e sincroniza a carteira
   */
  async updateWithdrawalStatus(
    id: string,
    newStatus: WithdrawalStatus,
    adminNotes?: string
  ): Promise<WithdrawalRequest | null> {
    try {
      const wdrRef = doc(db, 'withdrawals', id);
      const snap = await getDoc(wdrRef);
      if (!snap.exists()) return null;

      const wdr = snap.data() as WithdrawalRequest;
      const prevStatus = wdr.status;
      wdr.status = newStatus;
      wdr.updatedAt = new Date().toISOString();
      if (adminNotes) wdr.adminNotes = adminNotes;
      if (newStatus === 'paid') wdr.processedAt = new Date().toISOString();

      await setDoc(wdrRef, JSON.parse(JSON.stringify(wdr)), { merge: true });

      // Se passou para pago, deduz permanentemente do pendingBalance
      if (newStatus === 'paid' && prevStatus !== 'paid') {
        await this.finalizeWithdrawal(wdr.developerId, wdr.amount);
      } else if (newStatus === 'rejected' && prevStatus !== 'rejected') {
        // Se rejeitado, devolve para o availableBalance
        await this.releaseWithdrawalFunds(wdr.developerId, wdr.amount);
      }

      return wdr;
    } catch (error) {
      console.warn('[Firestore:Withdrawals] Falha ao atualizar saque:', error);
      return null;
    }
  },

  subscribeWithdrawals(callback: (withdrawals: WithdrawalRequest[]) => void) {
    try {
      const col = collection(db, 'withdrawals');
      return onSnapshot(col, (snap) => {
        const list = snap.docs.map((d) => d.data() as WithdrawalRequest);
        callback(
          list.sort((a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime())
        );
      });
    } catch {
      return () => {};
    }
  },

  // ==========================================================================
  // REFUNDS (Solicitações de Estorno CDC 7 Dias)
  // ==========================================================================

  /**
   * Salva solicitação de estorno no Firestore (coleção: refunds)
   */
  async saveRefund(refund: RefundRequest): Promise<void> {
    try {
      const refDoc = doc(db, 'refunds', refund.id);
      const cleanData = JSON.parse(JSON.stringify(refund));
      await setDoc(refDoc, cleanData, { merge: true });
    } catch (error) {
      console.warn('[Firestore:Refunds] Falha ao salvar solicitação de reembolso:', error);
    }
  },

  /**
   * Obtém todas as solicitações de estorno do Firestore
   */
  async getAllRefunds(): Promise<RefundRequest[]> {
    try {
      const col = collection(db, 'refunds');
      const snap = await getDocs(col);
      return snap.docs
        .map((d) => d.data() as RefundRequest)
        .sort((a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime());
    } catch (error) {
      console.warn('[Firestore:Refunds] Falha ao listar reembolsos:', error);
      return [];
    }
  },

  /**
   * Atualiza status de estorno
   */
  async updateRefundStatus(
    id: string,
    newStatus: RefundStatus,
    options?: { adminNotes?: string; rejectionReason?: string }
  ): Promise<RefundRequest | null> {
    try {
      const refDoc = doc(db, 'refunds', id);
      const snap = await getDoc(refDoc);
      if (!snap.exists()) return null;

      const refund = snap.data() as RefundRequest;
      refund.status = newStatus;
      refund.updatedAt = new Date().toISOString();
      if (options?.adminNotes) refund.adminNotes = options.adminNotes;
      if (options?.rejectionReason) refund.rejectionReason = options.rejectionReason;
      if (newStatus === 'concluido') refund.refundedAt = new Date().toISOString();

      await setDoc(refDoc, JSON.parse(JSON.stringify(refund)), { merge: true });
      return refund;
    } catch (error) {
      console.warn('[Firestore:Refunds] Falha ao atualizar reembolso:', error);
      return null;
    }
  },

  subscribeRefunds(callback: (refunds: RefundRequest[]) => void) {
    try {
      const col = collection(db, 'refunds');
      return onSnapshot(col, (snap) => {
        const list = snap.docs.map((d) => d.data() as RefundRequest);
        callback(
          list.sort((a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime())
        );
      });
    } catch {
      return () => {};
    }
  },
};
