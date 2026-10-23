import { PlatformConfig } from '../../types';
import { dbStorage } from '../storage';

export const MIN_PLATFORM_FEE_PERCENTAGE = 20; // 20% minimum platform fee lock
export const MIN_PLATFORM_RATE = 0.20;          // 0.20 minimum platform fee rate
export const MAX_CREATOR_RATE = 0.80;           // 0.80 maximum creator payout rate

export const configRepository = {
  get(): PlatformConfig {
    const raw = dbStorage.getConfig();
    const platformRate = Math.max(MIN_PLATFORM_RATE, raw.defaultCommissionRatePlatform ?? MIN_PLATFORM_RATE);
    const platformPct = Math.max(MIN_PLATFORM_FEE_PERCENTAGE, raw.platform_fee_percentage ?? Math.round(platformRate * 100));
    const creatorRate = Math.min(MAX_CREATOR_RATE, parseFloat((1 - platformRate).toFixed(2)));

    return {
      ...raw,
      defaultCommissionRatePlatform: platformRate,
      defaultCommissionRateCreator: creatorRate,
      platform_fee_percentage: platformPct,
    };
  },

  getConfig(): PlatformConfig {
    return this.get();
  },

  update(partial: Partial<PlatformConfig>, userRole?: string): PlatformConfig {
    // Permission check: Only logged-in admin can change platform commission rules
    if (userRole !== undefined && userRole !== 'admin') {
      throw new Error('Acesso negado: Apenas o administrador autenticado tem permissão para alterar a comissão da plataforma.');
    }

    const current = this.get();

    // Determine requested platform fee
    let requestedPlatformRate = partial.defaultCommissionRatePlatform;
    let requestedPlatformPct = partial.platform_fee_percentage;

    // Handle percentage input
    if (requestedPlatformPct !== undefined) {
      if (requestedPlatformPct < MIN_PLATFORM_FEE_PERCENTAGE) {
        console.warn(`Segurança: Tentativa de definir platform_fee_percentage (${requestedPlatformPct}%) abaixo do mínimo permitido (20%). O sistema rejeitou e manteve 20%.`);
        requestedPlatformPct = MIN_PLATFORM_FEE_PERCENTAGE;
      }
      requestedPlatformRate = parseFloat((requestedPlatformPct / 100).toFixed(2));
    }

    // Handle rate input
    if (requestedPlatformRate !== undefined) {
      if (requestedPlatformRate < MIN_PLATFORM_RATE) {
        console.warn(`Segurança: Tentativa de definir defaultCommissionRatePlatform (${requestedPlatformRate}) abaixo do mínimo permitido (0.20). O sistema rejeitou e manteve 0.20.`);
        requestedPlatformRate = MIN_PLATFORM_RATE;
      }
    }

    // Handle creator rate input (ensure creator rate does not squeeze platform below 20%)
    if (partial.defaultCommissionRateCreator !== undefined && requestedPlatformRate === undefined) {
      let creatorRate = partial.defaultCommissionRateCreator;
      if (creatorRate > MAX_CREATOR_RATE) {
        console.warn(`Segurança: Tentativa de definir repasse ao criador (${creatorRate}) acima do teto de 0.80. Travando no máximo de 0.80 para assegurar 20% à plataforma.`);
        creatorRate = MAX_CREATOR_RATE;
      }
      requestedPlatformRate = parseFloat((1 - creatorRate).toFixed(2));
    }

    // Final security clamp: Under no circumstance can platform rate be < 0.20
    const finalPlatformRate = Math.max(MIN_PLATFORM_RATE, requestedPlatformRate ?? current.defaultCommissionRatePlatform);
    const finalCreatorRate = Math.min(MAX_CREATOR_RATE, parseFloat((1 - finalPlatformRate).toFixed(2)));
    const finalPlatformPct = Math.max(MIN_PLATFORM_FEE_PERCENTAGE, Math.round(finalPlatformRate * 100));

    const updated: PlatformConfig = {
      ...current,
      ...partial,
      defaultCommissionRatePlatform: finalPlatformRate,
      defaultCommissionRateCreator: finalCreatorRate,
      platform_fee_percentage: finalPlatformPct,
    };

    dbStorage.saveConfig(updated);
    return updated;
  },

  updateConfig(partial: Partial<PlatformConfig>, userRole?: string): PlatformConfig {
    return this.update(partial, userRole);
  },

  calculateSplit(amount: number, customCreatorRate?: number) {
    const config = this.get();
    
    // Safety lock: platform must NEVER receive less than 20% of any sale value
    let creatorRate = customCreatorRate !== undefined ? customCreatorRate : config.defaultCommissionRateCreator;
    if (creatorRate > MAX_CREATOR_RATE) {
      creatorRate = MAX_CREATOR_RATE;
    }

    let platformRate = parseFloat((1 - creatorRate).toFixed(2));
    if (platformRate < MIN_PLATFORM_RATE) {
      platformRate = MIN_PLATFORM_RATE;
      creatorRate = MAX_CREATOR_RATE;
    }

    const creatorEarnings = parseFloat((amount * creatorRate).toFixed(2));
    const platformEarnings = parseFloat((amount * platformRate).toFixed(2));

    return {
      totalAmount: amount,
      creatorRate,
      platformRate,
      creatorEarnings,
      platformEarnings,
    };
  },
};

