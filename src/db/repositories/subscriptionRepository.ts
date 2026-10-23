import { Subscription, SubscriptionStatus, BillingPeriod } from '../../types';
import { dbStorage } from '../storage';
import { walletRepository } from './walletRepository';

export function calculateNextBillingDate(startDate: Date, period: BillingPeriod): Date {
  const next = new Date(startDate.getTime());
  switch (period) {
    case 'monthly':
      next.setMonth(next.getMonth() + 1);
      break;
    case 'quarterly':
      next.setMonth(next.getMonth() + 3);
      break;
    case 'yearly':
      next.setFullYear(next.getFullYear() + 1);
      break;
  }
  return next;
}

export const subscriptionRepository = {
  getAll(): Subscription[] {
    return dbStorage.getSubscriptions();
  },

  getById(id: string): Subscription | undefined {
    return this.getAll().find((s) => s.id === id);
  },

  getByUserId(userId: string): Subscription[] {
    return this.getAll().filter((s) => s.userId === userId);
  },

  getByDeveloperId(developerId: string): Subscription[] {
    return this.getAll().filter((s) => s.developerId === developerId);
  },

  getByPreapprovalId(preapprovalId: string): Subscription | undefined {
    return this.getAll().find((s) => s.preapprovalId === preapprovalId);
  },

  getByExternalReference(ref: string): Subscription | undefined {
    return this.getAll().find((s) => s.externalReference === ref);
  },

  getActiveByUserAndApp(userId: string, appId: string): Subscription | undefined {
    return this.getAll().find(
      (s) => s.userId === userId && s.appId === appId && (s.status === 'active' || s.status === 'trialing')
    );
  },

  createSubscription(params: {
    userId: string;
    userEmail: string;
    userName?: string;
    appId: string;
    appName: string;
    appIcon?: string;
    developerId: string;
    developerName?: string;
    planId: 'monthly' | 'quarterly' | 'yearly';
    planName: string;
    price: number;
    billingPeriod: BillingPeriod;
    trialDays?: number;
    preapprovalId?: string;
    checkoutUrl?: string;
    externalReference?: string;
    status?: SubscriptionStatus;
  }): Subscription {
    const now = new Date();
    const trialDays = params.trialDays || 0;
    const hasTrial = trialDays > 0;

    let trialEndsAt: string | undefined;
    let nextBillingDate: string;
    let initialStatus: SubscriptionStatus = params.status || 'pending';

    if (hasTrial) {
      const trialDate = new Date(now.getTime() + trialDays * 24 * 60 * 60 * 1000);
      trialEndsAt = trialDate.toISOString();
      nextBillingDate = trialEndsAt;
      if (!params.status) {
        initialStatus = 'trialing';
      }
    } else {
      nextBillingDate = calculateNextBillingDate(now, params.billingPeriod).toISOString();
    }

    const newSub: Subscription = {
      id: `sub-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      userId: params.userId,
      userEmail: params.userEmail,
      userName: params.userName,
      appId: params.appId,
      appName: params.appName,
      appIcon: params.appIcon,
      developerId: params.developerId,
      developerName: params.developerName,
      planId: params.planId,
      planName: params.planName,
      price: params.price,
      currency: 'BRL',
      billingPeriod: params.billingPeriod,
      status: initialStatus,
      startDate: now.toISOString(),
      nextBillingDate,
      trialDays: hasTrial ? trialDays : undefined,
      trialEndsAt,
      preapprovalId: params.preapprovalId,
      checkoutUrl: params.checkoutUrl,
      externalReference: params.externalReference || `SUB-${params.appId}-${Date.now()}`,
      renewalsCount: 0,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    const all = this.getAll();
    dbStorage.saveSubscriptions([newSub, ...all]);
    return newSub;
  },

  /**
   * Cancelamento pelo usuário ou webhook do Mercado Pago.
   */
  cancel(id: string, reason?: string): Subscription | undefined {
    const all = this.getAll();
    const index = all.findIndex((s) => s.id === id);
    if (index === -1) return undefined;

    all[index] = {
      ...all[index],
      status: 'cancelled',
      canceledAt: new Date().toISOString(),
      cancellationReason: reason || 'Cancelado pelo usuário',
      updatedAt: new Date().toISOString(),
    };

    dbStorage.saveSubscriptions(all);
    return all[index];
  },

  /**
   * REGRA CRÍTICA:
   * "Nunca confirme renovação sem confirmação via webhook do Mercado Pago."
   * Esta função só avança o ciclo e credita o desenvolvedor quando acionada
   * por notificação autorizada e validada do gateway (ou simulação explícita de webhook).
   */
  confirmRenewalViaWebhook(
    preapprovalIdOrId: string,
    details: {
      gatewayPaymentId?: string;
      approvedAmount?: number;
      webhookEventId?: string;
    }
  ): { success: boolean; subscription?: Subscription; error?: string } {
    const all = this.getAll();
    const index = all.findIndex(
      (s) =>
        s.id === preapprovalIdOrId ||
        s.preapprovalId === preapprovalIdOrId ||
        s.externalReference === preapprovalIdOrId
    );

    if (index === -1) {
      return { success: false, error: `Assinatura '${preapprovalIdOrId}' não foi localizada no sistema.` };
    }

    const current = all[index];
    if (current.status === 'cancelled') {
      return { success: false, error: 'Não é possível renovar uma assinatura cancelada.' };
    }

    const now = new Date();
    const nextDate = calculateNextBillingDate(now, current.billingPeriod);
    const renewedCount = (current.renewalsCount || 0) + 1;

    // Atualiza status para ativa e data da próxima cobrança
    const updated: Subscription = {
      ...current,
      status: 'active',
      nextBillingDate: nextDate.toISOString(),
      renewalsCount: renewedCount,
      lastRenewalConfirmedAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    all[index] = updated;
    dbStorage.saveSubscriptions(all);

    // Credita comissão 80/20 na carteira do desenvolvedor
    const gross = details.approvedAmount || current.price;
    const platformFee = parseFloat((gross * 0.20).toFixed(2));
    const creatorNet = parseFloat((gross - platformFee).toFixed(2));

    walletRepository.creditSale(current.developerId, gross, creatorNet, platformFee);

    return { success: true, subscription: updated };
  },

  /**
   * Atualização de status originada pelo webhook do Mercado Pago
   * (ex: falha de cobrança de cartão, expiração, etc.)
   */
  updateStatusFromWebhook(
    preapprovalIdOrId: string,
    newStatus: SubscriptionStatus,
    reason?: string
  ): Subscription | undefined {
    const all = this.getAll();
    const index = all.findIndex(
      (s) =>
        s.id === preapprovalIdOrId ||
        s.preapprovalId === preapprovalIdOrId ||
        s.externalReference === preapprovalIdOrId
    );

    if (index === -1) return undefined;

    all[index] = {
      ...all[index],
      status: newStatus,
      cancellationReason: reason || all[index].cancellationReason,
      updatedAt: new Date().toISOString(),
    };

    dbStorage.saveSubscriptions(all);
    return all[index];
  },
};
