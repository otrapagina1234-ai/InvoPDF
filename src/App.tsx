import { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  BookUser,
  Code2,
  FileText,
  Moon,
  Plus,
  Settings,
  Sun,
} from 'lucide-react';
import {
  APP_VERSION,
  DAILY_REWARDED_AD_LIMIT,
  FREE_MONTHLY_DOC_LIMIT,
  type AppDataState,
  type BusinessProfile,
  type Client,
  type DevAdMobConfig,
  type DocumentRecord,
  type DocumentStatus,
  type DocumentType,
  type ServiceItem,
  type ThemeMode,
} from './types';
import {
  getLanguageInfo,
  getTranslations,
  type LanguageCode,
} from './i18n/translations';
import {
  addDaysISO,
  generateId,
  getNextDocumentNumber,
  getTodayISO,
} from './utils/calculations';
import {
  buildBackupJson,
  loadSecuredStateAsync,
  loadSecuredStateSync,
  parseBackupJson,
  saveState,
} from './utils/storage';
import { getSafeDateKeys } from './utils/security';
import { triggerBlobDownload } from './utils/pdfGenerator';
import {
  invokeAndroidBanner,
  invokeAndroidInterstitial,
  isAndroidWebView,
  notifyNativeDocCreated,
  notifyNativeRewardedAd,
  requestAndroidRestorePurchases,
  requestNativeQuotaState,
  type RewardUnlockType,
} from './utils/androidBridge';
import { AdBannerSlot } from './components/AdBannerSlot';
import { DocumentsView } from './components/DocumentsView';
import { DirectoryView } from './components/DirectoryView';
import { AccountingView } from './components/AccountingView';
import { SettingsView } from './components/SettingsView';
import { DocumentEditor } from './components/DocumentEditor';
import { DocumentPreviewModal } from './components/DocumentPreviewModal';
import { ProModal } from './components/ProModal';
import { RewardedAdModal } from './components/RewardedAdModal';
import { PrivacyPolicyView } from './components/PrivacyPolicyView';
import { DevConsoleModal } from './components/DevConsoleModal';

type MainTab = 'documents' | 'directory' | 'accounting' | 'settings';

function mergeMaxMap(a: Record<string, number>, b: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    out[key] = Math.max(Math.floor(a[key] || 0), Math.floor(b[key] || 0));
  }
  return out;
}

