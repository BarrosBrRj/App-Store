import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  AppItem,
  Category,
  Developer,
  Favorite,
  LibraryItem,
  PlatformConfig,
  Review,
  Order,
  Subscription,
  Wallet,
  SortOption,
  PricingFilterOption,
  StatusFilterOption,
  DeveloperApplication,
  UserNotification,
  RefundRequest,
  RefundStatus,
} from '../types';
import {
  userRepository,
  appRepository,
  categoryRepository,
  developerRepository,
  favoriteRepository,
  reviewRepository,
  orderRepository,
  subscriptionRepository,
  walletRepository,
  configRepository,
  developerApplicationRepository,
  userNotificationRepository,
  refundRepository,
  withdrawalRepository,
  subscribeDbChange,
  dbStorage,
} from '../db';
import { searchService, SearchResult } from '../services/searchService';
import { useAuth } from './AuthContext';
import { firebaseAuthService } from '../services/firebaseAuthService';
import { firestoreFinancialService } from '../services/firestoreFinancialService';
import { firestoreAppsService } from '../services/firestoreAppsService';

interface DatabaseContextType {
  apps: AppItem[];
  categories: Category[];
  developers: Developer[];
  favorites: Favorite[];
  library: LibraryItem[];
  reviews: Review[];
  orders: Order[];
  subscriptions: Subscription[];
  wallets: Wallet[];
  platformConfig: PlatformConfig;
  selectedCategoryId: string;
  setSelectedCategoryId: (id: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  selectedTypeFilter: 'all' | 'app' | 'game' | 'tool';
  setSelectedTypeFilter: (type: 'all' | 'app' | 'game' | 'tool') => void;
  selectedPricingFilter: PricingFilterOption;
  setSelectedPricingFilter: (pricing: PricingFilterOption) => void;
  selectedStatusFilter: StatusFilterOption;
  setSelectedStatusFilter: (status: StatusFilterOption) => void;
  minRatingFilter: number;
  setMinRatingFilter: (rating: number) => void;
  minDownloadsFilter: number;
  setMinDownloadsFilter: (downloads: number) => void;
  sortBy: SortOption;
  setSortBy: (sort: SortOption) => void;
  filteredApps: AppItem[];
  searchResultMeta: {
    totalCount: number;
    processingTimeMs: number;
    engine: 'direct_database' | 'elasticsearch' | 'algolia';
  };
  developerApplications: DeveloperApplication[];
  userNotifications: UserNotification[];
  resetCatalogFilters: () => void;
  updateApp: (id: string, partial: Partial<AppItem>) => AppItem | undefined;
  submitAppForReview: (appData: Omit<AppItem, 'id' | 'releaseDate' | 'updatedDate' | 'rating' | 'reviewsCount' | 'downloadsCount' | 'status'>) => AppItem;
  approveApp: (appId: string) => void;
  rejectApp: (appId: string, reason: string) => void;
  requestDeveloperAccount: (data: { companyName: string; website?: string; bio?: string; pixKey: string }) => DeveloperApplication;
  approveDeveloperApplication: (applicationId: string) => void;
  rejectDeveloperApplication: (applicationId: string, reason: string) => void;
  markNotificationAsRead: (notificationId: string) => void;
  addCategory: (categoryData: Omit<Category, 'id' | 'appCount'>) => Category;
  updateCategory: (id: string, partial: Partial<Category>) => Category | undefined;
  deleteCategory: (id: string) => boolean;
  isFavorite: (appId: string) => boolean;
  toggleFavorite: (appId: string) => boolean;
  isInLibrary: (appId: string) => boolean;
  addToLibrary: (appId: string) => void;
  removeFromLibrary: (appId: string) => void;
  refundRequests: RefundRequest[];
  requestRefund: (params: {
    orderId?: string;
    transactionId?: string;
    appId: string;
    appName: string;
    appIcon?: string;
    amount: number;
    reason: string;
  }) => { success: boolean; error?: string; refund?: RefundRequest };
  updateRefundStatus: (
    id: string,
    newStatus: RefundStatus,
    options?: { adminNotes?: string; rejectionReason?: string }
  ) => { success: boolean; error?: string; refund?: RefundRequest };
  getRefundForApp: (appId: string) => RefundRequest | undefined;
  addReview: (appId: string, rating: number, title: string, comment: string) => Review;
  getAppReviews: (appId: string) => Review[];
  updatePlatformCommission: (platformRate: number) => void;
  calculateSplit: (amount: number, customCreatorRate?: number) => {
    totalAmount: number;
    creatorRate: number;
    platformRate: number;
    creatorEarnings: number;
    platformEarnings: number;
  };
  resetDatabase: () => void;
  recordInstall: (appId: string) => void;
}

const DatabaseContext = createContext<DatabaseContextType | undefined>(undefined);

export const DatabaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useAuth();
  const [apps, setApps] = useState<AppItem[]>(() => appRepository.getAll());
  const [categories, setCategories] = useState<Category[]>(() => categoryRepository.getAll());
  const [developers, setDevelopers] = useState<Developer[]>(() => developerRepository.getAll());
  const [favorites, setFavorites] = useState<Favorite[]>(() => favoriteRepository.getAll());
  const [library, setLibrary] = useState<LibraryItem[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = localStorage.getItem('appstore_library_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [reviews, setReviews] = useState<Review[]>(() => reviewRepository.getAll());
  const [orders, setOrders] = useState<Order[]>(() => orderRepository.getAll());
  const [subscriptions, setSubscriptions] = useState<Subscription[]>(() => subscriptionRepository.getAll());
  const [wallets, setWallets] = useState<Wallet[]>(() => walletRepository.getAll());
  const [platformConfig, setPlatformConfig] = useState<PlatformConfig>(() => configRepository.get());
  const [developerApplications, setDeveloperApplications] = useState<DeveloperApplication[]>(() =>
    developerApplicationRepository.getAll()
  );
  const [userNotifications, setUserNotifications] = useState<UserNotification[]>(() =>
    userNotificationRepository.getAll()
  );
  const [refundRequests, setRefundRequests] = useState<RefundRequest[]>(() =>
    refundRepository.getAll()
  );

  // Catalog & Search filter state
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('cat-all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<'all' | 'app' | 'game' | 'tool'>('all');
  const [selectedPricingFilter, setSelectedPricingFilter] = useState<PricingFilterOption>('all');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<StatusFilterOption>('all');
  const [minRatingFilter, setMinRatingFilter] = useState<number>(0);
  const [minDownloadsFilter, setMinDownloadsFilter] = useState<number>(0);
  const [sortBy, setSortBy] = useState<SortOption>('relevance');

  const reloadAll = useCallback(() => {
    setApps(appRepository.getAll());
    setCategories(categoryRepository.getAll());
    setDevelopers(developerRepository.getAll());
    setFavorites(favoriteRepository.getAll());
    setReviews(reviewRepository.getAll());
    setOrders(orderRepository.getAll());
    setSubscriptions(subscriptionRepository.getAll());
    setWallets(walletRepository.getAll());
    setPlatformConfig(configRepository.get());
    setDeveloperApplications(developerApplicationRepository.getAll());
    setUserNotifications(userNotificationRepository.getAll());
    setRefundRequests(refundRepository.getAll());
  }, []);

  // Apps de criadores na nuvem: envio de qualquer aparelho chega na curadoria
  // e app aprovado aparece para todos. Nuvem vence no mesmo id; catálogo
  // oficial/local é preservado.
  useEffect(() => {
    const unsub = firestoreAppsService.subscribeApps((cloudApps) => {
      if (!cloudApps.length) return;
      const local = appRepository.getAll();
      const byId = new Map(local.map((a) => [a.id, a]));
      let changed = false;
      for (const cloud of cloudApps) {
        const prev = byId.get(cloud.id);
        if (!prev || JSON.stringify(prev) !== JSON.stringify({ ...prev, ...cloud })) {
          byId.set(cloud.id, { ...prev, ...cloud });
          changed = true;
        }
      }
      if (changed) {
        dbStorage.saveApps(Array.from(byId.values()));
        setApps(appRepository.getAll());
      }
    });
    return unsub;
  }, []);

  // Sync favorites & library from Firestore whenever currentUser changes
  useEffect(() => {
    if (!currentUser) {
      setFavorites(favoriteRepository.getAll());
      return;
    }

    let isMounted = true;
    // Fetch from Firestore
    firebaseAuthService.getFavorites(currentUser.id).then((cloudFavs) => {
      if (!isMounted) return;
      if (cloudFavs && cloudFavs.length > 0) {
        // Merge with local
        cloudFavs.forEach((cf) => {
          favoriteRepository.add(cf.userId, cf.appId);
        });
        setFavorites(favoriteRepository.getAll());
      }
    });

    firebaseAuthService.getLibrary(currentUser.id).then((cloudLib) => {
      if (!isMounted) return;
      if (cloudLib && cloudLib.length > 0) {
        setLibrary((prev) => {
          const map = new Map(prev.map((item) => [item.appId, item]));
          cloudLib.forEach((item) => map.set(item.appId, item));
          const combined = Array.from(map.values());
          try {
            localStorage.setItem('appstore_library_v1', JSON.stringify(combined));
          } catch {}
          return combined;
        });
      }
    });

    return () => {
      isMounted = false;
    };
  }, [currentUser]);

  // Synchronize financial data (wallets, withdrawals, refunds) from Firestore on initial mount
  useEffect(() => {
    walletRepository.syncFromFirestore().then((cloudWallets) => {
      if (cloudWallets && cloudWallets.length > 0) {
        setWallets(walletRepository.getAll());
      }
    });

    withdrawalRepository.syncFromFirestore();

    refundRepository.syncFromFirestore().then((cloudRefunds) => {
      if (cloudRefunds && cloudRefunds.length > 0) {
        setRefundRequests(refundRepository.getAll());
      }
    });

    // Real-time Firestore subscriptions for live updates across sessions/functions
    const unsubWallets = firestoreFinancialService.subscribeWallets((cloudWallets) => {
      if (cloudWallets && cloudWallets.length > 0) {
        const local = walletRepository.getAll();
        const map = new Map(local.map((w) => [w.ownerId, w]));
        for (const w of cloudWallets) {
          map.set(w.ownerId, w);
        }
        const merged = Array.from(map.values());
        dbStorage.saveWallets(merged);
        setWallets(merged);
      }
    });

    const unsubRefunds = firestoreFinancialService.subscribeRefunds((cloudRefunds) => {
      if (cloudRefunds && cloudRefunds.length > 0) {
        const local = refundRepository.getAll();
        const map = new Map(local.map((r) => [r.id, r]));
        for (const r of cloudRefunds) {
          map.set(r.id, r);
        }
        const merged = Array.from(map.values()).sort(
          (a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime()
        );
        dbStorage.saveRefunds(merged);
        setRefundRequests(merged);
      }
    });

    return () => {
      unsubWallets();
      unsubRefunds();
    };
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeDbChange(() => {
      reloadAll();
    });
    return unsubscribe;
  }, [reloadAll]);

  // Search & Catalog Filtering powered by SearchService (Direct Database Engine, ready for Algolia/Elasticsearch)
  const searchResult = useMemo(() => {
    return searchService.search(apps, {
      query: searchQuery,
      categoryId: selectedCategoryId,
      appType: selectedTypeFilter,
      pricingFilter: selectedPricingFilter,
      statusFilter: selectedStatusFilter,
      minRating: minRatingFilter,
      minDownloads: minDownloadsFilter,
      sortBy,
    });
  }, [
    apps,
    searchQuery,
    selectedCategoryId,
    selectedTypeFilter,
    selectedPricingFilter,
    selectedStatusFilter,
    minRatingFilter,
    minDownloadsFilter,
    sortBy,
  ]);

  const filteredApps = searchResult.items;
  const searchResultMeta = useMemo(
    () => ({
      totalCount: searchResult.totalCount,
      processingTimeMs: searchResult.processingTimeMs,
      engine: searchResult.engine,
    }),
    [searchResult.totalCount, searchResult.processingTimeMs, searchResult.engine]
  );

  const resetCatalogFilters = useCallback(() => {
    setSelectedCategoryId('cat-all');
    setSearchQuery('');
    setSelectedTypeFilter('all');
    setSelectedPricingFilter('all');
    setSelectedStatusFilter('all');
    setMinRatingFilter(0);
    setMinDownloadsFilter(0);
    setSortBy('relevance');
  }, []);

  const updateApp = useCallback((id: string, partial: Partial<AppItem>) => {
    const updated = appRepository.update(id, partial);
    if (updated && !id.startsWith('app-real-')) void firestoreAppsService.saveApp(updated);
    reloadAll();
    return updated;
  }, [reloadAll]);

  // Submissão de app gratuita por qualquer usuário (entra com status pending_review)
  const submitAppForReview = useCallback(
    (appData: Omit<AppItem, 'id' | 'releaseDate' | 'updatedDate' | 'rating' | 'reviewsCount' | 'downloadsCount' | 'status'>) => {
      const created = appRepository.create({
        ...appData,
        status: 'pending_review',
        submitterUserId: currentUser?.id,
        submitterEmail: currentUser?.email,
      });
      // Notifica usuário sobre o envio bem-sucedido
      if (currentUser) {
        userNotificationRepository.create({
          userId: currentUser.id,
          title: `App "${created.title}" enviado para análise`,
          message: 'Seu aplicativo foi recebido com sucesso e está em análise pela equipe administrativa.',
          type: 'info',
          appId: created.id,
        });
      }
      void firestoreAppsService.saveApp(created);
      reloadAll();
      return created;
    },
    [currentUser, reloadAll]
  );

  // Aprovação de app pelo Administrador -> publicado no catálogo
  const approveApp = useCallback(
    (appId: string) => {
      const app = appRepository.getById(appId);
      if (!app) return;
      const approved = appRepository.update(appId, {
        status: 'published',
        reviewedAt: new Date().toISOString(),
        rejectionReason: undefined,
      });
      // Notifica o usuário criador
      if (app.submitterUserId) {
        userNotificationRepository.create({
          userId: app.submitterUserId,
          title: `App "${app.title}" APROVADO!`,
          message: 'Parabéns! Seu aplicativo foi aprovado pela administração e já está disponível no catálogo da loja.',
          type: 'app_approved',
          appId: app.id,
        });
      }
      if (approved) void firestoreAppsService.saveApp(approved);
      reloadAll();
    },
    [reloadAll]
  );

  // Rejeição de app pelo Administrador -> com motivo da recusa
  const rejectApp = useCallback(
    (appId: string, reason: string) => {
      const app = appRepository.getById(appId);
      if (!app) return;
      const rejected = appRepository.update(appId, {
        status: 'draft',
        reviewedAt: new Date().toISOString(),
        rejectionReason: reason,
      });
      // Notifica o usuário com o motivo detalhado
      if (app.submitterUserId) {
        userNotificationRepository.create({
          userId: app.submitterUserId,
          title: `App "${app.title}" precisa de ajustes`,
          message: `Seu aplicativo não foi aprovado pelo seguinte motivo: "${reason}". Você pode corrigir e reenviar.`,
          type: 'app_rejected',
          appId: app.id,
        });
      }
      if (rejected) void firestoreAppsService.saveApp(rejected);
      reloadAll();
    },
    [reloadAll]
  );

  // Solicitação de perfil oficial de Desenvolvedor (apenas via aprovação manual do admin)
  const requestDeveloperAccount = useCallback(
    (data: { companyName: string; website?: string; bio?: string; pixKey: string }) => {
      if (!currentUser) throw new Error('Usuário precisa estar autenticado.');
      const application = developerApplicationRepository.create({
        userId: currentUser.id,
        userName: currentUser.name,
        userEmail: currentUser.email,
        companyName: data.companyName,
        website: data.website,
        bio: data.bio,
        pixKey: data.pixKey,
      });
      userNotificationRepository.create({
        userId: currentUser.id,
        title: 'Solicitação de Desenvolvedor Enviada',
        message: 'Sua solicitação de conta de desenvolvedor oficial foi enviada ao administrador e será avaliada.',
        type: 'info',
      });
      reloadAll();
      return application;
    },
    [currentUser, reloadAll]
  );

  // Aprovação manual da solicitação de desenvolvedor pelo Administrador
  const approveDeveloperApplication = useCallback(
    (applicationId: string) => {
      const appReq = developerApplicationRepository.getById(applicationId);
      if (!appReq) return;
      developerApplicationRepository.update(applicationId, {
        status: 'approved',
        reviewedAt: new Date().toISOString(),
      });
      // Promove o usuário para desenvolvedor no banco
      userRepository.update(appReq.userId, { role: 'developer' });
      // Cria registro de Developer oficial se não existir
      const existingDev = developerRepository.getByUserId(appReq.userId);
      if (!existingDev) {
        developerRepository.create({
          userId: appReq.userId,
          name: appReq.userName,
          companyName: appReq.companyName,
          email: appReq.userEmail,
          bio: appReq.bio || '',
          website: appReq.website || '',
          logoUrl: `https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80`,
          verified: true,
          commissionRateCreator: 0.80,
          commissionRatePlatform: 0.20,
          payoutInfo: { pixKey: appReq.pixKey },
        });
      }
      // Notifica o usuário promovido
      userNotificationRepository.create({
        userId: appReq.userId,
        title: 'Parabéns! Você agora é um Desenvolvedor Oficial',
        message: 'Sua conta de desenvolvedor foi aprovada pelo administrador! O painel completo de criador com carteira e repasses 80/20 está disponível.',
        type: 'developer_approved',
      });
      reloadAll();
    },
    [reloadAll]
  );

  // Rejeição manual de solicitação de desenvolvedor
  const rejectDeveloperApplication = useCallback(
    (applicationId: string, reason: string) => {
      const appReq = developerApplicationRepository.getById(applicationId);
      if (!appReq) return;
      developerApplicationRepository.update(applicationId, {
        status: 'rejected',
        reviewedAt: new Date().toISOString(),
        rejectionReason: reason,
      });
      userNotificationRepository.create({
        userId: appReq.userId,
        title: 'Solicitação de Desenvolvedor Não Aprovada',
        message: `Sua solicitação de conta de desenvolvedor não foi aprovada pelo seguinte motivo: "${reason}".`,
        type: 'developer_rejected',
      });
      reloadAll();
    },
    [reloadAll]
  );

  const markNotificationAsRead = useCallback(
    (notificationId: string) => {
      userNotificationRepository.markAsRead(notificationId);
      reloadAll();
    },
    [reloadAll]
  );

  const addCategory = useCallback((categoryData: Omit<Category, 'id' | 'appCount'>) => {
    const created = categoryRepository.create(categoryData);
    categoryRepository.recalculateCounts();
    reloadAll();
    return created;
  }, [reloadAll]);

  const updateCategory = useCallback((id: string, partial: Partial<Category>) => {
    const updated = categoryRepository.update(id, partial);
    categoryRepository.recalculateCounts();
    reloadAll();
    return updated;
  }, [reloadAll]);

  const deleteCategory = useCallback((id: string) => {
    const deleted = categoryRepository.delete(id);
    if (deleted) {
      if (selectedCategoryId === id) {
        setSelectedCategoryId('cat-all');
      }
      reloadAll();
    }
    return deleted;
  }, [reloadAll, selectedCategoryId]);

  const isFavorite = useCallback(
    (appId: string) => {
      if (!currentUser) return false;
      return favorites.some((f) => f.userId === currentUser.id && f.appId === appId);
    },
    [currentUser, favorites]
  );

  const toggleFavorite = (appId: string): boolean => {
    if (!currentUser) return false;
    const added = favoriteRepository.toggle(currentUser.id, appId);
    setFavorites(favoriteRepository.getAll());

    // Firestore sync
    if (added) {
      firebaseAuthService.addFavorite(currentUser.id, appId);
    } else {
      firebaseAuthService.removeFavorite(currentUser.id, appId);
    }
    return added;
  };

  const isInLibrary = useCallback(
    (appId: string) => {
      return library.some((item) => item.appId === appId);
    },
    [library]
  );

  const addToLibrary = useCallback(
    (appId: string) => {
      const existing = library.find((l) => l.appId === appId);
      if (existing) return;

      const app = apps.find((a) => a.id === appId);
      const newItem: LibraryItem = {
        id: currentUser ? `${currentUser.id}_${appId}` : `local_${appId}`,
        userId: currentUser?.id || 'local',
        appId,
        installedAt: new Date().toISOString(),
        version: app?.version || '1.0.0',
      };

      const updated = [newItem, ...library];
      setLibrary(updated);
      try {
        localStorage.setItem('appstore_library_v1', JSON.stringify(updated));
      } catch {}

      if (currentUser) {
        firebaseAuthService.addToLibrary(currentUser.id, appId, app?.version || '1.0.0');
      }
    },
    [library, apps, currentUser]
  );

  const removeFromLibrary = useCallback(
    (appId: string) => {
      setLibrary((prev) => {
        const updated = prev.filter((item) => item.appId !== appId);
        try {
          localStorage.setItem('appstore_library_v1', JSON.stringify(updated));
        } catch {}
        return updated;
      });

      if (currentUser) {
        firebaseAuthService.removeFromLibrary(currentUser.id, appId);
      }

      // Also clean up any purchased in-app items for that app if existing
      try {
        const inAppItems = JSON.parse(localStorage.getItem('appstore_purchased_inapp_items') || '[]');
        const targetApp = apps.find((a) => a.id === appId);
        if (targetApp?.inAppPurchaseItems) {
          const itemIds = targetApp.inAppPurchaseItems.map((i) => i.id);
          const remaining = inAppItems.filter((id: string) => !itemIds.includes(id));
          localStorage.setItem('appstore_purchased_inapp_items', JSON.stringify(remaining));
        }
      } catch {}

      reloadAll();
    },
    [currentUser, apps, reloadAll]
  );

  const requestRefund = useCallback(
    (params: {
      orderId?: string;
      transactionId?: string;
      appId: string;
      appName: string;
      appIcon?: string;
      amount: number;
      reason: string;
    }) => {
      const user = currentUser || {
        id: 'user-001',
        name: 'Alex Barros',
        email: 'alexstaelbarros@gmail.com',
      };

      const result = refundRepository.create({
        ...params,
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
      });

      if (result.success && result.refund) {
        userNotificationRepository.create({
          userId: user.id,
          title: 'Solicitação de Reembolso Enviada',
          message: `Seu pedido de reembolso de R$ ${params.amount.toFixed(2).replace('.', ',')} para "${params.appName}" foi registrado com status "Solicitado" e está sob análise da moderação.`,
          type: 'info',
          appId: params.appId,
        });
        reloadAll();
      }

      return result;
    },
    [currentUser, reloadAll]
  );

  const updateRefundStatus = useCallback(
    (
      id: string,
      newStatus: RefundStatus,
      options?: {
        adminNotes?: string;
        rejectionReason?: string;
      }
    ) => {
      const adminName = currentUser?.name || 'Administrador do Sistema';
      const result = refundRepository.updateStatus(id, newStatus, adminName, options);

      if (result.success && result.refund) {
        const refund = result.refund;

        if (newStatus === 'aprovado') {
          // Revoga o acesso ao app/item imediatamente
          removeFromLibrary(refund.appId);

          // Atualiza pedido correspondente se houver
          if (refund.orderId) {
            orderRepository.updateStatus(refund.orderId, 'cancelled');
          }

          // Notifica o usuário informando a aprovação, revogação do acesso e processamento do estorno via Mercado Pago
          userNotificationRepository.create({
            userId: refund.userId,
            title: `Reembolso Aprovado: ${refund.appName}`,
            message: `Sua solicitação de reembolso de R$ ${refund.amount.toFixed(2).replace('.', ',')} para "${refund.appName}" foi APROVADA. O acesso ao aplicativo foi revogado e o estorno real do dinheiro deve ser processado pelo Mercado Pago.`,
            type: 'info',
            appId: refund.appId,
          });
        } else if (newStatus === 'rejeitado') {
          userNotificationRepository.create({
            userId: refund.userId,
            title: `Solicitação de Reembolso Recusada: ${refund.appName}`,
            message: `Seu pedido de reembolso para "${refund.appName}" não foi aprovado pela moderação. Justificativa: "${options?.rejectionReason || 'Não atendeu aos critérios da política de reembolso.'}".`,
            type: 'info',
            appId: refund.appId,
          });
        } else if (newStatus === 'em_analise') {
          userNotificationRepository.create({
            userId: refund.userId,
            title: `Reembolso em Análise: ${refund.appName}`,
            message: `Sua solicitação de reembolso de R$ ${refund.amount.toFixed(2).replace('.', ',')} para "${refund.appName}" entrou em análise pela equipe de moderação.`,
            type: 'info',
            appId: refund.appId,
          });
        } else if (newStatus === 'processando') {
          userNotificationRepository.create({
            userId: refund.userId,
            title: `Reembolso Processando: ${refund.appName}`,
            message: `O estorno de R$ ${refund.amount.toFixed(2).replace('.', ',')} para "${refund.appName}" está sendo processado junto ao gateway Mercado Pago.`,
            type: 'info',
            appId: refund.appId,
          });
        } else if (newStatus === 'concluido') {
          userNotificationRepository.create({
            userId: refund.userId,
            title: `Reembolso Concluído: ${refund.appName}`,
            message: `O estorno financeiro de R$ ${refund.amount.toFixed(2).replace('.', ',')} para "${refund.appName}" foi concluído via Mercado Pago.`,
            type: 'info',
            appId: refund.appId,
          });
        }

        reloadAll();
      }

      return result;
    },
    [currentUser, removeFromLibrary, reloadAll]
  );

  const getRefundForApp = useCallback(
    (appId: string) => {
      const user = currentUser || { id: 'user-001' };
      const userRefunds = refundRepository.getByAppId(appId, user.id);
      return userRefunds[0];
    },
    [currentUser]
  );

  const addReview = useCallback((appId: string, rating: number, title: string, comment: string): Review => {
    const user = currentUser || { id: 'anon', name: 'Usuário Convidado', avatarUrl: '' };
    const rev = reviewRepository.create({
      appId,
      userId: user.id,
      userName: user.name,
      userAvatar: user.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
      rating,
      title,
      comment,
    });
    reloadAll();
    return rev;
  }, [currentUser, reloadAll]);

  const getAppReviews = useCallback((appId: string): Review[] => {
    return reviews.filter((r) => r.appId === appId);
  }, [reviews]);

  const updatePlatformCommission = useCallback((platformRateOrPct: number) => {
    // Permission check: Only logged-in admin can modify platform commission
    if (!currentUser || currentUser.role !== 'admin') {
      console.error('Tentativa não autorizada de alterar comissão da plataforma.');
      throw new Error('Acesso negado: Apenas o administrador logado com permissão pode alterar a taxa de comissão da plataforma.');
    }

    // Determine rate vs percentage
    let rate = platformRateOrPct;
    let pct = platformRateOrPct;
    if (platformRateOrPct > 1) {
      pct = platformRateOrPct;
      rate = parseFloat((platformRateOrPct / 100).toFixed(2));
    } else {
      rate = platformRateOrPct;
      pct = Math.round(platformRateOrPct * 100);
    }

    // Safety lock: platform fee can NEVER be below 20%
    if (pct < 20 || rate < 0.20) {
      console.warn('Trava de segurança: A plataforma NUNCA pode ficar com menos de 20% do valor de qualquer venda. Travando no mínimo de 20%.');
      pct = 20;
      rate = 0.20;
    }

    const updated = configRepository.update({
      defaultCommissionRatePlatform: rate,
      defaultCommissionRateCreator: parseFloat((1 - rate).toFixed(2)),
      platform_fee_percentage: pct,
    }, currentUser.role);

    setPlatformConfig(updated);
    return updated;
  }, [currentUser]);

  const calculateSplit = useCallback((amount: number, customCreatorRate?: number) => {
    return configRepository.calculateSplit(amount, customCreatorRate);
  }, []);

  const resetDatabase = useCallback(() => {
    dbStorage.resetDatabase();
    reloadAll();
  }, [reloadAll]);

  const recordInstall = useCallback((appId: string) => {
    appRepository.incrementDownloads(appId);
    setApps(appRepository.getAll());
    addToLibrary(appId);
  }, [addToLibrary]);

  const contextValue = useMemo<DatabaseContextType>(
    () => ({
      apps,
      categories,
      developers,
      favorites,
      library,
      reviews,
      orders,
      subscriptions,
      wallets,
      platformConfig,
      selectedCategoryId,
      setSelectedCategoryId,
      searchQuery,
      setSearchQuery,
      selectedTypeFilter,
      setSelectedTypeFilter,
      selectedPricingFilter,
      setSelectedPricingFilter,
      selectedStatusFilter,
      setSelectedStatusFilter,
      minRatingFilter,
      setMinRatingFilter,
      minDownloadsFilter,
      setMinDownloadsFilter,
      sortBy,
      setSortBy,
      filteredApps,
      searchResultMeta,
      developerApplications,
      userNotifications,
      resetCatalogFilters,
      updateApp,
      submitAppForReview,
      approveApp,
      rejectApp,
      requestDeveloperAccount,
      approveDeveloperApplication,
      rejectDeveloperApplication,
      markNotificationAsRead,
      addCategory,
      updateCategory,
      deleteCategory,
      isFavorite,
      toggleFavorite,
      isInLibrary,
      addToLibrary,
      removeFromLibrary,
      refundRequests,
      requestRefund,
      updateRefundStatus,
      getRefundForApp,
      addReview,
      getAppReviews,
      updatePlatformCommission,
      calculateSplit,
      resetDatabase,
      recordInstall,
    }),
    [
      apps,
      categories,
      developers,
      favorites,
      library,
      reviews,
      orders,
      subscriptions,
      wallets,
      platformConfig,
      refundRequests,
      selectedCategoryId,
      searchQuery,
      selectedTypeFilter,
      selectedPricingFilter,
      selectedStatusFilter,
      minRatingFilter,
      minDownloadsFilter,
      sortBy,
      filteredApps,
      searchResultMeta,
      developerApplications,
      userNotifications,
      resetCatalogFilters,
      updateApp,
      submitAppForReview,
      approveApp,
      rejectApp,
      requestDeveloperAccount,
      approveDeveloperApplication,
      rejectDeveloperApplication,
      markNotificationAsRead,
      addCategory,
      updateCategory,
      deleteCategory,
      isFavorite,
      toggleFavorite,
      isInLibrary,
      addToLibrary,
      removeFromLibrary,
      requestRefund,
      updateRefundStatus,
      getRefundForApp,
      addReview,
      getAppReviews,
      updatePlatformCommission,
      calculateSplit,
      resetDatabase,
      recordInstall,
    ]
  );

  return (
    <DatabaseContext.Provider value={contextValue}>
      {children}
    </DatabaseContext.Provider>
  );
};

export const useDatabase = (): DatabaseContextType => {
  const context = useContext(DatabaseContext);
  if (!context) {
    throw new Error('useDatabase must be used within a DatabaseProvider');
  }
  return context;
};
