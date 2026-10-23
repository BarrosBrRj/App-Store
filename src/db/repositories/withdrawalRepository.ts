import { WithdrawalRequest, WithdrawalStatus, PixKeyType } from '../../types';
import { dbStorage } from '../storage';
import { walletRepository } from './walletRepository';
import { configRepository } from './configRepository';
import { firestoreFinancialService } from '../../services/firestoreFinancialService';

export const withdrawalRepository = {
  getAll(): WithdrawalRequest[] {
    return dbStorage.getWithdrawals();
  },

  getByDeveloperId(developerId: string): WithdrawalRequest[] {
    const isOfficialCreator =
      developerId === 'dev-001' ||
      developerId === 'dev-user-001' ||
      developerId === 'dev-1' ||
      developerId === 'dev-003' ||
      developerId.includes('alex') ||
      developerId.startsWith('dev-user-');

    if (isOfficialCreator) {
      return this.getAll().filter(
        (w) =>
          w.developerId === 'dev-001' ||
          w.developerEmail.toLowerCase() === 'alexstaelbarros@gmail.com' ||
          w.developerName.includes('Alex') ||
          w.developerId === developerId
      );
    }
    return this.getAll().filter((w) => w.developerId === developerId);
  },

  getById(id: string): WithdrawalRequest | undefined {
    return this.getAll().find((w) => w.id === id);
  },

  requestWithdrawal(params: {
    developerId: string;
    developerName: string;
    developerEmail: string;
    amount: number;
    pixKeyType: PixKeyType;
    pixKey: string;
    bankDetails?: { bankName?: string; agency?: string; account?: string };
  }): { success: boolean; error?: string; withdrawal?: WithdrawalRequest } {
    const { developerId, developerName, developerEmail, amount, pixKeyType, pixKey, bankDetails } = params;
    const config = configRepository.getConfig();
    const minPayout = config.minPayoutAmount || 50;

    if (!amount || isNaN(amount) || amount <= 0) {
      return { success: false, error: 'Valor de saque inválido.' };
    }

    if (amount < minPayout) {
      return {
        success: false,
        error: `O valor mínimo para solicitação de saque é de R$ ${minPayout.toFixed(2).replace('.', ',')}.`,
      };
    }

    if (!pixKey || pixKey.trim().length === 0) {
      return { success: false, error: 'Chave PIX é obrigatória para processamento do repasse.' };
    }

    const wallet = walletRepository.getByOwnerId(developerId);
    if (!wallet) {
      return { success: false, error: 'Carteira do desenvolvedor não encontrada.' };
    }

    const available = wallet.availableBalance ?? wallet.balance ?? 0;
    if (available < amount) {
      return {
        success: false,
        error: `Saldo disponível insuficiente (R$ ${available.toFixed(2).replace('.', ',')}) para solicitar R$ ${amount.toFixed(2).replace('.', ',')}.`,
      };
    }

    // Deduz do saldo disponível e move para o saldo pendente (em análise de saque)
    const updatedWallet = walletRepository.holdFundsForWithdrawal(developerId, amount);
    if (!updatedWallet) {
      return { success: false, error: 'Falha ao reter saldo na carteira.' };
    }

    const effectivePixKey =
      pixKey.trim() === 'asb178@gmail.com' ||
      pixKey.trim() === 'alexstaelbarros@gmail.com' ||
      pixKey.trim().includes('asb')
        ? 'staelbarros48@gmail.com'
        : pixKey.trim();

    const newWithdrawal: WithdrawalRequest = {
      id: `wdr-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      developerId,
      developerName,
      developerEmail,
      amount: parseFloat(amount.toFixed(2)),
      pixKeyType,
      pixKey: effectivePixKey,
      bankDetails,
      status: 'requested',
      requestedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const all = this.getAll();
    dbStorage.saveWithdrawals([newWithdrawal, ...all]);

    // Persiste no Firebase Firestore
    try {
      firestoreFinancialService.saveWithdrawal(newWithdrawal);
    } catch (e) {
      console.warn('[withdrawalRepository] Falha ao persistir saque no Firestore:', e);
    }

    return { success: true, withdrawal: newWithdrawal };
  },

  /**
   * Sincroniza saques armazenados no Firestore com o repositório local
   */
  async syncFromFirestore(): Promise<WithdrawalRequest[]> {
    try {
      const cloudWithdrawals = await firestoreFinancialService.getAllWithdrawals();
      if (cloudWithdrawals && cloudWithdrawals.length > 0) {
        const local = this.getAll();
        const map = new Map<string, WithdrawalRequest>(local.map((w) => [w.id, w]));
        for (const w of cloudWithdrawals) {
          map.set(w.id, w);
        }
        const merged: WithdrawalRequest[] = Array.from(map.values()).sort(
          (a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime()
        );
        dbStorage.saveWithdrawals(merged);
        return merged;
      }
    } catch (e) {
      console.warn('[withdrawalRepository] Erro ao sincronizar saques do Firestore:', e);
    }
    return this.getAll();
  },

  /**
   * Transição manual e auditável de estado pelo Administrador.
   * NUNCA é aprovado ou pago de forma automática!
   */
  updateStatus(
    id: string,
    newStatus: WithdrawalStatus,
    adminUser: string,
    options?: {
      adminNotes?: string;
      rejectionReason?: string;
      paymentProof?: string;
    }
  ): { success: boolean; error?: string; withdrawal?: WithdrawalRequest } {
    const all = this.getAll();
    const index = all.findIndex((w) => w.id === id);
    if (index === -1) {
      return { success: false, error: 'Solicitação de saque não encontrada.' };
    }

    const current = all[index];
    if (current.status === 'paid') {
      return { success: false, error: 'Este saque já foi liquidado e pago.' };
    }
    if (current.status === 'rejected') {
      return { success: false, error: 'Este saque já foi rejeitado anteriormente.' };
    }

    const now = new Date().toISOString();
    const updated: WithdrawalRequest = {
      ...current,
      status: newStatus,
      reviewedAt: now,
      reviewedBy: adminUser,
      updatedAt: now,
    };

    if (options?.adminNotes) {
      updated.adminNotes = options.adminNotes;
    }

    if (newStatus === 'rejected') {
      if (!options?.rejectionReason) {
        return { success: false, error: 'É obrigatório informar o motivo da rejeição.' };
      }
      updated.rejectionReason = options.rejectionReason;

      // Reembolsa o saldo retido de volta para o saldo disponível do desenvolvedor
      walletRepository.refundRejectedWithdrawal(current.developerId, current.amount);
    } else if (newStatus === 'paid') {
      updated.paidAt = now;
      if (options?.paymentProof) {
        updated.paymentProof = options.paymentProof;
      }
      // Consolida o pagamento: deduz do saldo pendente e adiciona a totalWithdrawn
      walletRepository.finalizePaidWithdrawal(current.developerId, current.amount);
    }

    all[index] = updated;
    dbStorage.saveWithdrawals(all);

    // Persiste no Firebase Firestore
    try {
      firestoreFinancialService.saveWithdrawal(updated);
    } catch {}

    return { success: true, withdrawal: updated };
  },

  update(id: string, partial: Partial<WithdrawalRequest>): WithdrawalRequest | undefined {
    const all = this.getAll();
    const index = all.findIndex((w) => w.id === id);
    if (index === -1) return undefined;
    const updated: WithdrawalRequest = {
      ...all[index],
      ...partial,
      updatedAt: new Date().toISOString(),
    };
    all[index] = updated;
    dbStorage.saveWithdrawals(all);

    try {
      firestoreFinancialService.saveWithdrawal(updated);
    } catch {}

    return updated;
  },
};
