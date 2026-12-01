import type { Account } from './types';

/**
 * Contrato de persistência local compartilhado entre a landing e o simulador.
 * Ver specs/001-landing-cadastro-alertas/contracts/storage-contract.md
 *
 * As duas aplicações são publicadas na mesma origem (landing em "/" e simulador em
 * "/simulador/"), então compartilham o localStorage. Não há backend: é um protótipo.
 */
export const STORAGE_KEY = 'eu-cuido:account:v1';
export const CHANNEL_NAME = 'eu-cuido';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function defaultStorage(): StorageLike | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function isAccount(value: unknown): value is Account {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<Account>;
  return (
    typeof v.id === 'string' &&
    !!v.responsavel &&
    !!v.pessoa &&
    !!v.checkin &&
    Array.isArray(v.rede) &&
    Array.isArray(v.lembretes)
  );
}

export function loadAccount(storage: StorageLike | null = defaultStorage()): Account | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isAccount(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveAccount(account: Account, storage: StorageLike | null = defaultStorage()): boolean {
  if (!storage) return false;
  try {
    const toSave: Account = { ...account, atualizadoEm: new Date().toISOString() };
    storage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    notifyChange();
    return true;
  } catch {
    return false;
  }
}

export function clearAccount(storage: StorageLike | null = defaultStorage()): void {
  try {
    storage?.removeItem(STORAGE_KEY);
    notifyChange();
  } catch {
    /* ignora */
  }
}

function notifyChange() {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage({ type: 'account-updated' });
      ch.close();
    }
  } catch {
    /* ignora */
  }
}

/** Assina mudanças feitas em outra aba (BroadcastChannel + evento storage). */
export function onAccountChange(cb: () => void): () => void {
  const cleanups: (() => void)[] = [];
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.onmessage = () => cb();
      cleanups.push(() => ch.close());
    }
  } catch {
    /* ignora */
  }
  if (typeof window !== 'undefined') {
    const handler = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) cb();
    };
    window.addEventListener('storage', handler);
    cleanups.push(() => window.removeEventListener('storage', handler));
  }
  return () => cleanups.forEach((fn) => fn());
}

/** Exporta/importa a conta como JSON (para levar a configuração a outro navegador). */
export function exportAccountJson(account: Account): string {
  return JSON.stringify(account, null, 2);
}

export function importAccountJson(json: string): Account | null {
  try {
    const parsed: unknown = JSON.parse(json);
    return isAccount(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
