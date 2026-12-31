import { detectDefaultLanguage, SUPPORTED_LANGUAGES, type LanguageCode } from '../i18n/translations';
import type {
  AppBackupPayload,
  AppDataState,
  BusinessProfile,
  Client,
  DevAdMobConfig,
  DocumentRecord,
  DocumentStatus,
  LineItem,
  MonetizationState,
  ServiceItem,
} from '../types';
import { isAndroidWebView } from './androidBridge';
import {
  createInstallId,
  getSafeNowTimestamp,
  persistVaultMirrors,
  readVaultFromCacheApi,
  readVaultSync,
  reconcileMonetizationSecurity,
  sanitizeText,
} from './security';

const STORAGE_KEY = 'invopdf_state_v1';
const LEGACY_STORAGE_KEY = 'presufacil_pdf_state_v1';
const IDB_NAME = 'invopdf_db';
const IDB_STORE = 'app_state';
const IDB_KEY = 'primary_state';

export const DEFAULT_PROFILE: BusinessProfile = {
  businessName: '',
  taxId: '',
  address: '',
  phone: '',
  email: '',
  iban: '',
  bizum: '',
  logoDataUrl: '',
  currencySymbol: '€',
  taxName: 'IVA',
  defaultTaxRate: 21,
  defaultIrpfRate: 0,
  defaultNotes: 'Validez del presupuesto: 15 días. Pago por transferencia bancaria o Bizum.',
};

export const DEFAULT_MONETIZATION: MonetizationState = {
  isPro: false,
  proPlan: 'none',
  monthlyDocsCreated: {},
  monthlyBonusDocs: {},
  dailyRewardedAds: {},
  adFreeUntilTimestamp: 0,
  csvUnlockUntilTimestamp: 0,
  gdprConsentChecked: false,
  gdprPersonalizedAds: false,
};

export const DEFAULT_DEV_CONFIG: DevAdMobConfig = {
  adMode: 'test',
  enableBanner: true,
  enableInterstitial: true,
  enableRewarded: true,
  appId: '',
  bannerId: '',
  interstitialId: '',
  rewardedId: '',
  testAppId: 'ca-app-pub-3940256099942544~3347511713',
  testBannerId: 'ca-app-pub-3940256099942544/6300978111',
  testInterstitialId: 'ca-app-pub-3940256099942544/1033173712',
  testRewardedId: 'ca-app-pub-3940256099942544/5224354917',
  websiteUrl: 'https://otrapagina1234-ai.github.io',
  youtubeUrl: 'https://www.youtube.com/@AMPAppsoficial',
};

export function createInitialState(): AppDataState {
  return {
    profile: { ...DEFAULT_PROFILE },
    clients: [],
    services: [],
    documents: [],
    monetization: { ...DEFAULT_MONETIZATION },
    theme: 'light',
    language: detectDefaultLanguage(),
    devConfig: { ...DEFAULT_DEV_CONFIG },
  };
}

function sanitizeSafeWebUrl(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed.slice(0, 300);
  }
  return fallback;
}

function sanitizeSafeLogoDataUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed.slice(0, 1_500_000);
  }
  return '';
}

