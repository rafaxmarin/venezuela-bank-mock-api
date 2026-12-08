import { mercantilBankAdapter } from '../mercantil/mercantil.service.js';
import { banescoBankAdapter } from '../banesco/banesco.service.js';
import { bdvBankAdapter } from '../bdv/bdv.service.js';
import type { BankAdapter, BankMetadata } from './payment.types.js';

const registry = new Map<string, BankAdapter>();

export function registerBank(adapter: BankAdapter): void {
  registry.set(adapter.code, adapter);
}

export function getBankAdapter(bankCode: string): BankAdapter | undefined {
  return registry.get(bankCode.trim());
}

export function listRegisteredBanks(): BankMetadata[] {
  return Array.from(registry.values()).map((adapter) => ({
    code: adapter.code,
    name: adapter.name,
    shortName: adapter.shortName,
    supportsC2P: adapter.supportsC2P,
    supportsValidate: adapter.supportsValidate,
    sandboxEndpoints: adapter.sandboxEndpoints,
  }));
}

// Registro inicial de bancos soportados (SUDEBAN)
registerBank(mercantilBankAdapter);
registerBank(banescoBankAdapter);
registerBank(bdvBankAdapter);
