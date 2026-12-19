/**
 * Types & Domain Models for App Store Premium Marketplace
 * Mobile-First PWA Digital Marketplace
 */

export type UserRole = 'user' | 'developer' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  role: UserRole;
  createdAt: string;
  bio?: string;
  country?: string;
  hasUnlimitedPlan?: boolean;
  developerPlan?: 'free' | 'unlimited';
}

export interface Developer {
  id: string;
  userId: string;
  name: string;
  companyName: string;
  email: string;
  bio: string;
  website: string;
  logoUrl: string;
  verified: boolean;
  commissionRateCreator: number; // e.g. 0.80 (80%)
  commissionRatePlatform: number; // e.g. 0.20 (20%)
  payoutInfo: {
    pixKey?: string;
    bankName?: string;
    accountNumber?: string;
  };
  totalEarnings: number;
  appsCount: number;
  joinedDate: string;
}

export type AppType = 'app' | 'game' | 'tool';
export type PricingType = 'free' | 'paid' | 'subscription';
export type AppStatus = 'published' | 'draft' | 'pending_review';

export interface InAppPurchaseItem {
  id: string;
  name: string;
  description: string;
  price: number; // Valor de teste R$ 1,00 ou valor do item
  originalPrice?: number;
  badge?: string;
  isPopular?: boolean;
}

export interface AppItem {
  id: string;
  developerId: string;
  developerName: string;
  developerVerified: boolean;
  title: string;
  slug: string;
  tagline: string;
  description: string;
  iconUrl: string;
  bannerUrl: string;
  screenshots: string[];
  categoryId: string;
  categoryName: string;
  type: AppType;
  pricingType: PricingType;
  price: number; // 0 for free
  currency: string; // 'BRL'
  rating: number; // 1.0 - 5.0
  reviewsCount: number;
  downloadsCount: number;
  sizeMb: number;
  version: string;
  releaseDate: string;
  updatedDate: string;
  pwaUrl: string; // launch URL
  appUrl?: string; // Direct link or hosted PWA access URL
  downloadUrl?: string; // Direct download link (APK, installer, zip, Google Drive, Mega, etc.)
  tags: string[];
  status: AppStatus;
  featured?: boolean;
  editorialHighlight?: string;
  hasInAppPurchases?: boolean;
  inAppPurchasesDetails?: string;
  inAppPurchaseItems?: InAppPurchaseItem[];
  hasSubscriptionOption?: boolean;
  subscriptionDetails?: string;
  monetizationModel?:
    | 'free_with_iap'
    | 'free_no_monetization'
    | 'free_with_subscription'
    | 'paid'
    | 'subscription';
  monetizationStatus?: 'draft_pending_pricing' | 'confirmed';
  isRealContent?: boolean;
  isPlayable?: boolean;
  submitterUserId?: string;
  submitterEmail?: string;
  rejectionReason?: string;
  reviewedAt?: string;
  ageRating?: string; // Classificação etária (ex: 'Livre', '12+')
  whatsNew?: string; // Novidades da versão
  permissions?: string[]; // Permissões declaradas
  dataSafety?: string; // Resumo de segurança de dados
  sponsoredUntil?: string; // Impulsionamento pago ativo até esta data (ISO)
  trailerUrl?: string; // Vídeo de prévia/gameplay (MP4 ou YouTube)
  musicNote?: string; // Trilha/música do jogo, só quando realmente existe
}

export type DeveloperRequestStatus = 'pending' | 'approved' | 'rejected';

export interface DeveloperApplication {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  companyName: string;
  website?: string;
  bio?: string;
  pixKey: string;
  status: DeveloperRequestStatus;
  requestedAt: string;
  reviewedAt?: string;
  rejectionReason?: string;
}

export interface UserNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'app_approved' | 'app_rejected' | 'developer_approved' | 'developer_rejected' | 'info';
  appId?: string;
  createdAt: string;
  read: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string; // Lucide icon name or emoji
  description: string;
  appCount: number;
  featured?: boolean;
  order?: number;
  isEditable?: boolean; // editable by admin in future
  createdAt?: string;
  updatedAt?: string;
}

export type SortOption =
  | 'relevance'
  | 'popularity'
  | 'rating'
  | 'recent'
  | 'price_asc'
  | 'price_desc';

export type PricingFilterOption = 'all' | 'free' | 'paid' | 'subscription';
export type StatusFilterOption = 'all' | 'published' | 'draft';

export interface CatalogFilterState {
  categoryId: string;
  searchQuery: string;
  typeFilter: 'all' | 'app' | 'game' | 'tool';
  pricingFilter: PricingFilterOption;
  statusFilter: StatusFilterOption;
  minRating: number;
  minDownloads: number;
  sortBy: SortOption;
}

export interface Review {
  id: string;
  appId: string;
  userId: string;
  userName: string;
  userAvatar: string;
  rating: number; // 1 - 5
  title: string;
  comment: string;
  helpfulCount: number;
  createdAt: string;
  developerResponse?: {
    comment: string;
    respondedAt: string;
  };
}