function sanitizeNumberBound(raw: unknown, min: number, max: number, fallback: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function sanitizeProfile(raw: Partial<BusinessProfile> | undefined): BusinessProfile {
  const base = DEFAULT_PROFILE;
  if (!raw || typeof raw !== 'object') return { ...base };
  return {
    businessName: sanitizeText(raw.businessName, 120),
    taxId: sanitizeText(raw.taxId, 40),
    address: sanitizeText(raw.address, 220),
    phone: sanitizeText(raw.phone, 40),
    email: sanitizeText(raw.email, 120),
    iban: sanitizeText(raw.iban, 50),
    bizum: sanitizeText(raw.bizum, 50),
    logoDataUrl: sanitizeSafeLogoDataUrl(raw.logoDataUrl),
    currencySymbol: sanitizeText(raw.currencySymbol, 8) || base.currencySymbol,
    taxName: sanitizeText(raw.taxName, 16) || base.taxName,
    defaultTaxRate: sanitizeNumberBound(raw.defaultTaxRate, 0, 100, base.defaultTaxRate),
    defaultIrpfRate: sanitizeNumberBound(raw.defaultIrpfRate, -50, 0, base.defaultIrpfRate),
    defaultNotes:
      typeof raw.defaultNotes === 'string'
        ? sanitizeText(raw.defaultNotes, 600)
        : base.defaultNotes,
  };
}

function sanitizeClients(raw: unknown): Client[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 2000)
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((c) => ({
      id: sanitizeText(c.id, 60) || createInstallId(),
      name: sanitizeText(c.name, 140),
      taxId: sanitizeText(c.taxId, 40),
      phone: sanitizeText(c.phone, 40),
      email: sanitizeText(c.email, 120),
      address: sanitizeText(c.address, 220),
      createdAt: sanitizeText(c.createdAt, 40) || new Date().toISOString(),
    }))
    .filter((c) => c.name.trim().length > 0);
}

function sanitizeServices(raw: unknown): ServiceItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 2000)
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((s) => ({
      id: sanitizeText(s.id, 60) || createInstallId(),
      title: sanitizeText(s.title, 140),
      description: sanitizeText(s.description, 300),
      unitPrice: sanitizeNumberBound(s.unitPrice, 0, 100_000_000, 0),
      unit: sanitizeText(s.unit, 24) || 'ud',
      createdAt: sanitizeText(s.createdAt, 40) || new Date().toISOString(),
    }))
    .filter((s) => s.title.trim().length > 0);
}

function sanitizeLineItems(raw: unknown): LineItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 200)
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((i) => ({
      id: sanitizeText(i.id, 60) || createInstallId(),
      description: sanitizeText(i.description, 300),
      quantity: sanitizeNumberBound(i.quantity, 0, 1_000_000, 1),
      unitPrice: sanitizeNumberBound(i.unitPrice, 0, 100_000_000, 0),
    }));
}

