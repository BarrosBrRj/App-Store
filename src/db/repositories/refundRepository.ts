import { RefundRequest, RefundStatus } from '../../types';
import { dbStorage } from '../storage';
import { firestoreFinancialService } from '../../services/firestoreFinancialService';

export const refundRepository = {
  getAll(): RefundRequest[] {
    return dbStorage.getRefunds();
  },

  /**
   * Sincroniza solicitações de reembolso do Firestore com o repositório local
   */
  async syncFromFirestore(): Promise<RefundRequest[]> {
    try {
      const cloudRefunds = await firestoreFinancialService.getAllRefunds();
      if (cloudRefunds && cloudRefunds.length > 0) {
        const local = this.getAll();
        const map = new Map<string, RefundRequest>(local.map((r) => [r.id, r]));
        for (const r of cloudRefunds) {
          map.set(r.id, r);
        }
        const merged: RefundRequest[] = Array.from(map.values()).sort(
          (a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime()
        );
        dbStorage.saveRefunds(merged);
        return merged;
      }
    } catch (e) {
      console.warn('[refundRepository] Erro ao sincronizar reembolsos do Firestore:', e);
    }
    return this.getAll();
  },

  getByUserId(userId: string): RefundRequest[] {
    return this.getAll().filter((r) => r.userId === userId);
  },

  getById(id: string): RefundRequest | undefined {
    return this.getAll().find((r) => r.id === id);
  },

  getByAppId(appId: string, userId?: string): RefundRequest[] {
    return this.getAll().filter(
      (r) => r.appId === appId && (!userId || r.userId === userId)
    );
  },

  hasPendingRefund(appId: string, userId: string): boolean {
    return this.getAll().some(
      (r) =>
        r.appId === appId &&
        r.userId === userId &&
        (r.status === 'solicitado' || r.status === 'em_analise' || r.status === 'processando')
    );
  },

  create(params: {
    orderId?: string;
    transactionId?: string;
    appId: string;
    appName: string;
    appIcon?: string;
    userId: string;
    userName: string;
    userEmail: string;
    amount: number;
    reason: string;
  }): { success: boolean; error?: string; refund?: RefundRequest } {
    const { orderId, transactionId, appId, appName, appIcon, userId, userName, userEmail, amount, reason } = params;

    if (!reason || reason.trim().length < 5) {
      return { success: false, error: 'Por favor, detalhe o motivo da solicitação de reembolso (mínimo 5 caracteres).' };
    }

    if (this.hasPendingRefund(appId, userId)) {
      return { success: false, error: 'Já existe uma solicitação de reembolso em andamento para este item.' };
    }

    const newRefund: RefundRequest = {
      id: `ref-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      orderId,
      transactionId,
      appId,
      appName,
      appIcon,
      userId,
      userName,
      userEmail,
      amount: Number(amount) || 0,
      reason: reason.trim(),
      status: 'solicitado',
      requestedAt: new Date().toISOString(),
      gatewayNotice: 'Aguardando avaliação administrativa. O estorno real será processado pelo Mercado Pago.',
    };

    const all = this.getAll();
    dbStorage.saveRefunds([newRefund, ...all]);

    // Persiste no Firebase Firestore
    try {
      firestoreFinancialService.saveRefund(newRefund);
    } catch (e) {
      console.warn('[refundRepository] Falha ao persistir reembolso no Firestore:', e);
    }

    return { success: true, refund: newRefund };
  },

  updateStatus(
    id: string,
    newStatus: RefundStatus,
    adminUser: string,
    options?: {
      adminNotes?: string;
      rejectionReason?: string;
    }
  ): { success: boolean; error?: string; refund?: RefundRequest } {
    const all = this.getAll();
    const index = all.findIndex((r) => r.id === id);
    if (index === -1) {
      return { success: false, error: 'Solicitação de reembolso não encontrada.' };
    }

    const current = all[index];
    if (current.status === 'concluido') {
      return { success: false, error: 'Esta solicitação de reembolso já foi concluída.' };
    }

    if (newStatus === 'rejeitado' && (!options?.rejectionReason || !options.rejectionReason.trim())) {
      return {
        success: false,
        error: 'É obrigatório informar a justificativa de recusa para ser enviada ao usuário.',
      };
    }

    const now = new Date().toISOString();
    const updated: RefundRequest = {
      ...current,
      status: newStatus,
      reviewedAt: now,
      reviewedBy: adminUser,
    };

    if (options?.adminNotes !== undefined) {
      updated.adminNotes = options.adminNotes;
    }

    if (newStatus === 'rejeitado') {
      updated.rejectionReason = options?.rejectionReason?.trim();
      updated.gatewayNotice = `Solicitação rejeitada pelo administrador: "${options?.rejectionReason?.trim()}".`;
    } else if (newStatus === 'aprovado') {
      updated.gatewayNotice =
        'Reembolso aprovado na moderação. Acesso revogado. Estorno de R$ ' +
        updated.amount.toFixed(2) +
        ' enviado para liquidação no Mercado Pago.';
    } else if (newStatus === 'processando') {
      updated.gatewayNotice = 'Processando estorno financeiro junto ao Mercado Pago...';
    } else if (newStatus === 'concluido') {
      updated.completedAt = now;
      updated.gatewayNotice = 'Estorno financeiro concluído com sucesso via gateway Mercado Pago.';
    }

    all[index] = updated;
    dbStorage.saveRefunds(all);

    // Persiste atualização no Firebase Firestore
    try {
      firestoreFinancialService.saveRefund(updated);
    } catch {}

    return { success: true, refund: updated };
  },

  delete(id: string): boolean {
    const all = this.getAll();
    const filtered = all.filter((r) => r.id !== id);
    if (filtered.length !== all.length) {
      dbStorage.saveRefunds(filtered);
      return true;
    }
    return false;
  },
};
