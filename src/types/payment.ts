/**
 * Abstract Payment Architecture Types
 * Supports multiple gateways (Mercado Pago, Stripe, etc.)
 */

export type PaymentStatus = 'pending' | 'approved' | 'rejected' | 'refunded';

export type PaymentMethod = 'pix' | 'credit_card' | 'checkout_pro';

export interface PaymentPayer {
  id: string;
  name: string;
  email: string;
  document?: string;
}

export interface PaymentRequest {
  appId: string;
  appName: string;
  appIcon?: string;
  amount: number; // Valor bruto em Reais (BRL)
  buyer: PaymentPayer;
  developerId: string;
  developerName: string;
  paymentMethod: PaymentMethod;
  installments?: number;
  cardToken?: string;
  issuerId?: string;
}

export interface PaymentSplit {
  grossAmount: number; // Valor bruto total
  platformFeePercentage: number; // Mínimo 20% garantido por regra de negócio
  platformFeeAmount: number; // Valor retido pela plataforma
  creatorNetAmount: number; // Valor líquido creditado ao criador
}

export interface PaymentTransactionRecord {
  id: string; // ID interno da transação (UUID)
  externalReference: string; // ID de referência enviado ao gateway (ex: MP-APP-...)
  gateway: string; // 'mercadopago' | 'stripe' | etc.
  gatewayPaymentId?: string; // ID retornado pelo gateway (ex: ID numérico do MP)
  gatewayPreferenceId?: string; // ID de preferência Checkout Pro
  appId: string;
  appName: string;
  appIcon?: string;
  buyerId: string;
  buyerEmail: string;
  buyerName: string;
  developerId: string;
  developerName: string;
  grossAmount: number; // Valor bruto da venda
  platformFeePercentage: number; // Mínimo 20% garantido
  platformFeeAmount: number; // Comissão da plataforma
  creatorNetAmount: number; // Valor líquido do desenvolvedor
  status: PaymentStatus; // pendente, aprovado, rejeitado, estornado
  paymentMethod: PaymentMethod;
  pixQrCode?: string; // Código copia-e-cola do Pix
  pixQrCodeBase64?: string; // Imagem QR Code em base64
  checkoutUrl?: string; // URL de redirecionamento do Checkout Pro
  ticketUrl?: string; // URL oficial do comprovante/ticket Mercado Pago
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
  confirmedAt?: string; // Momento da confirmação real via Webhook
  webhookReceivedAt?: string; // Data do recebimento do webhook
  rejectionReason?: string;
}

export interface PaymentResult {
  success: boolean;
  transaction: PaymentTransactionRecord;
  message?: string;
  pixQrCode?: string;
  pixQrCodeBase64?: string;
  checkoutUrl?: string;
  ticketUrl?: string;
}

export interface WebhookProcessingResult {
  handled: boolean;
  externalReference?: string;
  gatewayPaymentId?: string;
  status: PaymentStatus;
  rawStatus?: string;
  transaction?: PaymentTransactionRecord;
  message: string;
}
