import type { MonetizationState } from '../types';

const VAULT_CACHE_NAME = 'invopdf_vault_v1';
const VAULT_CACHE_URL = '/__invopdf_quota_vault.json';
const VAULT_LS_KEY = 'ipdf_vault_token_v1';
const INSTALL_SALT = 'PF_2026_ANTI_TAMPER_9F4A';

export interface SignedQuotaVault {
  installId: string;
  highWaterTimestamp: number;
  monthlyDocsCreated: Record<string, number>;
  monthlyBonusDocs: Record<string, number>;
  dailyRewardedAds: Record<string, number>;
  isPro: boolean;
  proPlan: 'none' | 'monthly' | 'annual';
  signature: string;
}

function computeIntegrityDigest(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  const salted = `${INSTALL_SALT}::${input}::${INSTALL_SALT.length}`;
  for (let i = 0; i < salted.length; i += 1) {
    const code = salted.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= (code + i * 17) & 0xffff;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

function canonicalizeQuotaPayload(vault: Omit<SignedQuotaVault, 'signature'>): string {
  const sortRecord = (rec: Record<string, number>) =>
    Object.keys(rec)
      .sort()
      .map((k) => `${k}:${Math.max(0, Math.floor(Number(rec[k]) || 0))}`)
      .join(',');

  return [
    vault.installId,
    Math.floor(vault.highWaterTimestamp),
    vault.isPro ? '1' : '0',
    vault.proPlan,
    sortRecord(vault.monthlyDocsCreated),
    sortRecord(vault.monthlyBonusDocs),
    sortRecord(vault.dailyRewardedAds),
  ].join('|');
}

export function signQuotaVault(payload: Omit<SignedQuotaVault, 'signature'>): SignedQuotaVault {
  const signature = computeIntegrityDigest(canonicalizeQuotaPayload(payload));
  return { ...payload, signature };
}

export function verifyQuotaVault(vault: unknown): vault is SignedQuotaVault {
  if (!vault || typeof vault !== 'object') return false;
  const v = vault as Partial<SignedQuotaVault>;
  if (typeof v.installId !== 'string' || !v.installId) return false;
  if (typeof v.signature !== 'string' || !v.signature) return false;
  if (typeof v.highWaterTimestamp !== 'number' || !Number.isFinite(v.highWaterTimestamp)) return false;

  const expected = computeIntegrityDigest(
    canonicalizeQuotaPayload({
      installId: v.installId,
      highWaterTimestamp: v.highWaterTimestamp,
      monthlyDocsCreated: v.monthlyDocsCreated || {},
      monthlyBonusDocs: v.monthlyBonusDocs || {},
      dailyRewardedAds: v.dailyRewardedAds || {},
      isPro: Boolean(v.isPro),
      proPlan: v.proPlan === 'monthly' || v.proPlan === 'annual' ? v.proPlan : 'none',
    })
  );

  return expected === v.signature;
}

function mergeMaxCounters(
  a: Record<string, number>,
  b: Record<string, number>
): Record<string, number> {
  const result: Record<string, number> = {};
  const keys = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]);
  for (const key of keys) {
    const valA = Math.max(0, Math.floor(Number(a?.[key]) || 0));
    const valB = Math.max(0, Math.floor(Number(b?.[key]) || 0));
    result[key] = Math.max(valA, valB);
  }
  return result;
}

export function createInstallId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `inst_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  }
  return `inst_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

// Clock rollback protection: returns the highest trustworthy timestamp seen so far
export function getSafeNowTimestamp(previousHighWater = 0): number {
  const wallNow = Date.now();
  // Allow tiny 60s NTP drift, otherwise enforce monotonic high-water mark
  if (previousHighWater > 0 && wallNow < previousHighWater - 60_000) {
    return previousHighWater;
  }
  return Math.max(wallNow, previousHighWater);
}

export function getSafeDateKeys(highWaterTimestamp: number): {
  monthKey: string;
  todayKey: string;
  safeTimestamp: number;
} {
  const safeTimestamp = getSafeNowTimestamp(highWaterTimestamp);
  const d = new Date(safeTimestamp);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return {
    monthKey: `${y}-${m}`,
    todayKey: `${y}-${m}-${day}`,
    safeTimestamp,
  };
}