export default function App() {
  const initialHydrationRef = useRef<ReturnType<typeof loadSecuredStateSync> | null>(null);
  if (!initialHydrationRef.current) {
    initialHydrationRef.current = loadSecuredStateSync();
  }

  const installIdRef = useRef<string>(initialHydrationRef.current.installId);
  const highWaterTimestampRef = useRef<number>(initialHydrationRef.current.highWaterTimestamp);

  const [appState, setAppState] = useState<AppDataState>(() => initialHydrationRef.current!.state);
  const [activeTab, setActiveTab] = useState<MainTab>('documents');
  const [editingDoc, setEditingDoc] = useState<{ doc: DocumentRecord; isNew: boolean } | null>(null);
  const [previewDocId, setPreviewDocId] = useState<string | null>(null);
  const [showProModal, setShowProModal] = useState(false);
  const [showDevMenu, setShowDevMenu] = useState(false);
  const [rewardedRequest, setRewardedRequest] = useState<{
    type: RewardUnlockType;
    onRewarded: () => void;
  } | null>(null);
  const [toast, setToast] = useState('');

  // Smart interstitial frequency-cap state (never annoys users)
  const savedDocsThisSessionRef = useRef(0);
  const lastInterstitialAtRef = useRef(0);
  const lastRewardedAtRef = useRef(0);

  // Detect /?privacy=true
  const [isPrivacyRoute, setIsPrivacyRoute] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('privacy') === 'true';
  });

  // Menú Dev is visible ONLY in development / Android Studio dev environment (never in production builds)
  const isDevOnly = import.meta.env.DEV;

  const t = getTranslations(appState.language);
  const langInfo = getLanguageInfo(appState.language);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? '' : curr)), 3200);
  };

  // Hydrate full state from IndexedDB + Cache API vault + Android Block Store & Play Billing
  useEffect(() => {
    let active = true;

    window.__invopdfApplyNativePro = (isPro: boolean, plan?: string) => {
      if (!active) return;
      const validPlan: 'none' | 'monthly' | 'annual' =
        isPro ? (plan === 'annual' ? 'annual' : 'monthly') : 'none';
      setAppState((prev) => ({
        ...prev,
        monetization: {
          ...prev.monetization,
          isPro,
          proPlan: validPlan,
        },
      }));
    };

    void (async () => {
      const secured = await loadSecuredStateAsync();
      if (!active) return;

      installIdRef.current = secured.installId;
      highWaterTimestampRef.current = Math.max(
        highWaterTimestampRef.current,
        secured.highWaterTimestamp
      );

      let reconciledState = secured.state;

      if (isAndroidWebView()) {
        const [nativeQuota, billingStatus] = await Promise.all([
          requestNativeQuotaState(),
          requestAndroidRestorePurchases(),
        ]);
        if (!active) return;

        if (nativeQuota.available) {
          highWaterTimestampRef.current = Math.max(
            highWaterTimestampRef.current,
            nativeQuota.highWaterTimestamp
          );
          reconciledState = {
            ...reconciledState,
            monetization: {
              ...reconciledState.monetization,
              monthlyDocsCreated: mergeMaxMap(
                reconciledState.monetization.monthlyDocsCreated,
                nativeQuota.monthlyDocs
              ),
              monthlyBonusDocs: mergeMaxMap(
                reconciledState.monetization.monthlyBonusDocs,
                nativeQuota.monthlyBonus
              ),
              dailyRewardedAds: mergeMaxMap(
                reconciledState.monetization.dailyRewardedAds,
                nativeQuota.dailyAds
              ),
            },
          };
        }

        // On Android, Play Billing is the single source of truth for Pro status
        if (billingStatus.message !== 'WEB_FALLBACK') {
          reconciledState = {
            ...reconciledState,
            monetization: {
              ...reconciledState.monetization,
              isPro: billingStatus.isPro,
              proPlan: billingStatus.isPro ? billingStatus.plan || 'monthly' : 'none',
            },
          };
        }
      }

      setAppState(reconciledState);
      if (secured.tamperingDetected) {
        showToast('Se verificó la integridad de la cuenta en este dispositivo.');
      }
    })();

    return () => {
      active = false;
      delete window.__invopdfApplyNativePro;
    };
  }, []);

  // Persist on state changes (updates localStorage, IndexedDB, and signed anti-tamper vault mirrors)
  useEffect(() => {
    saveState(appState, {
      installId: installIdRef.current,
      highWaterTimestamp: highWaterTimestampRef.current,
    });
  }, [appState]);

  // Sync Tailwind dark class, lang & RTL direction
  useEffect(() => {
    const isDark = appState.theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.lang = appState.language;
    document.documentElement.dir = langInfo.rtl ? 'rtl' : 'ltr';
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#020617' : '#F8FAFC');
    }
  }, [appState.theme, appState.language, langInfo.rtl]);

  const { monthKey, todayKey, safeTimestamp } = getSafeDateKeys(highWaterTimestampRef.current);
  highWaterTimestampRef.current = safeTimestamp;

  const adFreeActive =
    !appState.monetization.isPro &&
    (appState.monetization.adFreeUntilTimestamp || 0) > safeTimestamp;
  const csvUnlocked =
    appState.monetization.isPro ||
    (appState.monetization.csvUnlockUntilTimestamp || 0) > safeTimestamp;

  const showAdsNow =
    !appState.monetization.isPro && appState.devConfig.enableBanner && !adFreeActive;

  // Keep native Android top adaptive banner synced at all times
  useEffect(() => {
    invokeAndroidBanner(showAdsNow, 'top');
  }, [showAdsNow]);

  const monthlyUsed = appState.monetization.monthlyDocsCreated[monthKey] || 0;
  const monthlyBonus = appState.monetization.monthlyBonusDocs[monthKey] || 0;
  const monthlyLimit = FREE_MONTHLY_DOC_LIMIT + monthlyBonus;
  const dailyAdsUsed = appState.monetization.dailyRewardedAds[todayKey] || 0;
  const dailyAdsRemaining = Math.max(0, DAILY_REWARDED_AD_LIMIT - dailyAdsUsed);

  const canCreateNewDoc = (): boolean => {
    if (appState.monetization.isPro) return true;
    return monthlyUsed < monthlyLimit;
  };

  const incrementMonthlyDocUsage = (prev: AppDataState): AppDataState => {
    const current = prev.monetization.monthlyDocsCreated[monthKey] || 0;
    return {
      ...prev,
      monetization: {
        ...prev.monetization,
        monthlyDocsCreated: {
          ...prev.monetization.monthlyDocsCreated,
          [monthKey]: current + 1,
        },
      },
    };
  };

  const incrementDailyRewardedAds = (prev: AppDataState): AppDataState => {
    const current = prev.monetization.dailyRewardedAds[todayKey] || 0;
    return {
      ...prev,
      monetization: {
        ...prev.monetization,
        dailyRewardedAds: {
          ...prev.monetization.dailyRewardedAds,
          [todayKey]: current + 1,
        },
      },
    };
  };

  const handleOpenCreateNew = (type: DocumentType = 'quote') => {
    if (!canCreateNewDoc()) {
      showToast('Límite mensual gratis alcanzado. Desbloquea +1 doc con un anuncio o pasa a Pro.');
      setShowProModal(true);
      return;
    }

    const issueDate = getTodayISO();
    const newDoc: DocumentRecord = {
      id: generateId('doc'),
      type,
      number: getNextDocumentNumber(appState.documents, type),
      status: 'draft',
      issueDate,
      dueDate: addDaysISO(issueDate, type === 'quote' ? 15 : 30),
      clientName: '',
      clientTaxId: '',
      clientPhone: '',
      clientEmail: '',
      clientAddress: '',
      items: [
        {
          id: generateId('item'),
          description: '',
          quantity: 1,
          unitPrice: 0,
        },
      ],
      discountPercent: 0,
      taxName: appState.profile.taxName || 'IVA',
      taxRate: appState.profile.defaultTaxRate ?? 21,
      irpfRate: appState.profile.defaultIrpfRate ?? 0,
      notes: appState.profile.defaultNotes || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setPreviewDocId(null);
    setEditingDoc({ doc: newDoc, isNew: true });
  };

  const handleSaveDocument = (
    savedDoc: DocumentRecord,
    openPdfAfter: boolean,
    saveNewClient?: Client
  ) => {
    const isNew = !appState.documents.some((d) => d.id === savedDoc.id);
    if (isNew && !canCreateNewDoc()) {
      showToast('Límite mensual gratis alcanzado. Desbloquea +1 doc con un anuncio o pasa a Pro.');
      setShowProModal(true);
      return;
    }

    setAppState((prev) => {
      let nextClients = prev.clients;
      if (saveNewClient) {
        nextClients = [saveNewClient, ...prev.clients];
      }

      const nextDocs = isNew
        ? [savedDoc, ...prev.documents]
        : prev.documents.map((d) => (d.id === savedDoc.id ? savedDoc : d));

      const updated: AppDataState = {
        ...prev,
        clients: nextClients,
        documents: nextDocs,
      };

      return isNew ? incrementMonthlyDocUsage(updated) : updated;
    });

    if (isNew) {
      notifyNativeDocCreated(monthKey);
    }

    setEditingDoc(null);
    if (openPdfAfter) {
      setPreviewDocId(savedDoc.id);
      if (isNew && !appState.monetization.isPro && !adFreeActive && appState.devConfig.enableInterstitial) {
        savedDocsThisSessionRef.current += 1;
        const nowMs = Date.now();
        const COOLDOWN_MS = 3 * 60 * 1000; // min 3 minutes between interstitials
        const passedSessionGrace = savedDocsThisSessionRef.current >= 2;
        const everySecondSave = savedDocsThisSessionRef.current % 2 === 0;
        const outsideInterstitialCooldown = nowMs - lastInterstitialAtRef.current >= COOLDOWN_MS;
        const outsideRewardedGrace = nowMs - lastRewardedAtRef.current >= COOLDOWN_MS;

        if (passedSessionGrace && everySecondSave && outsideInterstitialCooldown && outsideRewardedGrace) {
          lastInterstitialAtRef.current = nowMs;
          invokeAndroidInterstitial();
        }
      }
    } else {
      showToast(isNew ? 'Documento guardado.' : 'Cambios guardados.');
    }
  };

  const handleDuplicateDoc = (source: DocumentRecord) => {
    if (!canCreateNewDoc()) {
      showToast('Límite mensual alcanzado. Mira un anuncio corto o pasa a Pro.');
      setShowProModal(true);
      return;
    }

    const now = new Date().toISOString();
    const issueDate = getTodayISO();
    const duplicated: DocumentRecord = {
      ...source,
      id: generateId('doc'),
      number: getNextDocumentNumber(appState.documents, source.type),
      status: 'draft',
      issueDate,
      dueDate: addDaysISO(issueDate, source.type === 'quote' ? 15 : 30),
      items: source.items.map((item) => ({ ...item, id: generateId('item') })),
      hideWatermarkOnce: false,
      convertedFromId: undefined,
      convertedFromNumber: undefined,
      convertedToId: undefined,
      convertedToNumber: undefined,
      createdAt: now,
      updatedAt: now,
    };

    setAppState((prev) => {
      const next = {
        ...prev,
        documents: [duplicated, ...prev.documents],
      };
      return incrementMonthlyDocUsage(next);
    });
    notifyNativeDocCreated(monthKey);
    showToast(`Duplicado como ${duplicated.number}.`);
  };

  const handleConvertToInvoice = (quote: DocumentRecord) => {
    if (quote.type !== 'quote') return;
    if (!canCreateNewDoc()) {
      showToast('Límite mensual alcanzado. Mira un anuncio corto o pasa a Pro.');
      setShowProModal(true);
      return;
    }

    const now = new Date().toISOString();
    const issueDate = getTodayISO();
    const invoiceNumber = getNextDocumentNumber(appState.documents, 'invoice');
    const invoiceId = generateId('doc');

    const newInvoice: DocumentRecord = {
      ...quote,
      id: invoiceId,
      type: 'invoice',
      number: invoiceNumber,
      status: 'sent',
      issueDate,
      dueDate: addDaysISO(issueDate, 30),
      items: quote.items.map((item) => ({ ...item, id: generateId('item') })),
      hideWatermarkOnce: false,
      convertedFromId: quote.id,
      convertedFromNumber: quote.number,
      convertedToId: undefined,
      convertedToNumber: undefined,
      createdAt: now,
      updatedAt: now,
    };

    setAppState((prev) => {
      const updatedDocs = prev.documents.map((d) =>
        d.id === quote.id
          ? {
              ...d,
              status: 'accepted' as DocumentStatus,
              convertedToId: invoiceId,
              convertedToNumber: invoiceNumber,
              updatedAt: now,
            }
          : d
      );

      const next: AppDataState = {
        ...prev,
        documents: [newInvoice, ...updatedDocs],
      };
      return incrementMonthlyDocUsage(next);
    });

    notifyNativeDocCreated(monthKey);
    setPreviewDocId(invoiceId);
    showToast(`Presupuesto convertido en Factura ${invoiceNumber}.`);
  };

  const handleDeleteDoc = (id: string) => {
    setAppState((prev) => ({
      ...prev,
      documents: prev.documents.filter((d) => d.id !== id),
    }));
    if (previewDocId === id) setPreviewDocId(null);
    showToast('Documento eliminado.');
  };

  const handleStatusChange = (id: string, status: DocumentStatus) => {
    setAppState((prev) => ({
      ...prev,
      documents: prev.documents.map((d) =>
        d.id === id ? { ...d, status, updatedAt: new Date().toISOString() } : d
      ),
    }));
  };

  const handleWatchRewardedForDoc = () => {
    if (!appState.devConfig.enableRewarded) {
      showToast('Los anuncios no están disponibles en este momento.');
      return;
    }
    if (dailyAdsRemaining <= 0) {
      showToast('Has alcanzado el máximo de 5 anuncios bonificados hoy.');
      return;
    }
    setRewardedRequest({
      type: 'extra_doc',
      onRewarded: () => {
        setAppState((prev) => {
          const bonus = prev.monetization.monthlyBonusDocs[monthKey] || 0;
          const withBonus: AppDataState = {
            ...prev,
            monetization: {
              ...prev.monetization,
              monthlyBonusDocs: {
                ...prev.monetization.monthlyBonusDocs,
                [monthKey]: bonus + 1,
              },
            },
          };
          return incrementDailyRewardedAds(withBonus);
        });
        notifyNativeRewardedAd(todayKey, 'extra_doc');
        lastRewardedAtRef.current = Date.now();
        showToast('+1 documento desbloqueado para este mes.');
      },
    });
  };

  const handleWatchRewardedWatermark = (onUnlocked: () => void) => {
    if (!appState.devConfig.enableRewarded) {
      showToast('Los anuncios no están disponibles en este momento.');
      return;
    }
    if (dailyAdsRemaining <= 0) {
      showToast('Has alcanzado el máximo de 5 anuncios bonificados hoy.');
      return;
    }
    setRewardedRequest({
      type: 'remove_watermark',
      onRewarded: () => {
        setAppState((prev) => incrementDailyRewardedAds(prev));
        notifyNativeRewardedAd(todayKey, 'remove_watermark');
        lastRewardedAtRef.current = Date.now();
        onUnlocked();
        showToast('Marca de agua quitada para este PDF.');
      },
    });
  };

  const handleWatchRewardedCsvExport = () => {
    if (!appState.devConfig.enableRewarded) {
      showToast('Los anuncios no están disponibles en este momento.');
      return;
    }
    if (dailyAdsRemaining <= 0) {
      showToast('Has alcanzado el máximo de 5 anuncios bonificados hoy.');
      return;
    }
    setRewardedRequest({
      type: 'unlock_csv',
      onRewarded: () => {
        const until = safeTimestamp + 24 * 60 * 60 * 1000;
        setAppState((prev) => {
          const bumped = incrementDailyRewardedAds(prev);
          return {
            ...bumped,
            monetization: {
              ...bumped.monetization,
              csvUnlockUntilTimestamp: until,
            },
          };
        });
        notifyNativeRewardedAd(todayKey, 'unlock_csv');
        lastRewardedAtRef.current = Date.now();
        showToast('Exportación CSV / Excel desbloqueada durante 24 horas.');
      },
    });
  };

  const handleWatchRewardedAdFree24h = () => {
    if (!appState.devConfig.enableRewarded) {
      showToast('Los anuncios no están disponibles en este momento.');
      return;
    }
    if (dailyAdsRemaining <= 0) {
      showToast('Has alcanzado el máximo de 5 anuncios bonificados hoy.');
      return;
    }
    setRewardedRequest({
      type: 'ad_free_24h',
      onRewarded: () => {
        const until = safeTimestamp + 24 * 60 * 60 * 1000;
        setAppState((prev) => {
          const bumped = incrementDailyRewardedAds(prev);
          return {
            ...bumped,
            monetization: {
              ...bumped.monetization,
              adFreeUntilTimestamp: until,
            },
          };
        });
        notifyNativeRewardedAd(todayKey, 'ad_free_24h');
        lastRewardedAtRef.current = Date.now();
        showToast('¡Listo! 24 horas sin banner superior ni anuncios.');
      },
    });
  };

  const handleRemoveWatermarkInPreview = (docId: string) => {
    handleWatchRewardedWatermark(() => {
      setAppState((prev) => ({
        ...prev,
        documents: prev.documents.map((d) =>
          d.id === docId ? { ...d, hideWatermarkOnce: true } : d
        ),
      }));
    });
  };

  const handleSaveProfile = (profile: BusinessProfile) => {
    setAppState((prev) => ({ ...prev, profile }));
  };

  const handleToggleTheme = (theme: ThemeMode) => {
    setAppState((prev) => ({ ...prev, theme }));
  };

  const handleChangeLanguage = (language: LanguageCode) => {
    setAppState((prev) => ({ ...prev, language }));
  };

  const handleUpdateDevConfig = (devConfig: DevAdMobConfig) => {
    setAppState((prev) => ({ ...prev, devConfig }));
  };

  const handleSaveClient = (client: Client) => {
    setAppState((prev) => {
      const exists = prev.clients.some((c) => c.id === client.id);
      return {
        ...prev,
        clients: exists
          ? prev.clients.map((c) => (c.id === client.id ? client : c))
          : [client, ...prev.clients],
      };
    });
    showToast('Cliente guardado.');
  };

  const handleDeleteClient = (id: string) => {
    setAppState((prev) => ({
      ...prev,
      clients: prev.clients.filter((c) => c.id !== id),
    }));
  };

  const handleSaveService = (service: ServiceItem) => {
    setAppState((prev) => {
      const exists = prev.services.some((s) => s.id === service.id);
      return {
        ...prev,
        services: exists
          ? prev.services.map((s) => (s.id === service.id ? service : s))
          : [service, ...prev.services],
      };
    });
    showToast('Concepto frecuente guardado.');
  };

  const handleDeleteService = (id: string) => {
    setAppState((prev) => ({
      ...prev,
      services: prev.services.filter((s) => s.id !== id),
    }));
  };

  const handleExportBackup = () => {
    const json = buildBackupJson(appState);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const fileName = `InvoPDF_Copia_${getTodayISO()}.json`;
    triggerBlobDownload(blob, fileName);
    showToast(`Copia ${fileName} exportada.`);
  };

  const handleImportBackup = async (file: File) => {
    const text = await file.text();
    const restored = parseBackupJson(text, appState);
    setAppState(restored);
    showToast('Datos restaurados desde la copia JSON.');
  };

  const handleActivatePro = (plan: 'monthly' | 'annual') => {
    setAppState((prev) => ({
      ...prev,
      monetization: {
        ...prev.monetization,
        isPro: true,
        proPlan: plan,
      },
    }));
    showToast('Plan InvoPDF Pro activado.');
  };

  const handleDevResetPro = () => {
    if (!isDevOnly) return;
    setAppState((prev) => ({
      ...prev,
      monetization: {
        ...prev.monetization,
        isPro: false,
        proPlan: 'none',
      },
    }));
    showToast('Plan Pro quitado (modo desarrollador). Ya puedes volver a probar la compra.');
  };

  const handleDevResetQuotas = () => {
    if (!isDevOnly) return;
    setAppState((prev) => ({
      ...prev,
      monetization: {
        ...prev.monetization,
        monthlyDocsCreated: {},
        monthlyBonusDocs: {},
        dailyRewardedAds: {},
        adFreeUntilTimestamp: 0,
        csvUnlockUntilTimestamp: 0,
      },
    }));
    savedDocsThisSessionRef.current = 0;
    lastInterstitialAtRef.current = 0;
    lastRewardedAtRef.current = 0;
    showToast('Contadores y desbloqueos temporales de prueba puestos a 0.');
  };

  const handleRestorePurchases = async () => {
    if (isAndroidWebView()) {
      const res = await requestAndroidRestorePurchases();
      if (res.isPro) {
        handleActivatePro(res.plan || 'monthly');
      } else {
        showToast(res.message || 'No se encontraron compras activas.');
      }
      return;
    }
    setShowProModal(true);
  };

  if (isPrivacyRoute) {
    return (
      <PrivacyPolicyView
        language={appState.language}
        onBackToApp={() => {
          setIsPrivacyRoute(false);
          if (typeof window !== 'undefined' && window.location.search.includes('privacy=true')) {
            const url = new URL(window.location.href);
            url.searchParams.delete('privacy');
            window.history.replaceState({}, '', url.toString());
          }
        }}
      />
    );
  }

  const previewDoc = previewDocId
    ? appState.documents.find((d) => d.id === previewDocId) || null
    : null;

  const isInSubView = Boolean(editingDoc || previewDoc);

  const navItems: { id: MainTab; label: string; icon: typeof FileText }[] = [
    { id: 'documents', label: t.navDocuments, icon: FileText },
    { id: 'directory', label: t.navDirectory, icon: BookUser },
    { id: 'accounting', label: t.navAccounting, icon: BarChart3 },
    { id: 'settings', label: t.navSettings, icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Sticky Top Stack: Compact Adaptive Banner (top-safe) + App Header */}
      <div className="sticky top-0 z-30 pt-safe bg-white/95 dark:bg-slate-900/95 backdrop-blur-md">
        <AdBannerSlot
          isPro={!showAdsNow}
          dailyAdsRemaining={dailyAdsRemaining}
          onOpenPro={() => setShowProModal(true)}
          onWatchAdFree24h={handleWatchRewardedAdFree24h}
        />
        <header className="h-12 md:h-16 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto h-full px-4 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setEditingDoc(null);
              setPreviewDocId(null);
              setActiveTab('documents');
            }}
            className="inline-flex items-center gap-2 text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0"
          >
            <img
              src="./src/assets/images/icon_meaning_quote_seal_1798556197361.jpg"
              alt=""
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
            <span>InvoPDF</span>
          </button>

          {/* Zone 2: Desktop Navigation Links */}
          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setEditingDoc(null);
                  setPreviewDocId(null);
                  setActiveTab(item.id);
                }}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  !isInSubView && activeTab === item.id
                    ? 'border-emerald-800 text-slate-900 dark:text-slate-50 font-semibold'
                    : 'border-transparent hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 Primary Action (Desktop) / Theme Toggle (Mobile) */}
          <div className="flex items-center gap-2 shrink-0">
            {isDevOnly && (
              <button
                type="button"
                onClick={() => setShowDevMenu(true)}
                aria-label="Abrir Menú Dev"
                className="min-h-[38px] px-2.5 py-1 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Dev</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleToggleTheme(appState.theme === 'light' ? 'dark' : 'light')}
              aria-label={appState.theme === 'light' ? 'Activar tema oscuro' : 'Activar tema claro'}
              className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {appState.theme === 'light' ? (
                <Moon className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Sun className="w-5 h-5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleOpenCreateNew('quote')}
              className="hidden md:inline-flex min-h-[40px] px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{t.newDocument}</span>
            </button>
          </div>
        </div>
      </header>
      </div>

      {/* Toast Notification (positioned at bottom so it never overlaps the top ad banner) */}
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 w-full max-w-md pointer-events-none">
          <div
            role="status"
            className="rounded-2xl bg-slate-900 dark:bg-slate-800 text-white text-xs sm:text-sm font-medium px-4 py-3 shadow-lg text-center border border-slate-700"
          >
            {toast}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main
        className={`flex-1 w-full max-w-6xl mx-auto px-4 pt-5 ${
          isInSubView ? 'pb-6' : 'pb-24 md:pb-10'
        }`}
      >
        {editingDoc ? (
          <DocumentEditor
            initialDoc={editingDoc.doc}
            isNew={editingDoc.isNew}
            allDocuments={appState.documents}
            clients={appState.clients}
            services={appState.services}
            profile={appState.profile}
            isPro={appState.monetization.isPro}
            dailyAdsRemaining={dailyAdsRemaining}
            onSave={handleSaveDocument}
            onCancel={() => setEditingDoc(null)}
            onWatchRewardedWatermark={handleWatchRewardedWatermark}
          />
        ) : previewDoc ? (
          <DocumentPreviewModal
            doc={previewDoc}
            profile={appState.profile}
            isPro={appState.monetization.isPro}
            dailyAdsRemaining={dailyAdsRemaining}
            onClose={() => setPreviewDocId(null)}
            onEdit={(doc) => {
              setPreviewDocId(null);
              setEditingDoc({ doc, isNew: false });
            }}
            onStatusChange={handleStatusChange}
            onConvertToInvoice={handleConvertToInvoice}
            onRemoveWatermarkOnce={handleRemoveWatermarkInPreview}
          />
        ) : (
          <>
            {activeTab === 'documents' && (
              <DocumentsView
                documents={appState.documents}
                profile={appState.profile}
                t={t}
                isPro={appState.monetization.isPro}
                monthlyUsed={monthlyUsed}
                monthlyLimit={monthlyLimit}
                dailyAdsRemaining={dailyAdsRemaining}
                onCreateNew={handleOpenCreateNew}
                onOpenPreview={(doc) => setPreviewDocId(doc.id)}
                onEditDoc={(doc) => setEditingDoc({ doc, isNew: false })}
                onDuplicateDoc={handleDuplicateDoc}
                onConvertToInvoice={handleConvertToInvoice}
                onDeleteDoc={handleDeleteDoc}
                onWatchRewardedForDoc={handleWatchRewardedForDoc}
                onGoToSettings={() => setActiveTab('settings')}
                onOpenPro={() => setShowProModal(true)}
              />
            )}

            {activeTab === 'directory' && (
              <DirectoryView
                clients={appState.clients}
                services={appState.services}
                profile={appState.profile}
                onSaveClient={handleSaveClient}
                onDeleteClient={handleDeleteClient}
                onSaveService={handleSaveService}
                onDeleteService={handleDeleteService}
              />
            )}

            {activeTab === 'accounting' && (
              <AccountingView
                documents={appState.documents}
                profile={appState.profile}
                isPro={appState.monetization.isPro}
                csvUnlocked={csvUnlocked}
                dailyAdsRemaining={dailyAdsRemaining}
                onWatchRewardedForCsv={handleWatchRewardedCsvExport}
                onOpenPro={() => setShowProModal(true)}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsView
                profile={appState.profile}
                theme={appState.theme}
                language={appState.language}
                t={t}
                devConfig={appState.devConfig}
                monetization={appState.monetization}
                monthlyUsed={monthlyUsed}
                monthlyBonus={monthlyBonus}
                dailyAdsUsed={dailyAdsUsed}
                onSaveProfile={handleSaveProfile}
                onToggleTheme={handleToggleTheme}
                onChangeLanguage={handleChangeLanguage}
                onExportBackup={handleExportBackup}
                onImportBackup={handleImportBackup}
                onOpenPro={() => setShowProModal(true)}
                onRestorePurchases={() => void handleRestorePurchases()}
                onOpenPrivacy={() => {
                  setIsPrivacyRoute(true);
                  if (typeof window !== 'undefined') {
                    const url = new URL(window.location.href);
                    url.searchParams.set('privacy', 'true');
                    window.history.replaceState({}, '', url.toString());
                  }
                }}
              />
            )}
          </>
        )}

        <footer className="pt-6 pb-2 text-center text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
          InvoPDF · Versión {APP_VERSION}
        </footer>
      </main>

      {/* Mobile Fixed Bottom Tab Bar (Thumb Zone) */}
      {!isInSubView && (
        <nav
          aria-label="Menú inferior"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
        >
          <div className="grid grid-cols-4 h-[60px] items-center">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`min-h-[48px] flex flex-col items-center justify-center transition-colors ${
                    isActive
                      ? 'text-emerald-800 dark:text-emerald-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                  <span className="text-[11px] font-medium tracking-tight mt-1 whitespace-nowrap">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Modals */}
      <ProModal
        isOpen={showProModal}
        language={appState.language}
        onClose={() => setShowProModal(false)}
        onActivatePro={handleActivatePro}
      />

      <RewardedAdModal
        request={rewardedRequest}
        onClose={() => setRewardedRequest(null)}
      />

      {isDevOnly && (
        <DevConsoleModal
          isOpen={showDevMenu}
          devConfig={appState.devConfig}
          isPro={appState.monetization.isPro}
          proPlan={appState.monetization.proPlan}
          onUpdateDevConfig={handleUpdateDevConfig}
          onResetProForDev={handleDevResetPro}
          onResetQuotasForDev={handleDevResetQuotas}
          onOpenProFromDev={() => {
            setShowDevMenu(false);
            setShowProModal(true);
          }}
          onClose={() => setShowDevMenu(false)}
        />
      )}
    </div>
  );
}
