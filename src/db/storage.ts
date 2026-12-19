/**
 * Database Storage Engine
 * Manages atomic persistent storage, seeding, entity retrieval and reactive event dispatching.
 */

import {
  User,
  Developer,
  AppItem,
  Category,
  Review,
  Favorite,
  Order,
  Transaction,
  Subscription,
  Wallet,
  WithdrawalRequest,
  PlatformConfig,
  DeveloperApplication,
  UserNotification,
  RefundRequest,
} from '../types';
import {
  INITIAL_PLATFORM_CONFIG,
  INITIAL_USERS,
  INITIAL_DEVELOPERS,
  INITIAL_CATEGORIES,
  INITIAL_APPS,
  INITIAL_REVIEWS,
  INITIAL_FAVORITES,
  INITIAL_ORDERS,
  INITIAL_TRANSACTIONS,
  INITIAL_SUBSCRIPTIONS,
  INITIAL_WALLETS,
  INITIAL_WITHDRAWALS,
  INITIAL_REFUNDS,
} from './seeds';
import { REAL_REGISTERED_APPS } from './realApps';

const STORAGE_KEYS = {
  USERS: 'appstore_users_v2',
  DEVELOPERS: 'appstore_developers_v2',
  APPS: 'appstore_apps_v2',
  CATEGORIES: 'appstore_categories_v2',
  REVIEWS: 'appstore_reviews_v2',
  FAVORITES: 'appstore_favorites_v2',
  ORDERS: 'appstore_orders_v2',
  TRANSACTIONS: 'appstore_transactions_v2',
  SUBSCRIPTIONS: 'appstore_subscriptions_v2',
  WALLETS: 'appstore_wallets_v2',
  WITHDRAWALS: 'appstore_withdrawals_v2',
  REFUNDS: 'appstore_refunds_v2',
  CONFIG: 'appstore_config_v2',
  CURRENT_USER_ID: 'appstore_current_user_id_v2',
  DEVELOPER_APPLICATIONS: 'appstore_dev_applications_v2',
  USER_NOTIFICATIONS: 'appstore_user_notifications_v2',
} as const;

export type DBEventDetail = {
  entity: keyof typeof STORAGE_KEYS;
  action: 'create' | 'update' | 'delete' | 'reset';
};

const DB_CHANGE_EVENT = 'appstore-db-changed';

export function notifyDbChange(detail: DBEventDetail) {
  if (typeof window !== 'undefined') {
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent(DB_CHANGE_EVENT, { detail }));
    }, 0);
  }
}

export function subscribeDbChange(callback: (detail: DBEventDetail) => void) {
  if (typeof window === 'undefined') return () => {};
  const handler = (e: Event) => {
    const customEvent = e as CustomEvent<DBEventDetail>;
    callback(customEvent.detail);
  };
  window.addEventListener(DB_CHANGE_EVENT, handler);
  return () => window.removeEventListener(DB_CHANGE_EVENT, handler);
}

function getItem<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const item = localStorage.getItem(key);
    if (!item) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    const parsed = JSON.parse(item) as unknown;
    // Dados locais de versões antigas podem vir em formato incompatível
    // (ex.: null dentro de coleções, objeto onde se espera lista).
    // Em vez de quebrar a tela, descarta/migra com segurança.
    if (Array.isArray(fallback)) {
      if (!Array.isArray(parsed)) {
        localStorage.setItem(key, JSON.stringify(fallback));
        return fallback;
      }
      const clean = parsed.filter(
        (entry): entry is Record<string, unknown> =>
          !!entry && typeof entry === 'object' && !Array.isArray(entry)
      );
      if (clean.length !== parsed.length) {
        localStorage.setItem(key, JSON.stringify(clean));
      }
      return clean as T;
    }
    if (fallback && typeof fallback === 'object') {
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        localStorage.setItem(key, JSON.stringify(fallback));
        return fallback;
      }
      return { ...fallback, ...(parsed as Record<string, unknown>) } as T;
    }
    if (typeof parsed !== typeof fallback) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return parsed as T;
  } catch (err) {
    console.error(`Error reading ${key} from storage:`, err);
    return fallback;
  }
}

