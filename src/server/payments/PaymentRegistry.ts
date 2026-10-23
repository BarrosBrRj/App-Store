import { PaymentProvider } from './PaymentProvider';
import { MercadoPagoProvider } from './MercadoPagoProvider';

/**
 * Registry Pattern para gerenciar os provedores de pagamento disponíveis.
 * Permite selecionar o gateway padrão ou trocar dinamicamente no futuro.
 */
export class PaymentRegistry {
  private static instance: PaymentRegistry;
  private providers: Map<string, PaymentProvider> = new Map();
  private defaultProviderId = 'mercadopago';

  private constructor() {
    // Registra o Mercado Pago como provedor nativo inicial
    this.register(new MercadoPagoProvider());
  }

  public static getInstance(): PaymentRegistry {
    if (!PaymentRegistry.instance) {
      PaymentRegistry.instance = new PaymentRegistry();
    }
    return PaymentRegistry.instance;
  }

  /**
   * Registra um novo provedor de pagamento
   */
  public register(provider: PaymentProvider): void {
    this.providers.set(provider.id, provider);
  }

  /**
   * Obtém o provedor pelo ID ou o provedor padrão configurado
   */
  public getProvider(id?: string): PaymentProvider {
    const targetId = id || this.defaultProviderId;
    const provider = this.providers.get(targetId);
    if (!provider) {
      throw new Error(`Provedor de pagamento '${targetId}' não está registrado.`);
    }
    return provider;
  }

  /**
   * Define qual o provedor padrão do sistema
   */
  public setDefaultProvider(id: string): void {
    if (!this.providers.has(id)) {
      throw new Error(`Não é possível definir '${id}' como padrão pois não está registrado.`);
    }
    this.defaultProviderId = id;
  }

  /**
   * Lista todos os provedores registrados e seus status
   */
  public listProviders(): Array<{ id: string; name: string; isConfigured: boolean }> {
    return Array.from(this.providers.values()).map(p => ({
      id: p.id,
      name: p.name,
      isConfigured: p.isConfigured(),
    }));
  }
}
