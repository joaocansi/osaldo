import type { ProviderInfo, ProviderKey } from '@/lib/types';
import { DomainError } from '../errors';
import { PluggyProviderAdapter } from './pluggy/pluggy.adapter';
import type { FinancialProviderAdapter } from './types';

export class ProviderRegistry {
  private readonly adapters = new Map<ProviderKey, FinancialProviderAdapter>();

  register(adapter: FinancialProviderAdapter): void {
    this.adapters.set(adapter.key, adapter);
  }

  get(key: ProviderKey): FinancialProviderAdapter {
    const adapter = this.adapters.get(key);
    if (!adapter) {
      throw new DomainError(
        404,
        'PROVIDER_NOT_FOUND',
        `Provedor financeiro "${key}" não está registrado.`
      );
    }
    return adapter;
  }

  listInfo(): ProviderInfo[] {
    return Array.from(this.adapters.values()).map((adapter) => ({
      key: adapter.key,
      displayName: adapter.displayName,
      description: adapter.description,
      configured: adapter.isConfigured(),
      configurationHint: adapter.getConfigurationHint(),
      capabilities: adapter.capabilities,
    }));
  }
}

const globalForRegistry = globalThis as unknown as {
  __verdaProviderRegistry?: ProviderRegistry;
};

export function getProviderRegistry(): ProviderRegistry {
  if (!globalForRegistry.__verdaProviderRegistry) {
    const registry = new ProviderRegistry();
    // Futuros provedores (Belvo, Klavi, Open Finance direto etc.) entram aqui:
    registry.register(new PluggyProviderAdapter());
    globalForRegistry.__verdaProviderRegistry = registry;
  }
  return globalForRegistry.__verdaProviderRegistry;
}