function sanitizeDocuments(raw: unknown): DocumentRecord[] {
  if (!Array.isArray(raw)) return [];
  const validStatuses: DocumentStatus[] = ['draft', 'sent', 'accepted', 'paid'];
  return raw
    .slice(0, 5000)
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((d) => {
      const status = validStatuses.includes(d.status as DocumentStatus)
        ? (d.status as DocumentStatus)
        : 'draft';
      return {
        id: sanitizeText(d.id, 60) || createInstallId(),
        type: d.type === 'invoice' ? ('invoice' as const) : ('quote' as const),
        number: sanitizeText(d.number, 40) || '2026-001',
        status,
        issueDate: sanitizeText(d.issueDate, 20),
        dueDate: sanitizeText(d.dueDate, 20),
        clientId: typeof d.clientId === 'string' ? sanitizeText(d.clientId, 60) : undefined,
        clientName: sanitizeText(d.clientName, 140),
        clientTaxId: sanitizeText(d.clientTaxId, 40),
        clientPhone: sanitizeText(d.clientPhone, 40),
        clientEmail: sanitizeText(d.clientEmail, 120),
        clientAddress: sanitizeText(d.clientAddress, 220),
        items: sanitizeLineItems(d.items),
        discountPercent: sanitizeNumberBound(d.discountPercent, 0, 100, 0),
        taxName: sanitizeText(d.taxName, 16) || 'IVA',
        taxRate: sanitizeNumberBound(d.taxRate, 0, 100, 21),
        irpfRate: sanitizeNumberBound(d.irpfRate, -50, 0, 0),
        notes: sanitizeText(d.notes, 1000),
        hideWatermarkOnce: Boolean(d.hideWatermarkOnce),
        convertedFromId:
          typeof d.convertedFromId === 'string' ? sanitizeText(d.convertedFromId, 60) : undefined,
        convertedFromNumber:
          typeof d.convertedFromNumber === 'string'
            ? sanitizeText(d.convertedFromNumber, 40)
            : undefined,
        convertedToId:
          typeof d.convertedToId === 'string' ? sanitizeText(d.convertedToId, 60) : undefined,
        convertedToNumber:
          typeof d.convertedToNumber === 'string'
            ? sanitizeText(d.convertedToNumber, 40)
            : undefined,
        createdAt: sanitizeText(d.createdAt, 40) || new Date().toISOString(),
        updatedAt: sanitizeText(d.updatedAt, 40) || new Date().toISOString(),
      };
    });
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(IDB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readFromIndexedDB(): Promise<Partial<AppDataState> | null> {
  const db = await openDatabase();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_KEY);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as Partial<AppDataState>) || null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

async function writeToIndexedDB(state: AppDataState): Promise<void> {
  const db = await openDatabase();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(state, IDB_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

function mergeWithDefaults(raw: Partial<AppDataState> | null): AppDataState {
  const base = createInitialState();
  if (!raw || typeof raw !== 'object') return base;

  const rawDev = (raw.devConfig || {}) as Partial<DevAdMobConfig>;

  return {
    profile: sanitizeProfile(raw.profile),
    clients: sanitizeClients(raw.clients),
    services: sanitizeServices(raw.services),
    documents: sanitizeDocuments(raw.documents),
    monetization: {
      ...base.monetization,
      ...(raw.monetization || {}),
      monthlyDocsCreated: { ...(raw.monetization?.monthlyDocsCreated || {}) },
      monthlyBonusDocs: { ...(raw.monetization?.monthlyBonusDocs || {}) },
      dailyRewardedAds: { ...(raw.monetization?.dailyRewardedAds || {}) },
      adFreeUntilTimestamp: sanitizeNumberBound(
        raw.monetization?.adFreeUntilTimestamp,
        0,
        Date.now() + 25 * 60 * 60 * 1000,
        0
      ),
      csvUnlockUntilTimestamp: sanitizeNumberBound(
        raw.monetization?.csvUnlockUntilTimestamp,
        0,
        Date.now() + 25 * 60 * 60 * 1000,
        0
      ),
    },
    theme: raw.theme === 'dark' ? 'dark' : 'light',
    language: SUPPORTED_LANGUAGES.some((l) => l.code === raw.language)
      ? (raw.language as LanguageCode)
      : detectDefaultLanguage(),
    devConfig: {
      ...base.devConfig,
      ...rawDev,
      websiteUrl:
        !rawDev.websiteUrl || rawDev.websiteUrl.includes('tuweb-apps.com')
          ? base.devConfig.websiteUrl
          : sanitizeSafeWebUrl(rawDev.websiteUrl, base.devConfig.websiteUrl),
      youtubeUrl:
        !rawDev.youtubeUrl || rawDev.youtubeUrl.includes('@tu_canal_apps')
          ? base.devConfig.youtubeUrl
          : sanitizeSafeWebUrl(rawDev.youtubeUrl, base.devConfig.youtubeUrl),
    },
  };
}

export interface SecuredHydrationResult {
  state: AppDataState;
  installId: string;
  highWaterTimestamp: number;
  tamperingDetected: boolean;
}

export function loadSecuredStateSync(): SecuredHydrationResult {
  let rawParsed: Partial<AppDataState> | null = null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (raw) {
      rawParsed = JSON.parse(raw) as Partial<AppDataState>;
    }
  } catch {
    // ignore storage errors
  }

  const merged = mergeWithDefaults(rawParsed);
  const lsVault = readVaultSync();
  const secured = reconcileMonetizationSecurity(
    merged.monetization,
    [lsVault],
    isAndroidWebView()
  );

  return {
    state: {
      ...merged,
      monetization: secured.monetization,
    },
    installId: secured.installId,
    highWaterTimestamp: secured.highWaterTimestamp,
    tamperingDetected: secured.tamperingDetected,
  };
}

export function loadStateSync(): AppDataState {
  return loadSecuredStateSync().state;
}

export async function loadSecuredStateAsync(): Promise<SecuredHydrationResult> {
  const [idbData, cacheVault] = await Promise.all([
    readFromIndexedDB(),
    readVaultFromCacheApi(),
  ]);
  const lsVault = readVaultSync();

  let lsData: Partial<AppDataState> | null = null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (raw) {
      lsData = JSON.parse(raw) as Partial<AppDataState>;
    }
  } catch {
    // ignore
  }

  const merged = mergeWithDefaults(idbData || lsData);
  const secured = reconcileMonetizationSecurity(
    merged.monetization,
    [lsVault, cacheVault],
    isAndroidWebView()
  );

  return {
    state: {
      ...merged,
      monetization: secured.monetization,
    },
    installId: secured.installId,
    highWaterTimestamp: secured.highWaterTimestamp,
    tamperingDetected: secured.tamperingDetected,
  };
}

export async function loadStateAsync(): Promise<AppDataState> {
  const res = await loadSecuredStateAsync();
  return res.state;
}

export function saveState(
  state: AppDataState,
  securityMeta?: { installId: string; highWaterTimestamp: number }
): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // If logo makes localStorage exceed quota, save without logo in localStorage while keeping full copy in IndexedDB
    try {
      const slim: AppDataState = {
        ...state,
        profile: { ...state.profile, logoDataUrl: '' },
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(slim));
    } catch {
      // ignore
    }
  }
  void writeToIndexedDB(state);

  const installId = securityMeta?.installId || readVaultSync()?.installId || createInstallId();
  const safeTs = getSafeNowTimestamp(securityMeta?.highWaterTimestamp || 0);
  void persistVaultMirrors(state.monetization, installId, safeTs);
}