function setItem<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error(`Error writing ${key} to storage:`, err);
  }
}

export const dbStorage = {
  // Config
  getConfig(): PlatformConfig {
    const raw = getItem<PlatformConfig>(STORAGE_KEYS.CONFIG, INITIAL_PLATFORM_CONFIG);
    // Strict business security rule: Platform fee must NEVER be below 20% (0.20)
    const platformRate = Math.max(0.20, raw.defaultCommissionRatePlatform !== undefined ? raw.defaultCommissionRatePlatform : 0.20);
    const platformPct = Math.max(20, raw.platform_fee_percentage !== undefined ? raw.platform_fee_percentage : Math.round(platformRate * 100));
    const creatorRate = Math.min(0.80, parseFloat((1 - platformRate).toFixed(2)));

    return {
      ...raw,
      defaultCommissionRatePlatform: platformRate,
      defaultCommissionRateCreator: creatorRate,
      platform_fee_percentage: platformPct,
    };
  },
  saveConfig(config: PlatformConfig): void {
    // Security lock: never persist platform fee below 20%
    const safeRate = Math.max(0.20, config.defaultCommissionRatePlatform ?? 0.20);
    const safePct = Math.max(20, config.platform_fee_percentage ?? Math.round(safeRate * 100));
    const safeCreatorRate = Math.min(0.80, parseFloat((1 - safeRate).toFixed(2)));

    const sanitizedConfig: PlatformConfig = {
      ...config,
      defaultCommissionRatePlatform: safeRate,
      defaultCommissionRateCreator: safeCreatorRate,
      platform_fee_percentage: safePct,
    };

    setItem(STORAGE_KEYS.CONFIG, sanitizedConfig);
    notifyDbChange({ entity: 'CONFIG', action: 'update' });
  },

  // Users
  getUsers(): User[] {
    const rawUsers = getItem<User[]>(STORAGE_KEYS.USERS, INITIAL_USERS);
    let changed = false;
    const users = rawUsers.map((u) => {
      const isOfficial =
        u.id === 'user-001' ||
        u.id === 'user-admin-001' ||
        u.id === 'user-dev-001' ||
        u.email?.toLowerCase() === 'alexstaelbarros@gmail.com';
      if (isOfficial && u.role !== 'admin') {
        changed = true;
        return { ...u, role: 'admin' as const };
      }
      return u;
    });
    if (changed) {
      setItem(STORAGE_KEYS.USERS, users);
    }
    return users;
  },
  saveUsers(users: User[]): void {
    setItem(STORAGE_KEYS.USERS, users);
    notifyDbChange({ entity: 'USERS', action: 'update' });
  },

  // Current User ID
  getCurrentUserId(): string {
    // Visitante sem login é convidado: nunca cair na conta demo/admin.
    return getItem<string>(STORAGE_KEYS.CURRENT_USER_ID, '');
  },
  setCurrentUserId(id: string): void {
    setItem(STORAGE_KEYS.CURRENT_USER_ID, id);
    notifyDbChange({ entity: 'CURRENT_USER_ID', action: 'update' });
  },
  clearCurrentUserId(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER_ID);
      notifyDbChange({ entity: 'CURRENT_USER_ID', action: 'delete' });
    }
  },

  // Developers
  getDevelopers(): Developer[] {
    const rawDevs = getItem<Developer[]>(STORAGE_KEYS.DEVELOPERS, INITIAL_DEVELOPERS);
    let changed = false;
    const devMap = new Map<string, Developer>();

    for (const dev of rawDevs) {
      if (
        dev.id === 'dev-001' ||
        dev.companyName === 'PixelForge Studios' ||
        dev.companyName === 'Flowstate Audio' ||
        dev.companyName === 'Synthetix AI Labs'
      ) {
        // Consolidate all fictional studios and dev-001 into a single Carlos Mendes & Alex Barros record
        if (!devMap.has('dev-001')) {
          devMap.set('dev-001', {
            ...INITIAL_DEVELOPERS[0],
            ...dev,
            id: 'dev-001',
            userId: 'user-admin-001',
            name: 'Carlos Mendes & Alex Barros',
            companyName: 'Carlos Mendes & Alex Barros (Criador Oficial)',
            email: 'alexstaelbarros@gmail.com',
            payoutInfo: {
              pixKey: 'staelbarros48@gmail.com',
              bankName: 'Nubank',
            },
            verified: true,
          });
        } else {
          changed = true; // duplicate dev-001 pruned
        }
      } else {
        const cleanedDev = { ...dev };
        // Correct any old sample or incorrect Pix key for developer
        if (
          cleanedDev.payoutInfo?.pixKey === 'asb178@gmail.com' ||
          cleanedDev.payoutInfo?.pixKey === 'alexstaelbarros@gmail.com' ||
          cleanedDev.email?.toLowerCase() === 'alexstaelbarros@gmail.com' ||
          cleanedDev.id?.includes('alex')
        ) {
          cleanedDev.payoutInfo = {
            ...cleanedDev.payoutInfo,
            pixKey: 'staelbarros48@gmail.com',
            bankName: cleanedDev.payoutInfo?.bankName || 'Nubank',
          };
          changed = true;
        }
        if (!devMap.has(cleanedDev.id)) {
          devMap.set(cleanedDev.id, cleanedDev);
        } else {
          changed = true; // duplicate id pruned
        }
      }
    }

    if (!devMap.has('dev-001')) {
      devMap.set('dev-001', INITIAL_DEVELOPERS[0]);
      changed = true;
    }

    const uniqueDevelopers = Array.from(devMap.values());

    if (changed || uniqueDevelopers.length !== rawDevs.length) {
      setItem(STORAGE_KEYS.DEVELOPERS, uniqueDevelopers);
    }
    return uniqueDevelopers;
  },
  saveDevelopers(developers: Developer[]): void {
    const unique = Array.from(new Map(developers.map((d) => [d.id, d])).values());
    setItem(STORAGE_KEYS.DEVELOPERS, unique);
    notifyDbChange({ entity: 'DEVELOPERS', action: 'update' });
  },

  // Apps
  getApps(): AppItem[] {
    const rawApps = getItem<AppItem[]>(STORAGE_KEYS.APPS, INITIAL_APPS);
    const realIds = new Set(REAL_REGISTERED_APPS.map((a) => a.id));
    const dummyIdRegex = /^app-0\d+$/;

    // Filter out dummy demo apps from prior sessions (e.g. app-001 through app-013)
    const validApps = rawApps.filter((app) => {
      if (!app || typeof app.id !== 'string' || !app.id) return false;
      if (dummyIdRegex.test(app.id)) return false;
      return realIds.has(app.id) || app.id.startsWith('app-custom-') || app.id.startsWith('app-');
    });

    const realMap = new Map(REAL_REGISTERED_APPS.map((a) => [a.id, a]));
    let hasChanges = validApps.length !== rawApps.length;

    const mergedApps = validApps.map((existingApp) => {
      const realApp = realMap.get(existingApp.id);
      if (realApp) {
        realMap.delete(existingApp.id);

        // Check if existingApp has stale placeholder / draft information from prior overwrites
        const isDegradedOrDraft =
          !existingApp.description ||
          existingApp.description.includes('(valores em rascunho') ||
          existingApp.description.includes('(valores a confirmar') ||
          existingApp.description.includes('Rascunho — valores') ||
          existingApp.monetizationStatus === 'draft_pending_pricing' ||
          (Array.isArray(existingApp.inAppPurchaseItems) &&
            existingApp.inAppPurchaseItems.some(
              (item) => item.price === 1.0 && item.originalPrice && item.originalPrice > 1.0
            ));

        const merged: AppItem = {
          ...realApp,
          // If existing app has valid non-draft customizations, preserve them
          ...(isDegradedOrDraft ? {} : existingApp),
          // Always ensure official creator vinculation and verification
          developerId: 'dev-001',
          developerName: 'Carlos Mendes & Alex Barros',
          developerVerified: true,
          isRealContent: true,
          // Fields restored if degraded
          title: !isDegradedOrDraft && existingApp.title ? existingApp.title : realApp.title,
          description: !isDegradedOrDraft && existingApp.description ? existingApp.description : realApp.description,
          tagline: !isDegradedOrDraft && existingApp.tagline ? existingApp.tagline : realApp.tagline,
          tags: !isDegradedOrDraft && existingApp.tags?.length ? existingApp.tags : realApp.tags,
          price: !isDegradedOrDraft && existingApp.price !== undefined ? existingApp.price : realApp.price,
          pricingType: !isDegradedOrDraft && existingApp.pricingType ? existingApp.pricingType : realApp.pricingType,
          monetizationModel: !isDegradedOrDraft && existingApp.monetizationModel ? existingApp.monetizationModel : realApp.monetizationModel,
          monetizationStatus:
            !isDegradedOrDraft && existingApp.monetizationStatus && existingApp.monetizationStatus !== 'draft_pending_pricing'
              ? existingApp.monetizationStatus
              : realApp.monetizationStatus,
          inAppPurchasesDetails:
            !isDegradedOrDraft && existingApp.inAppPurchasesDetails && !existingApp.inAppPurchasesDetails.includes('Rascunho')
              ? existingApp.inAppPurchasesDetails
              : realApp.inAppPurchasesDetails,
          inAppPurchaseItems:
            !isDegradedOrDraft && existingApp.inAppPurchaseItems?.length
              ? existingApp.inAppPurchaseItems
              : realApp.inAppPurchaseItems,
          hasSubscriptionOption:
            !isDegradedOrDraft && existingApp.hasSubscriptionOption !== undefined
              ? existingApp.hasSubscriptionOption
              : realApp.hasSubscriptionOption,
          subscriptionDetails:
            !isDegradedOrDraft && existingApp.subscriptionDetails && !existingApp.subscriptionDetails.includes('Rascunho')
              ? existingApp.subscriptionDetails
              : realApp.subscriptionDetails,
          status: existingApp.status || realApp.status,
          pwaUrl: realApp.pwaUrl,
          appUrl: realApp.appUrl,
          downloadUrl: realApp.downloadUrl,
          iconUrl: realApp.iconUrl,
          bannerUrl: realApp.bannerUrl,
          screenshots: realApp.screenshots,
          ageRating: realApp.ageRating,
          whatsNew: realApp.whatsNew,
          permissions: realApp.permissions,
          dataSafety: realApp.dataSafety,
          trailerUrl: realApp.trailerUrl,
          musicNote: realApp.musicNote,
          featured: existingApp.featured !== undefined ? existingApp.featured : realApp.featured,
          editorialHighlight: existingApp.editorialHighlight || realApp.editorialHighlight,
          rating: realApp.rating,
          reviewsCount: realApp.reviewsCount,
          downloadsCount: realApp.downloadsCount,
        };

        if (isDegradedOrDraft) {
          hasChanges = true;
        }
        return merged;
      }

      // If existing app belongs to old studios, migrate
      if (
        existingApp.developerName === 'Flowstate Audio' ||
        existingApp.developerName === 'Synthetix AI Labs' ||
        existingApp.developerName === 'PixelForge Studios' ||
        existingApp.developerId === 'dev-002' ||
        existingApp.developerId === 'dev-003' ||
        existingApp.id.startsWith('app-real-')
      ) {
        hasChanges = true;
        return {
          ...existingApp,
          developerId: 'dev-001',
          developerName: 'Carlos Mendes & Alex Barros',
          developerVerified: true,
        };
      }
      return existingApp;
    });

    const missingRealApps = Array.from(realMap.values()).map((a) => ({
      ...a,
      developerId: 'dev-001',
      developerName: 'Carlos Mendes & Alex Barros',
      developerVerified: true,
    }));

    const finalApps = [...mergedApps, ...missingRealApps];
    const uniqueApps = Array.from(new Map(finalApps.map((a) => [a.id, a])).values());
    if (missingRealApps.length > 0 || hasChanges || uniqueApps.length !== finalApps.length) {
      setItem(STORAGE_KEYS.APPS, uniqueApps);
      return uniqueApps;
    }
    return uniqueApps;
  },
  saveApps(apps: AppItem[]): void {
    const unique = Array.from(new Map(apps.map((a) => [a.id, a])).values());
    setItem(STORAGE_KEYS.APPS, unique);
    notifyDbChange({ entity: 'APPS', action: 'update' });
  },

  // Categories
  getCategories(): Category[] {
    const rawCategories = getItem<Category[]>(STORAGE_KEYS.CATEGORIES, INITIAL_CATEGORIES);
    const apps = this.getApps();
    
    // Dynamically align appCount with active published apps in catalog
    const publishedApps = apps.filter((a) => a.status === 'published');
    return rawCategories.map((cat) => {
      if (cat.id === 'cat-all') {
        return { ...cat, appCount: publishedApps.length };
      }
      const count = publishedApps.filter((a) => a.categoryId === cat.id).length;
      return { ...cat, appCount: count };
    });
  },
  saveCategories(categories: Category[]): void {
    setItem(STORAGE_KEYS.CATEGORIES, categories);
    notifyDbChange({ entity: 'CATEGORIES', action: 'update' });
  },

  // Reviews
  getReviews(): Review[] {
    const reviews = getItem<Review[]>(STORAGE_KEYS.REVIEWS, INITIAL_REVIEWS);
    const dummyIdRegex = /^app-0\d+$/;
    const filtered = reviews.filter((r) => !dummyIdRegex.test(r.appId));
    if (filtered.length !== reviews.length) {
      setItem(STORAGE_KEYS.REVIEWS, filtered);
    }
    return filtered;
  },
  saveReviews(reviews: Review[]): void {
    setItem(STORAGE_KEYS.REVIEWS, reviews);
    notifyDbChange({ entity: 'REVIEWS', action: 'update' });
  },

  // Favorites
  getFavorites(): Favorite[] {
    const favorites = getItem<Favorite[]>(STORAGE_KEYS.FAVORITES, INITIAL_FAVORITES);
    const dummyIdRegex = /^app-0\d+$/;
    const filtered = favorites.filter((f) => !dummyIdRegex.test(f.appId));
    if (filtered.length !== favorites.length) {
      setItem(STORAGE_KEYS.FAVORITES, filtered);
    }
    return filtered;
  },
  saveFavorites(favorites: Favorite[]): void {
    setItem(STORAGE_KEYS.FAVORITES, favorites);
    notifyDbChange({ entity: 'FAVORITES', action: 'update' });
  },

  // Orders
  getOrders(): Order[] {
    const orders = getItem<Order[]>(STORAGE_KEYS.ORDERS, INITIAL_ORDERS);
    const dummyIdRegex = /^app-0\d+$/;
    let changed = false;
    const migrated = orders
      .filter((o) => !dummyIdRegex.test(o.appId))
      .map((o) => {
        if (o.developerId !== 'dev-001') {
          changed = true;
          return { ...o, developerId: 'dev-001' };
        }
        return o;
      });

    const orderMap = new Map<string, Order>();
    for (const o of migrated) {
      if (!orderMap.has(o.id)) {
        orderMap.set(o.id, o);
      } else {
        changed = true;
      }
    }

    for (const initOrder of INITIAL_ORDERS) {
      if (!orderMap.has(initOrder.id)) {
        orderMap.set(initOrder.id, initOrder);
        changed = true;
      }
    }

    const uniqueOrders = Array.from(orderMap.values());
    if (changed || uniqueOrders.length !== orders.length) {
      setItem(STORAGE_KEYS.ORDERS, uniqueOrders);
    }
    return uniqueOrders;
  },
  saveOrders(orders: Order[]): void {
    const unique = Array.from(new Map(orders.map((o) => [o.id, o])).values());
    setItem(STORAGE_KEYS.ORDERS, unique);
    notifyDbChange({ entity: 'ORDERS', action: 'update' });
  },

  // Transactions
  getTransactions(): Transaction[] {
    return getItem<Transaction[]>(STORAGE_KEYS.TRANSACTIONS, INITIAL_TRANSACTIONS);
  },
  saveTransactions(transactions: Transaction[]): void {
    setItem(STORAGE_KEYS.TRANSACTIONS, transactions);
    notifyDbChange({ entity: 'TRANSACTIONS', action: 'update' });
  },

  // Subscriptions
  getSubscriptions(): Subscription[] {
    const subs = getItem<Subscription[]>(STORAGE_KEYS.SUBSCRIPTIONS, INITIAL_SUBSCRIPTIONS);
    const dummyIdRegex = /^app-0\d+$/;
    let changed = false;
    const subMap = new Map<string, Subscription>();

    for (const s of subs) {
      if (dummyIdRegex.test(s.appId)) {
        changed = true;
        continue;
      }
      const updated = {
        ...s,
        developerId: 'dev-001',
        developerName: 'Carlos Mendes & Alex Barros',
      };
      if (!subMap.has(s.id)) {
        subMap.set(s.id, updated);
      } else {
        changed = true;
      }
    }

    const uniqueSubs = Array.from(subMap.values());
    if (changed || uniqueSubs.length !== subs.length) {
      setItem(STORAGE_KEYS.SUBSCRIPTIONS, uniqueSubs);
    }
    return uniqueSubs;
  },
  saveSubscriptions(subscriptions: Subscription[]): void {
    const unique = Array.from(new Map(subscriptions.map((s) => [s.id, s])).values());
    setItem(STORAGE_KEYS.SUBSCRIPTIONS, unique);
    notifyDbChange({ entity: 'SUBSCRIPTIONS', action: 'update' });
  },

  // Wallets
  getWallets(): Wallet[] {
    const rawWallets = getItem<Wallet[]>(STORAGE_KEYS.WALLETS, INITIAL_WALLETS);
    let changed = false;
    const walletMap = new Map<string, Wallet>();

    for (const w of rawWallets) {
      // Map dev-user-001, dev-1, dev-003 to the canonical dev-001
      const ownerId = (w.ownerId === 'dev-user-001' || w.ownerId === 'dev-1' || w.ownerId === 'dev-003') ? 'dev-001' : w.ownerId;
      if (!walletMap.has(ownerId)) {
        walletMap.set(ownerId, { ...w, ownerId });
      } else {
        changed = true;
      }
    }

    let dev001Wallet = walletMap.get('dev-001');
    if (!dev001Wallet) {
      dev001Wallet = { ...INITIAL_WALLETS[0] };
      walletMap.set('dev-001', dev001Wallet);
      changed = true;
    } else {
      // If dev-001 wallet was wiped or initialized with 0 across all metrics, restore base confirmed sales
      if (
        (!dev001Wallet.availableBalance || dev001Wallet.availableBalance === 0) &&
        (!dev001Wallet.totalGrossSales || dev001Wallet.totalGrossSales === 0)
      ) {
        dev001Wallet.availableBalance = INITIAL_WALLETS[0].availableBalance;
        dev001Wallet.balance = INITIAL_WALLETS[0].balance;
        dev001Wallet.pendingBalance = INITIAL_WALLETS[0].pendingBalance;
        dev001Wallet.totalGrossSales = INITIAL_WALLETS[0].totalGrossSales;
        dev001Wallet.totalCommissionPlatform = INITIAL_WALLETS[0].totalCommissionPlatform;
        dev001Wallet.totalNetEarnings = INITIAL_WALLETS[0].totalNetEarnings;
        dev001Wallet.totalWithdrawn = INITIAL_WALLETS[0].totalWithdrawn;
        changed = true;
      } else {
        if (!dev001Wallet.pendingBalance || dev001Wallet.pendingBalance === 0) {
          dev001Wallet.pendingBalance = INITIAL_WALLETS[0].pendingBalance;
          changed = true;
        }
        if (!dev001Wallet.totalGrossSales || dev001Wallet.totalGrossSales === 0) {
          dev001Wallet.totalGrossSales = INITIAL_WALLETS[0].totalGrossSales;
          changed = true;
        }
        if (!dev001Wallet.availableBalance || dev001Wallet.availableBalance === 0) {
          dev001Wallet.availableBalance = INITIAL_WALLETS[0].availableBalance;
          dev001Wallet.balance = INITIAL_WALLETS[0].balance;
          changed = true;
        }
        if (dev001Wallet.totalWithdrawn === undefined) {
          dev001Wallet.totalWithdrawn = INITIAL_WALLETS[0].totalWithdrawn;
          changed = true;
        }
      }
    }

    const uniqueWallets = Array.from(walletMap.values());
    if (changed || uniqueWallets.length !== rawWallets.length) {
      setItem(STORAGE_KEYS.WALLETS, uniqueWallets);
    }
    return uniqueWallets;
  },
  saveWallets(wallets: Wallet[]): void {
    const unique = Array.from(new Map(wallets.map((w) => [w.ownerId, w])).values());
    setItem(STORAGE_KEYS.WALLETS, unique);
    notifyDbChange({ entity: 'WALLETS', action: 'update' });
  },

  // Withdrawals / Payout Requests
  getWithdrawals(): WithdrawalRequest[] {
    const rawWithdrawals = getItem<WithdrawalRequest[]>(STORAGE_KEYS.WITHDRAWALS, INITIAL_WITHDRAWALS);
    let changed = false;
    const wdrMap = new Map<string, WithdrawalRequest>();

    for (const w of rawWithdrawals) {
      const isOfficial =
        w.developerId === 'dev-001' ||
        w.developerId === 'dev-user-001' ||
        w.developerId === 'dev-user-admin-001' ||
        w.developerId?.includes('alex') ||
        w.developerEmail === 'alexstaelbarros@gmail.com' ||
        w.pixKey === 'asb178@gmail.com' ||
        w.pixKey === 'alexstaelbarros@gmail.com' ||
        w.id === 'wdr-8452' ||
        w.amount === 8452.0;

      const shouldFixPix =
        isOfficial ||
        w.pixKey === 'asb178@gmail.com' ||
        w.pixKey === 'alexstaelbarros@gmail.com' ||
        w.pixKey?.includes('asb');

      const updated: WithdrawalRequest = {
        ...w,
        developerName: isOfficial ? 'Carlos Mendes & Alex Barros' : w.developerName,
        pixKey: shouldFixPix ? 'staelbarros48@gmail.com' : w.pixKey,
        pixKeyType: shouldFixPix ? 'email' : w.pixKeyType,
        status:
          w.id === 'wdr-8452' || (isOfficial && w.amount === 8452.0)
            ? 'in_review'
            : w.status,
      };

      if (updated.pixKey !== w.pixKey || updated.status !== w.status || updated.developerName !== w.developerName) {
        changed = true;
      }

      if (!wdrMap.has(w.id)) {
        wdrMap.set(w.id, updated);
      } else {
        changed = true;
      }
    }

    // Ensure all INITIAL_WITHDRAWALS (especially wdr-8452 for R$ 8.452,00) are always present
    for (const initW of INITIAL_WITHDRAWALS) {
      if (!wdrMap.has(initW.id)) {
        wdrMap.set(initW.id, initW);
        changed = true;
      }
    }

    const uniqueWithdrawals = Array.from(wdrMap.values());
    if (changed || uniqueWithdrawals.length !== rawWithdrawals.length) {
      setItem(STORAGE_KEYS.WITHDRAWALS, uniqueWithdrawals);
    }
    return uniqueWithdrawals;
  },
  saveWithdrawals(withdrawals: WithdrawalRequest[]): void {
    const unique = Array.from(new Map(withdrawals.map((w) => [w.id, w])).values());
    setItem(STORAGE_KEYS.WITHDRAWALS, unique);
    notifyDbChange({ entity: 'WITHDRAWALS', action: 'update' });
  },

  // Developer Applications
  getDeveloperApplications(): DeveloperApplication[] {
    return getItem<DeveloperApplication[]>(STORAGE_KEYS.DEVELOPER_APPLICATIONS, []);
  },
  saveDeveloperApplications(apps: DeveloperApplication[]): void {
    setItem(STORAGE_KEYS.DEVELOPER_APPLICATIONS, apps);
    notifyDbChange({ entity: 'DEVELOPER_APPLICATIONS', action: 'update' });
  },

  // User Notifications
  getUserNotifications(): UserNotification[] {
    return getItem<UserNotification[]>(STORAGE_KEYS.USER_NOTIFICATIONS, []);
  },
  saveUserNotifications(notifications: UserNotification[]): void {
    setItem(STORAGE_KEYS.USER_NOTIFICATIONS, notifications);
    notifyDbChange({ entity: 'USER_NOTIFICATIONS', action: 'update' });
  },

  // Refund Requests
  getRefunds(): RefundRequest[] {
    return getItem<RefundRequest[]>(STORAGE_KEYS.REFUNDS, INITIAL_REFUNDS);
  },
  saveRefunds(refunds: RefundRequest[]): void {
    const unique = Array.from(new Map(refunds.map((r) => [r.id, r])).values());
    setItem(STORAGE_KEYS.REFUNDS, unique);
    notifyDbChange({ entity: 'REFUNDS', action: 'update' });
  },

  // Reset entire database to default seeds
  resetDatabase(): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(INITIAL_PLATFORM_CONFIG));
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(INITIAL_USERS));
    localStorage.setItem(STORAGE_KEYS.DEVELOPERS, JSON.stringify(INITIAL_DEVELOPERS));
    localStorage.setItem(STORAGE_KEYS.APPS, JSON.stringify(INITIAL_APPS));
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(INITIAL_CATEGORIES));
    localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify(INITIAL_REVIEWS));
    localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(INITIAL_FAVORITES));
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(INITIAL_ORDERS));
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(INITIAL_TRANSACTIONS));
    localStorage.setItem(STORAGE_KEYS.SUBSCRIPTIONS, JSON.stringify(INITIAL_SUBSCRIPTIONS));
    localStorage.setItem(STORAGE_KEYS.WALLETS, JSON.stringify(INITIAL_WALLETS));
    localStorage.setItem(STORAGE_KEYS.WITHDRAWALS, JSON.stringify(INITIAL_WITHDRAWALS));
    localStorage.setItem(STORAGE_KEYS.REFUNDS, JSON.stringify(INITIAL_REFUNDS));
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, JSON.stringify('user-001'));
    notifyDbChange({ entity: 'CONFIG', action: 'reset' });
  },
};