export function readVaultSync(): SignedQuotaVault | null {
  try {
    const raw = localStorage.getItem(VAULT_LS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    return verifyQuotaVault(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function readVaultFromCacheApi(): Promise<SignedQuotaVault | null> {
  if (typeof caches === 'undefined') return null;
  try {
    const cache = await caches.open(VAULT_CACHE_NAME);
    const res = await cache.match(VAULT_CACHE_URL);
    if (!res) return null;
    const parsed = (await res.json()) as unknown;
    return verifyQuotaVault(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function persistVaultMirrors(
  monetization: MonetizationState,
  installId: string,
  highWaterTimestamp: number
): Promise<void> {
  const signed = signQuotaVault({
    installId,
    highWaterTimestamp: getSafeNowTimestamp(highWaterTimestamp),
    monthlyDocsCreated: monetization.monthlyDocsCreated,
    monthlyBonusDocs: monetization.monthlyBonusDocs,
    dailyRewardedAds: monetization.dailyRewardedAds,
    isPro: monetization.isPro,
    proPlan: monetization.proPlan,
  });

  try {
    localStorage.setItem(VAULT_LS_KEY, JSON.stringify(signed));
  } catch {
    // ignore quota error
  }

  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(VAULT_CACHE_NAME);
      await cache.put(
        VAULT_CACHE_URL,
        new Response(JSON.stringify(signed), {
          headers: { 'Content-Type': 'application/json' },
        })
      );
    } catch {
      // ignore Cache API restrictions
    }
  }
}

/**
 * Reconciles state monetization against the tamper-proof vault mirrors
 * to prevent localStorage manipulation or partial storage wipe.
 */
export function reconcileMonetizationSecurity(
  candidate: MonetizationState,
  verifiedVaults: (SignedQuotaVault | null)[],
  isAndroidNative: boolean
): {
  monetization: MonetizationState;
  installId: string;
  highWaterTimestamp: number;
  tamperingDetected: boolean;
} {
  const validVaults = verifiedVaults.filter((v): v is SignedQuotaVault => v !== null);
  let tamperingDetected = false;

  if (validVaults.length === 0) {
    // First run or full wipe: never trust forged isPro=true from unsigned storage on Android
    const safePro = isAndroidNative ? false : Boolean(candidate.isPro);
    return {
      monetization: {
        ...candidate,
        isPro: safePro,
        proPlan: safePro ? candidate.proPlan : 'none',
      },
      installId: createInstallId(),
      highWaterTimestamp: Date.now(),
      tamperingDetected: false,
    };
  }

  const primaryVault = validVaults[0];
  let mergedMonthlyDocs = { ...candidate.monthlyDocsCreated };
  let mergedBonusDocs = { ...candidate.monthlyBonusDocs };
  let mergedDailyAds = { ...candidate.dailyRewardedAds };
  let maxTimestamp = getSafeNowTimestamp(primaryVault.highWaterTimestamp);
  let vaultPro = primaryVault.isPro;
  let vaultPlan = primaryVault.proPlan;

  for (const v of validVaults) {
    mergedMonthlyDocs = mergeMaxCounters(mergedMonthlyDocs, v.monthlyDocsCreated);
    mergedBonusDocs = mergeMaxCounters(mergedBonusDocs, v.monthlyBonusDocs);
    mergedDailyAds = mergeMaxCounters(mergedDailyAds, v.dailyRewardedAds);
    maxTimestamp = Math.max(maxTimestamp, v.highWaterTimestamp);
    if (v.isPro) {
      vaultPro = true;
      vaultPlan = v.proPlan;
    }
  }

  // If candidate claims isPro=true but signed vault says false, reject forged Pro status
  if (candidate.isPro && !vaultPro) {
    tamperingDetected = true;
  }

  const maxUnlockCeiling = maxTimestamp + 25 * 60 * 60 * 1000;
  const safeAdFreeUntil = Math.min(
    maxUnlockCeiling,
    Math.max(0, Math.floor(Number(candidate.adFreeUntilTimestamp) || 0))
  );
  const safeCsvUnlockUntil = Math.min(
    maxUnlockCeiling,
    Math.max(0, Math.floor(Number(candidate.csvUnlockUntilTimestamp) || 0))
  );

  return {
    monetization: {
      ...candidate,
      isPro: vaultPro,
      proPlan: vaultPro ? vaultPlan : 'none',
      monthlyDocsCreated: mergedMonthlyDocs,
      monthlyBonusDocs: mergedBonusDocs,
      dailyRewardedAds: mergedDailyAds,
      adFreeUntilTimestamp: safeAdFreeUntil,
      csvUnlockUntilTimestamp: safeCsvUnlockUntil,
    },
    installId: primaryVault.installId,
    highWaterTimestamp: maxTimestamp,
    tamperingDetected,
  };
}

export function sanitizeText(value: unknown, maxLength = 300): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[<>]/g, '').slice(0, maxLength);
}

/**
 * Safely clears temporary caches and session memory and reloads the app
 * if it ever feels slow, WITHOUT touching saved invoices, clients, profile,
 * or the tamper-proof quota vault.
 */
export async function clearSafeCacheAndRestart(): Promise<void> {
  try {
    if (typeof caches !== 'undefined') {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name !== VAULT_CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    }
  } catch {
    // ignore cache restrictions
  }
  try {
    sessionStorage.clear();
  } catch {
    // ignore
  }
  if (typeof window !== 'undefined') {
    window.location.reload();
  }
}