export function buildBackupJson(state: AppDataState): string {
  const payload: AppBackupPayload = {
    app: 'InvoPDF',
    version: 1,
    exportedAt: new Date().toISOString(),
    data: {
      profile: state.profile,
      clients: state.clients,
      services: state.services,
      documents: state.documents,
      theme: state.theme,
      language: state.language,
    },
  };
  return JSON.stringify(payload, null, 2);
}

export function parseBackupJson(jsonText: string, currentState: AppDataState): AppDataState {
  if (typeof jsonText !== 'string' || jsonText.length > 6_000_000) {
    throw new Error('El archivo es demasiado grande o no es válido.');
  }

  const parsed = JSON.parse(jsonText) as Partial<AppBackupPayload> & Partial<AppDataState>;

  if (
    parsed &&
    (parsed.app === 'InvoPDF' || parsed.app === 'PresuFacilPDF') &&
    parsed.data &&
    typeof parsed.data === 'object'
  ) {
    const merged = mergeWithDefaults({
      ...parsed.data,
      devConfig: currentState.devConfig,
      monetization: currentState.monetization,
    });
    // Never allow imported JSON to alter Pro status, quotas or developer config
    return {
      ...merged,
      devConfig: currentState.devConfig,
      monetization: currentState.monetization,
    };
  }

  // Also allow raw AppDataState import if valid
  if (parsed && (parsed.profile || Array.isArray(parsed.documents) || Array.isArray(parsed.clients))) {
    const merged = mergeWithDefaults({
      ...parsed,
      devConfig: currentState.devConfig,
      monetization: currentState.monetization,
    });
    return {
      ...merged,
      devConfig: currentState.devConfig,
      monetization: currentState.monetization,
    };
  }

  throw new Error('El archivo seleccionado no es una copia de seguridad válida de InvoPDF.');
}

export async function compressImageFileToDataUrl(file: File, maxSize = 420): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo procesar la imagen'));
          return;
        }
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        // Preserve transparency for PNG logos, otherwise JPEG 0.85
        const isPng = file.type === 'image/png' || file.type === 'image/webp';
        resolve(canvas.toDataURL(isPng ? 'image/png' : 'image/jpeg', 0.86));
      };
      img.onerror = () => reject(new Error('Imagen no válida'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Error leyendo archivo'));
    reader.readAsDataURL(file);
  });
}
