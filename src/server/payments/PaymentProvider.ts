import {
  PaymentRequest,
  PaymentTransactionRecord,
  PaymentResult,
  PaymentStatus,
  WebhookProcessingResult,
} from '../../types/payment';

/**
 * Interface abstrata para provedores de pagamento.
 * Permite alternar facilmente entre gateways (Mercado Pago, Stripe, etc.)
 * sem alterar a lógica de negócios da aplicação.
 */
export interface PaymentProvider {
  readonly id: string;
  readonly name: string;

  /**
   * Verifica se as credenciais do provedor estão configuradas no ambiente
   */
  isConfigured(): boolean;

  /**
   * Obtém informações públicas do gateway (ex: public key para o frontend)
   */
  getPublicConfig(): Record<string, any>;

  /**
   * Cria uma intenção de pagamento no gateway (Pix ou Cartão)
   */
  createPayment(
    request: PaymentRequest,
    record: PaymentTransactionRecord
  ): Promise<PaymentResult>;

  /**
   * Consulta o status real de um pagamento diretamente na API do gateway
   */
  verifyPayment(
    gatewayPaymentId: string
  ): Promise<{ status: PaymentStatus; rawStatus: string; raw: any }>;

  /**
   * Processa notificações assíncronas enviadas pelo Webhook oficial do gateway
   */
  handleWebhook(
    body: any,
    query: any,
    headers: Record<string, any>
  ): Promise<WebhookProcessingResult>;

  /**
   * Criação de assinatura recorrente (Mercado Pago Preapproval)
   */
  createPreapproval?(params: {
    planName: string;
    appId: string;
    amount: number;
    frequency: number;
    frequencyType: 'months' | 'days';
    trialDays?: number;
    payerEmail: string;
    externalReference: string;
  }): Promise<{
    preapprovalId: string;
    checkoutUrl?: string;
    status: string;
    initPoint?: string;
  }>;

  /**
   * Cancelamento de assinatura recorrente no gateway
   */
  cancelPreapproval?(preapprovalId: string): Promise<{ success: boolean; status: string }>;

  /**
   * Consulta de assinatura recorrente no gateway
   */
  getPreapproval?(preapprovalId: string): Promise<any>;

  /**
   * Processamento de estorno / reembolso no Mercado Pago
   */
  refundPayment?(
    paymentId: string,
    amount?: number
  ): Promise<{ success: boolean; refundId?: string; status: string; message: string }>;
}
