// Typed bridge for Android WebView (window.AndroidAds)
export interface AndroidAdsInterface {
  showBanner?: (position: 'top' | 'bottom') => void;
  hideBanner?: () => void;
  showInterstitial?: () => void;
  showRewardedAd?: (callbackName: string, rewardType: string) => void;
  purchaseSubscription?: (productId: string, callbackName: string) => void;
  restorePurchases?: (callbackName: string) => void;
  sharePdfBase64?: (base64Pdf: string, fileName: string, message: string, phone: string) => void;
  downloadPdfBase64?: (base64Pdf: string, fileName: string) => void;
  openWhatsApp?: (phone: string, message: string) => void;
  showConsentForm?: (callbackName: string) => void;
  getConsentStatus?: () => string;
  // Anti-reinstall & anti-fraud native persistence (Block Store + EncryptedSharedPreferences)
  getNativeQuotaState?: (callbackName: string) => void;
  recordNativeDoc?: (monthKey: string) => void;
  recordNativeAd?: (dayKey: string, rewardType: string) => void;
  isPlayStoreInstall?: () => boolean;
}

export interface NativeQuotaSnapshot {
  available: boolean;
  monthlyDocs: Record<string, number>;
  monthlyBonus: Record<string, number>;
  dailyAds: Record<string, number>;
  highWaterTimestamp: number;
  isPlayStore: boolean;
}

declare global {
  interface Window {
    AndroidAds?: AndroidAdsInterface;
    __invopdfBridgeCallbacks?: Record<string, (result: string) => void>;
    __invopdfApplyNativePro?: (isPro: boolean, plan?: string) => void;
  }
}

export function isAndroidWebView(): boolean {
  return typeof window !== 'undefined' && Boolean(window.AndroidAds);
}

export function isOfficialPlayStoreInstall(): boolean {
  if (!isAndroidWebView()) return true;
  try {
    if (typeof window.AndroidAds?.isPlayStoreInstall === 'function') {
      return Boolean(window.AndroidAds.isPlayStoreInstall());
    }
  } catch {
    // ignore
  }
  return true;
}

export function invokeAndroidBanner(
  visible: boolean,
  position: 'top' | 'bottom' = 'top'
): void {
  if (!isAndroidWebView()) return;
  try {
    if (visible) {
      window.AndroidAds?.showBanner?.(position);
    } else {
      window.AndroidAds?.hideBanner?.();
    }
  } catch {
    // ignore native bridge error
  }
}

export function invokeAndroidInterstitial(): void {
  if (!isAndroidWebView()) return;
  try {
    window.AndroidAds?.showInterstitial?.();
  } catch {
    // ignore
  }
}

