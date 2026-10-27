import {
  PaymentRequest,
  PaymentResult,
  PaymentTransactionRecord,
} from '../types/payment';

export interface PaymentGatewayConfig {
  activeProvider: string;
  name: string;
  isConfigured: boolean;
  publicKey?: string;
}

/**
 * Cliente HTTP para a camada de pagamentos do App Store Premium
 */
export const paymentApiClient = {
  /**
   * Obtém a configuração do gateway ativo
   */
  async getConfig(): Promise<PaymentGatewayConfig> {
    try {
      const res = await fetch('/api/payments/config');
      if (!res.ok) throw new Error('Falha ao obter configuração de pagamentos');
      return await res.json();
    } catch {
      return {
        activeProvider: 'mercadopago',
        name: 'Mercado Pago',
        isConfigured: false,
      };
    }
  },

  /**
   * Inicia o fluxo de pagamento com split automático (mínimo 20% retido)
   */
  async createPayment(request: PaymentRequest): Promise<PaymentResult> {
    const res = await fetch('/api/payments/create', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Falha ao processar pagamento com o Mercado Pago');
    }

    return data;
  },

  /**
   * Consulta o status real atualizado da transação (confirmado estritamente via Webhook)
   */
  async checkStatus(idOrRef: string): Promise<PaymentTransactionRecord> {
    const res = await fetch(`/api/payments/status/${encodeURIComponent(idOrRef)}`, {
      headers: {
        'Cache-Control': 'no-cache',
      },
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Falha ao consultar status da transação');
    }

    return data.transaction;
  },

  /**
   * Simula a confirmação via webhook em ambiente de testes/sandbox
   */
  async simulateWebhook(
    idOrRef: string,
    status: 'approved' | 'rejected' | 'refunded' = 'approved'
  ): Promise<PaymentTransactionRecord> {
    const res = await fetch('/api/payments/simulate-webhook', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ idOrRef, status }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Falha ao simular webhook');
    }

    return data.transaction;
  },

  /**
   * Sincroniza o status diretamente com a API do Mercado Pago
   */
  async syncWithGateway(idOrRef: string): Promise<PaymentTransactionRecord> {
    const res = await fetch(`/api/payments/sync/${encodeURIComponent(idOrRef)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Falha ao sincronizar com o gateway');
    }

    return data.transaction;
  },

  /**
   * Confirmação de recebimento do Pix na chave oficial staelbarros48@gmail.com
   */
  async confirmPix(idOrRef: string): Promise<PaymentTransactionRecord> {
    const res = await fetch('/api/payments/confirm-pix', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ idOrRef }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Falha ao confirmar transferência Pix');
    }

    return data.transaction;
  },

  /**
   * Lista histórico de transações completas
   */
  async listTransactions(params?: {
    buyerId?: string;
    developerId?: string;
    appId?: string;
  }): Promise<PaymentTransactionRecord[]> {
    try {
      const q = new URLSearchParams();
      if (params?.buyerId) q.set('buyerId', params.buyerId);
      if (params?.developerId) q.set('developerId', params.developerId);
      if (params?.appId) q.set('appId', params.appId);

      const res = await fetch(`/api/payments/transactions?${q.toString()}`);
      if (!res.ok) return [];
      const data = await res.json();
      return data.transactions || [];
    } catch {
      return [];
    }
  },

  /**
   * Processamento de estorno / reembolso no Mercado Pago
   */
  async refundPayment(params: {
    transactionId: string;
    amount?: number;
    reason?: string;
  }): Promise<{ success: boolean; message: string; gatewayRefundId?: string }> {
    try {
      const res = await fetch('/api/payments/refund', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Falha ao processar estorno no Mercado Pago');
      }

      return data;
    } catch (err: any) {
      return {
        success: false,
        message: err.message || 'Erro ao comunicar com a API de reembolso.',
      };
    }
  },

  /**
   * Criação de assinatura recorrente no Mercado Pago (Preapproval)
   */
  async createSubscription(params: {
    appId: string;
    appName: string;
    appIcon?: string;
    planId: 'monthly' | 'quarterly' | 'yearly';
    planName: string;
    price: number;
    trialDays?: number;
    payer: { id: string; email: string; name?: string };
    developerId: string;
    developerName: string;
  }): Promise<{
    success: boolean;
    preapprovalId: string;
    checkoutUrl?: string;
    initPoint?: string;
    externalReference: string;
    status: string;
  }> {
    const res = await fetch('/api/subscriptions/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Falha ao criar assinatura no Mercado Pago');
    }
    return data;
  },

  /**
   * Cancelamento de assinatura no Mercado Pago
   */
  async cancelSubscription(params: {
    preapprovalId?: string;
    reason?: string;
  }): Promise<{ success: boolean; message: string }> {
    const res = await fetch('/api/subscriptions/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Falha ao cancelar assinatura');
    }
    return data;
  },

  /**
   * Simulação de renovação via Webhook do Mercado Pago
   * REGRA: "Nunca confirme renovação sem confirmação via webhook do Mercado Pago."
   */
  async simulateRenewalWebhook(params: {
    preapprovalIdOrId: string;
    approvedAmount?: number;
  }): Promise<{ success: boolean; message: string }> {
    const res = await fetch('/api/subscriptions/simulate-renewal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Falha ao simular confirmação de renovação');
    }
    return data;
  },
};