export interface Favorite {
  id: string;
  userId: string;
  appId: string;
  createdAt: string;
}

export interface LibraryItem {
  id: string;
  userId: string;
  appId: string;
  installedAt: string;
  version: string;
}

export type OrderStatus = 'pending' | 'completed' | 'cancelled';
export type OrderType = 'purchase' | 'subscription' | 'in_app_purchase';

export interface Order {
  id: string;
  userId: string;
  appId: string;
  developerId: string;
  appTitle: string;
  appName?: string;
  appIcon: string;
  orderType: OrderType;
  amount: number;
  grossAmount?: number;
  currency: string;
  platformFeeRate: number; // e.g. 0.20
  platformFeeAmount: number; // e.g. 20% of amount
  creatorEarningsAmount: number; // e.g. 80% of amount
  buyerName?: string;
  buyerEmail?: string;
  status: OrderStatus;
  createdAt: string;
  completedAt?: string;
}

export type TransactionType = 'platform_commission' | 'creator_payout' | 'sale_credit' | 'refund';

export type RefundStatus =
  | 'solicitado'
  | 'em_analise'
  | 'aprovado'
  | 'rejeitado'
  | 'processando'
  | 'concluido';

export interface RefundRequest {
  id: string;
  orderId?: string;
  transactionId?: string;
  appId: string;
  appName: string;
  appIcon?: string;
  userId: string;
  userName: string;
  userEmail: string;
  amount: number;
  reason: string; // Motivo informado pelo usuário
  status: RefundStatus;
  requestedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  adminNotes?: string;
  rejectionReason?: string; // Justificativa de recusa enviada ao usuário
  completedAt?: string;
  refundedAt?: string;
  updatedAt?: string;
  gatewayRefundId?: string;
  gatewayNotice?: string;
}

export interface Transaction {
  id: string;
  walletId: string;
  orderId?: string;
  type: TransactionType;
  amount: number;
  balanceAfter: number;
  description: string;
  createdAt: string;
}

export type SubscriptionStatus =
  | 'active'
  | 'pending'
  | 'cancelled'
  | 'expired'
  | 'failed'
  | 'trialing';

export type BillingPeriod = 'monthly' | 'quarterly' | 'yearly';

export interface Subscription {
  id: string;
  userId: string;
  userEmail?: string;
  userName?: string;
  appId: string;
  appName: string;
  appIcon?: string;
  developerId: string;
  developerName?: string;
  planId: string; // 'monthly' | 'quarterly' | 'yearly'
  planName: string; // 'Plano Mensal', 'Plano Trimestral', 'Plano Anual'
  price: number;
  currency: string;
  billingPeriod: BillingPeriod;
  status: SubscriptionStatus;
  startDate: string;
  nextBillingDate: string;
  trialDays?: number;
  trialEndsAt?: string;
  preapprovalId?: string;
  checkoutUrl?: string;
  externalReference?: string;
  renewalsCount?: number;
  lastRenewalConfirmedAt?: string;
  canceledAt?: string;
  cancellationReason?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Wallet {
  id: string;
  ownerId: string; // userId or developerId
  ownerType?: 'developer' | 'platform';
  balance: number; // For backward compatibility
  availableBalance: number; // Saldo disponível para saque imediato
  pendingBalance: number; // Saldo sob análise de saque ou retenção
  totalGrossSales: number; // Total bruto vendido
  totalCommissionPlatform: number; // Comissão retida pela plataforma (mínimo 20%)
  totalNetEarnings: number; // Total líquido do desenvolvedor (80%)
  totalWithdrawn: number; // Total de saques efetivados e pagos
  currency?: string;
  updatedAt: string;
}

export type WithdrawalStatus =
  | 'requested'
  | 'in_analysis'
  | 'in_review'
  | 'approved'
  | 'processing'
  | 'paid'
  | 'rejected';

export type PixKeyType = 'cpf' | 'cnpj' | 'email' | 'phone' | 'random';

export interface WithdrawalRequest {
  id: string;
  developerId: string;
  developerName: string;
  developerEmail: string;
  amount: number;
  pixKeyType: PixKeyType;
  pixKey: string;
  bankDetails?: {
    bankName?: string;
    agency?: string;
    account?: string;
  };
  status: WithdrawalStatus;
  requestedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  adminNotes?: string;
  rejectionReason?: string;
  paymentProof?: string;
  paidAt?: string;
  processedAt?: string;
  updatedAt: string;
}

export interface PlatformConfig {
  defaultCommissionRatePlatform: number; // default 0.20 (20%) - absolute minimum 0.20 (20%)
  defaultCommissionRateCreator: number; // default 0.80 (80%) - absolute maximum 0.80 (80%)
  platform_fee_percentage: number; // default 20 (20%) - platform fee percentage, minimum 20% by security rule
  platformName: string;
  allowDeveloperCustomRates: boolean;
  minPayoutAmount: number;
  maintenanceMode: boolean;
  pwaVersion: string;
}