function registerBridgeCallback(
  cb: (payload: Record<string, unknown>) => void,
  timeoutMs = 0
): string {
  if (!window.__invopdfBridgeCallbacks) {
    window.__invopdfBridgeCallbacks = {};
  }
  const name = `cb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  let settled = false;
  let timerId: ReturnType<typeof setTimeout> | null = null;

  const cleanup = () => {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
    delete window.__invopdfBridgeCallbacks?.[name];
  };

  if (timeoutMs > 0) {
    timerId = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      cb({ timeout: true });
    }, timeoutMs);
  }

  window.__invopdfBridgeCallbacks[name] = (rawResult: string) => {
    if (settled) return;
    settled = true;
    try {
      const parsed = JSON.parse(rawResult) as Record<string, unknown>;
      cb(parsed);
    } catch {
      cb({ success: rawResult === 'true' || rawResult === 'ok', raw: rawResult });
    } finally {
      cleanup();
    }
  };
  return `window.__invopdfBridgeCallbacks.${name}`;
}

export type RewardUnlockType =
  | 'extra_doc'
  | 'remove_watermark'
  | 'unlock_csv'
  | 'ad_free_24h';

export function requestAndroidRewardedAd(
  rewardType: RewardUnlockType
): Promise<{ rewarded: boolean; message?: string }> {
  if (!isAndroidWebView() || !window.AndroidAds?.showRewardedAd) {
    return Promise.resolve({ rewarded: false, message: 'WEB_FALLBACK' });
  }
  return new Promise((resolve) => {
    const callbackPath = registerBridgeCallback((res) => {
      if (res.timeout) {
        resolve({ rewarded: false, message: 'Tiempo de espera agotado al cargar el anuncio.' });
        return;
      }
      resolve({
        rewarded: Boolean(res.rewarded || res.success),
        message: typeof res.message === 'string' ? res.message : undefined,
      });
    }, 90_000);
    try {
      window.AndroidAds?.showRewardedAd?.(callbackPath, rewardType);
    } catch {
      resolve({ rewarded: false, message: 'Error al abrir el anuncio.' });
    }
  });
}

export function requestAndroidPurchase(
  plan: 'monthly' | 'annual'
): Promise<{ purchased: boolean; plan?: 'monthly' | 'annual'; message?: string }> {
  if (!isAndroidWebView() || !window.AndroidAds?.purchaseSubscription) {
    return Promise.resolve({ purchased: false, message: 'WEB_FALLBACK' });
  }
  const productId = plan === 'monthly' ? 'invopdf_pro_mensual' : 'invopdf_pro_anual';
  return new Promise((resolve) => {
    const callbackPath = registerBridgeCallback((res) => {
      if (res.timeout) {
        resolve({ purchased: false, message: 'Tiempo de espera agotado con Google Play.' });
        return;
      }
      resolve({
        purchased: Boolean(res.purchased || res.success),
        plan,
        message: typeof res.message === 'string' ? res.message : undefined,
      });
    }, 120_000);
    try {
      window.AndroidAds?.purchaseSubscription?.(productId, callbackPath);
    } catch {
      resolve({ purchased: false, message: 'Error al iniciar Google Play Billing.' });
    }
  });
}

export function requestAndroidRestorePurchases(): Promise<{
  isPro: boolean;
  plan?: 'monthly' | 'annual';
  message?: string;
}> {
  if (!isAndroidWebView() || !window.AndroidAds?.restorePurchases) {
    return Promise.resolve({ isPro: false, message: 'WEB_FALLBACK' });
  }
  return new Promise((resolve) => {
    const callbackPath = registerBridgeCallback((res) => {
      if (res.timeout) {
        resolve({ isPro: false, message: 'No se pudo consultar Google Play a tiempo.' });
        return;
      }
      const productId = typeof res.productId === 'string' ? res.productId : '';
      const plan = productId.includes('anual') ? 'annual' : 'monthly';
      resolve({
        isPro: Boolean(res.isPro || res.success),
        plan,
        message: typeof res.message === 'string' ? res.message : undefined,
      });
    }, 15_000);
    try {
      window.AndroidAds?.restorePurchases?.(callbackPath);
    } catch {
      resolve({ isPro: false, message: 'No se pudieron verificar las compras.' });
    }
  });
}

export function requestAndroidConsentForm(): Promise<boolean> {
  if (!isAndroidWebView() || !window.AndroidAds?.showConsentForm) {
    return Promise.resolve(true);
  }
  return new Promise((resolve) => {
    const callbackPath = registerBridgeCallback((res) => {
      resolve(Boolean(res.canRequestAds ?? true));
    }, 20_000);
    try {
      window.AndroidAds?.showConsentForm?.(callbackPath);
    } catch {
      resolve(true);
    }
  });
}

function sanitizeCounterMap(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object') return {};
  const result: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const num = Math.max(0, Math.floor(Number(v) || 0));
    if (num > 0 && k.length <= 16) {
      result[k] = num;
    }
  }
  return result;
}

export function requestNativeQuotaState(): Promise<NativeQuotaSnapshot> {
  const empty: NativeQuotaSnapshot = {
    available: false,
    monthlyDocs: {},
    monthlyBonus: {},
    dailyAds: {},
    highWaterTimestamp: 0,
    isPlayStore: true,
  };
  if (!isAndroidWebView() || !window.AndroidAds?.getNativeQuotaState) {
    return Promise.resolve(empty);
  }
  return new Promise((resolve) => {
    const callbackPath = registerBridgeCallback((res) => {
      if (res.timeout) {
        resolve(empty);
        return;
      }
      resolve({
        available: true,
        monthlyDocs: sanitizeCounterMap(res.monthlyDocs),
        monthlyBonus: sanitizeCounterMap(res.monthlyBonus),
        dailyAds: sanitizeCounterMap(res.dailyAds),
        highWaterTimestamp: Math.max(0, Math.floor(Number(res.highWaterTimestamp) || 0)),
        isPlayStore: res.isPlayStore !== false,
      });
    }, 4_000);
    try {
      window.AndroidAds?.getNativeQuotaState?.(callbackPath);
    } catch {
      resolve(empty);
    }
  });
}

export function notifyNativeDocCreated(monthKey: string): void {
  if (!isAndroidWebView()) return;
  try {
    window.AndroidAds?.recordNativeDoc?.(monthKey);
  } catch {
    // ignore
  }
}

export function notifyNativeRewardedAd(
  dayKey: string,
  rewardType: RewardUnlockType
): void {
  if (!isAndroidWebView()) return;
  try {
    window.AndroidAds?.recordNativeAd?.(dayKey, rewardType);
  } catch {
    // ignore
  }
}
