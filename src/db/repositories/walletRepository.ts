import { Wallet } from '../../types';
import { dbStorage } from '../storage';
import { firestoreFinancialService } from '../../services/firestoreFinancialService';

export const walletRepository = {
  getAll(): Wallet[] {
    return dbStorage.getWallets();
  },

  /**
   * Sincroniza carteiras do Firestore com o armazenamento local
   */
  async syncFromFirestore(): Promise<Wallet[]> {
    try {
      const cloudWallets = await firestoreFinancialService.getAllWallets();
      if (cloudWallets && cloudWallets.length > 0) {
        const local = this.getAll();
        const map = new Map<string, Wallet>(local.map((w) => [w.ownerId, w]));
        for (const w of cloudWallets) {
          map.set(w.ownerId, w);
        }
        const merged: Wallet[] = Array.from(map.values());
        dbStorage.saveWallets(merged);
        return merged;
      }
    } catch (e) {
      console.warn('[walletRepository] Erro ao sincronizar carteiras do Firestore:', e);
    }
    return this.getAll();
  },

  getByOwnerId(ownerId: string): Wallet | undefined {
    const isOfficialCreator =
      ownerId === 'dev-001' ||
      ownerId === 'dev-user-001' ||
      ownerId === 'dev-user-admin-001' ||
      ownerId === 'dev-1' ||
      ownerId === 'dev-003' ||
      ownerId.includes('alex') ||
      ownerId.startsWith('dev-user-');

    const canonicalOwnerId = isOfficialCreator ? 'dev-001' : ownerId;
    return this.getAll().find((w) => w.ownerId === canonicalOwnerId);
  },

  getOrCreateWallet(ownerId: string, ownerType: 'developer' | 'platform' = 'developer'): Wallet {
    const isOfficialCreator =
      ownerId === 'dev-001' ||
      ownerId === 'dev-user-001' ||
      ownerId === 'dev-user-admin-001' ||
      ownerId === 'dev-1' ||
      ownerId === 'dev-003' ||
      ownerId.includes('alex') ||
      ownerId.startsWith('dev-user-');

    const canonicalOwnerId = isOfficialCreator ? 'dev-001' : ownerId;
    let wallet = this.getByOwnerId(canonicalOwnerId);
    if (wallet) {
      // Ensure all fields are initialized
      if (wallet.availableBalance === undefined) {
        wallet.availableBalance = wallet.balance || 0;
      }
      if (wallet.pendingBalance === undefined) {
        wallet.pendingBalance = 0;
      }
      if (wallet.totalGrossSales === undefined) {
        wallet.totalGrossSales = wallet.availableBalance * 1.25;
      }
      if (wallet.totalCommissionPlatform === undefined) {
        wallet.totalCommissionPlatform = wallet.totalGrossSales * 0.20;
      }
      if (wallet.totalNetEarnings === undefined) {
        wallet.totalNetEarnings = wallet.totalGrossSales * 0.80;
      }
      if (wallet.totalWithdrawn === undefined) {
        wallet.totalWithdrawn = 0;
      }
      return wallet;
    }

    const newWallet: Wallet = {
      id: `wallet-${canonicalOwnerId}-${Date.now()}`,
      ownerId: canonicalOwnerId,
      ownerType,
      balance: 0,
      availableBalance: 0,
      pendingBalance: 0,
      totalGrossSales: 0,
      totalCommissionPlatform: 0,
      totalNetEarnings: 0,
      totalWithdrawn: 0,
      currency: 'BRL',
      updatedAt: new Date().toISOString(),
    };

    const all = this.getAll();
    dbStorage.saveWallets([...all, newWallet]);
    return newWallet;
  },

  getPlatformWallet(): Wallet {
    const wallet = this.getByOwnerId('platform-treasury');
    if (wallet) return wallet;
    return this.getOrCreateWallet('platform-treasury', 'platform');
  },

  creditSale(
    developerId: string,
    grossAmount: number,
    creatorNetAmount: number,
    platformFeeAmount: number
  ): Wallet {
    const wallet = this.getOrCreateWallet(developerId, 'developer');
    const all = this.getAll();
    const index = all.findIndex((w) => w.id === wallet.id);

    const updated: Wallet = {
      ...wallet,
      balance: parseFloat(((wallet.availableBalance || 0) + creatorNetAmount).toFixed(2)),
      availableBalance: parseFloat(((wallet.availableBalance || 0) + creatorNetAmount).toFixed(2)),
      totalGrossSales: parseFloat(((wallet.totalGrossSales || 0) + grossAmount).toFixed(2)),
      totalCommissionPlatform: parseFloat(((wallet.totalCommissionPlatform || 0) + platformFeeAmount).toFixed(2)),
      totalNetEarnings: parseFloat(((wallet.totalNetEarnings || 0) + creatorNetAmount).toFixed(2)),
      updatedAt: new Date().toISOString(),
    };

    if (index >= 0) {
      all[index] = updated;
    } else {
      all.push(updated);
    }
    dbStorage.saveWallets(all);

    // Persiste no Firebase Firestore
    try {
      firestoreFinancialService.saveWallet(updated);
    } catch {}

    // Também credita a comissão na carteira da plataforma
    this.creditPlatformFee(platformFeeAmount, grossAmount);

    return updated;
  },

  creditPlatformFee(feeAmount: number, grossAmount: number): Wallet {
    const platWallet = this.getPlatformWallet();
    const all = this.getAll();
    const index = all.findIndex((w) => w.id === platWallet.id);

    const updated: Wallet = {
      ...platWallet,
      balance: parseFloat(((platWallet.availableBalance || 0) + feeAmount).toFixed(2)),
      availableBalance: parseFloat(((platWallet.availableBalance || 0) + feeAmount).toFixed(2)),
      totalGrossSales: parseFloat(((platWallet.totalGrossSales || 0) + grossAmount).toFixed(2)),
      totalCommissionPlatform: parseFloat(((platWallet.totalCommissionPlatform || 0) + feeAmount).toFixed(2)),
      totalNetEarnings: parseFloat(((platWallet.totalNetEarnings || 0) + feeAmount).toFixed(2)),
      updatedAt: new Date().toISOString(),
    };

    if (index >= 0) {
      all[index] = updated;
    } else {
      all.push(updated);
    }
    dbStorage.saveWallets(all);

    try {
      firestoreFinancialService.saveWallet(updated);
    } catch {}

    return updated;
  },

  holdFundsForWithdrawal(developerId: string, amount: number): Wallet | undefined {
    const wallet = this.getOrCreateWallet(developerId, 'developer');
    const all = this.getAll();
    const index = all.findIndex((w) => w.id === wallet.id);

    const currentAvail = wallet.availableBalance ?? wallet.balance ?? 0;
    const currentPending = wallet.pendingBalance ?? 0;

    const updated: Wallet = {
      ...wallet,
      availableBalance: parseFloat(Math.max(0, currentAvail - amount).toFixed(2)),
      balance: parseFloat(Math.max(0, currentAvail - amount).toFixed(2)),
      pendingBalance: parseFloat((currentPending + amount).toFixed(2)),
      updatedAt: new Date().toISOString(),
    };

    if (index >= 0) {
      all[index] = updated;
      dbStorage.saveWallets(all);
      try {
        firestoreFinancialService.saveWallet(updated);
      } catch {}
      return updated;
    }
    return undefined;
  },

  refundRejectedWithdrawal(developerId: string, amount: number): Wallet | undefined {
    const wallet = this.getOrCreateWallet(developerId, 'developer');
    const all = this.getAll();
    const index = all.findIndex((w) => w.id === wallet.id);

    const currentAvail = wallet.availableBalance ?? wallet.balance ?? 0;
    const currentPending = wallet.pendingBalance ?? 0;

    const updated: Wallet = {
      ...wallet,
      availableBalance: parseFloat((currentAvail + amount).toFixed(2)),
      balance: parseFloat((currentAvail + amount).toFixed(2)),
      pendingBalance: parseFloat(Math.max(0, currentPending - amount).toFixed(2)),
      updatedAt: new Date().toISOString(),
    };

    if (index >= 0) {
      all[index] = updated;
      dbStorage.saveWallets(all);
      try {
        firestoreFinancialService.saveWallet(updated);
      } catch {}
      return updated;
    }
    return undefined;
  },

  finalizePaidWithdrawal(developerId: string, amount: number): Wallet | undefined {
    const wallet = this.getOrCreateWallet(developerId, 'developer');
    const all = this.getAll();
    const index = all.findIndex((w) => w.id === wallet.id);

    const currentPending = wallet.pendingBalance ?? 0;
    const currentWithdrawn = wallet.totalWithdrawn ?? 0;

    const updated: Wallet = {
      ...wallet,
      pendingBalance: parseFloat(Math.max(0, currentPending - amount).toFixed(2)),
      totalWithdrawn: parseFloat((currentWithdrawn + amount).toFixed(2)),
      updatedAt: new Date().toISOString(),
    };

    if (index >= 0) {
      all[index] = updated;
      dbStorage.saveWallets(all);
      try {
        firestoreFinancialService.saveWallet(updated);
      } catch {}
      return updated;
    }
    return undefined;
  },

  updateBalance(walletId: string, deltaAmount: number): Wallet | undefined {
    const all = this.getAll();
    const index = all.findIndex((w) => w.id === walletId);
    if (index === -1) return undefined;
    const currentAvail = all[index].availableBalance ?? all[index].balance ?? 0;
    all[index].availableBalance = parseFloat((currentAvail + deltaAmount).toFixed(2));
    all[index].balance = all[index].availableBalance;
    all[index].updatedAt = new Date().toISOString();
    dbStorage.saveWallets(all);
    try {
      firestoreFinancialService.saveWallet(all[index]);
    } catch {}
    return all[index];
  },
};

