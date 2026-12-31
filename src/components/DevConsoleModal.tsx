import { useEffect, useState } from 'react';
import {
  Check,
  CreditCard,
  Download,
  Film,
  Globe,
  Image as ImageIcon,
  Megaphone,
  Monitor,
  RotateCcw,
  Smartphone,
  Tablet,
  X,
} from 'lucide-react';
import { APP_VERSION, type DevAdMobConfig } from '../types';
import {
  generateAssetsByCategory,
  generatePromoVideo26Seconds,
  type AssetCategory,
  type GeneratedStoreAsset,
} from '../utils/consoleAssetsGenerator';
import { triggerBlobDownload } from '../utils/pdfGenerator';
import { clearSafeCacheAndRestart } from '../utils/security';

interface DevConsoleModalProps {
  isOpen: boolean;
  devConfig: DevAdMobConfig;
  isPro: boolean;
  proPlan: 'none' | 'monthly' | 'annual';
  onUpdateDevConfig: (next: DevAdMobConfig) => void;
  onResetProForDev: () => void;
  onResetQuotasForDev: () => void;
  onOpenProFromDev: () => void;
  onClose: () => void;
}

type DevTab = 'assets' | 'admob';

export function DevConsoleModal({
  isOpen,
  devConfig,
  isPro,
  proPlan,
  onUpdateDevConfig,
  onResetProForDev,
  onResetQuotasForDev,
  onOpenProFromDev,
  onClose,
}: DevConsoleModalProps) {
  const [activeTab, setActiveTab] = useState<DevTab>('assets');
  const [assetCategory, setAssetCategory] = useState<AssetCategory>('phone');
  const [generatedAssets, setGeneratedAssets] = useState<GeneratedStoreAsset[]>([]);

  // Promo video (26s >= 25s minimum)
  const [videoProgress, setVideoProgress] = useState<{ current: number; total: number } | null>(null);
  const [promoVideo, setPromoVideo] = useState<{
    blob: Blob;
    url: string;
    fileName: string;
    durationSec: number;
  } | null>(null);

  // AdMob + Links form state
  const [formConfig, setFormConfig] = useState<DevAdMobConfig>(devConfig);
  const [savedConfigNotice, setSavedConfigNotice] = useState(false);

  // Safe cache clear & restart confirmation
  const [confirmCacheRestart, setConfirmCacheRestart] = useState(false);
  const [isRestartingCache, setIsRestartingCache] = useState(false);

  useEffect(() => {
    setFormConfig(devConfig);
  }, [devConfig]);

  useEffect(() => {
    if (!isOpen) return;
    setGeneratedAssets(generateAssetsByCategory(assetCategory));
  }, [isOpen, assetCategory]);

  if (!isOpen) return null;

  const handleDownloadAsset = (asset: GeneratedStoreAsset) => {
    const link = document.createElement('a');
    link.href = asset.dataUrl;
    link.download = asset.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadCategoryBatch = () => {
    generatedAssets.forEach((asset, idx) => {
      setTimeout(() => handleDownloadAsset(asset), idx * 200);
    });
  };

  const handleGenerateVideo = async () => {
    if (videoProgress) return;
    setVideoProgress({ current: 0, total: 26 });
    try {
      const result = await generatePromoVideo26Seconds((current, total) => {
        setVideoProgress({ current, total });
      });
      setPromoVideo(result);
    } finally {
      setVideoProgress(null);
    }
  };

  const handleSaveDevConfig = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateDevConfig(formConfig);
    setSavedConfigNotice(true);
    setTimeout(() => setSavedConfigNotice(false), 2200);
  };

  const handleSafeDevRestart = async () => {
    setIsRestartingCache(true);
    await clearSafeCacheAndRestart();
  };

  const officialLogo = {
    title: 'Logo oficial seleccionado · InvoPDF (Presupuesto & Sello =)',
    desc: 'Documento verde esmeralda bosque con esquina menta y sello dorado "=". Ya aplicado en la cabecera, icono web, PDFs y material de Google Play.',
    src: '/src/assets/images/icon_meaning_quote_seal_1798556197361.jpg',
    fileName: 'InvoPDF_Logo_Oficial.jpg',
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dev-console-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-2 sm:p-5"
    >
      <div className="w-full max-w-5xl max-h-[92vh] flex flex-col rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50 dark:bg-slate-950">
          <div>
            <h2
              id="dev-console-title"
              className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-50"
            >
              Menú Dev — Play Console, AdMob y Play Billing
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Solo visible en desarrollo · Versión actual v{APP_VERSION}. No aparece en producción.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar Menú Dev"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Clean 2-Tab Bar (XML/Kotlin, Guide & Languages tabs removed per AndroidIDE workflow) */}
        <div className="px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {([
            { id: 'assets', label: 'Fotos y Vídeo Console', icon: ImageIcon },
            { id: 'admob', label: 'AdMob, Billing y Caché', icon: Megaphone },
          ] as const).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
                  activeTab === tab.id
                    ? 'bg-emerald-800 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* TAB 1: UNIQUE LOGOS + PLAY CONSOLE SCREENSHOTS + 26s VIDEO */}
          {activeTab === 'assets' && (
            <div className="space-y-6">
              {/* Official Selected InvoPDF Logo */}
              <section className="rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/30 p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                <img
                  src={officialLogo.src}
                  alt={officialLogo.title}
                  referrerPolicy="no-referrer"
                  className="w-24 h-24 rounded-2xl object-cover border border-emerald-200 dark:border-emerald-800 shrink-0"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                    {officialLogo.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {officialLogo.desc}
                  </p>
                </div>
                <a
                  href={officialLogo.src}
                  download={officialLogo.fileName}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Descargar logo</span>
                </a>
              </section>

              {/* Category Selector */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {([
                    { id: 'logo', label: 'Logotipo (1)', icon: ImageIcon },
                    { id: 'banner', label: 'Banner (1)', icon: ImageIcon },
                    { id: 'phone', label: 'Móvil (4)', icon: Smartphone },
                    { id: 'tablet7', label: 'Tablet 7" (4)', icon: Tablet },
                    { id: 'tablet10', label: 'Tablet 10" (4)', icon: Tablet },
                    { id: 'pc', label: 'PC / Chromebook (4)', icon: Monitor },
                  ] as const).map((cat) => {
                    const Icon = cat.icon;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setAssetCategory(cat.id)}
                        className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors ${
                          assetCategory === cat.id
                            ? 'border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-300'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{cat.label}</span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleDownloadCategoryBatch}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Descargar lote actual</span>
                </button>
              </div>

              {/* Generated Assets Grid */}
              <div
                className={`grid gap-4 ${
                  assetCategory === 'logo'
                    ? 'grid-cols-1 sm:grid-cols-2 max-w-xl'
                    : assetCategory === 'banner' || assetCategory === 'pc'
                      ? 'grid-cols-1 md:grid-cols-2'
                      : 'grid-cols-2 lg:grid-cols-4'
                }`}
              >
                {generatedAssets.map((asset) => (
                  <div
                    key={asset.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 flex flex-col gap-3"
                  >
                    <div className="rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      <img
                        src={asset.dataUrl}
                        alt={asset.title}
                        className="w-full h-auto object-contain block"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-auto">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                          {asset.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {asset.dimensionsLabel}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDownloadAsset(asset)}
                        aria-label={`Descargar ${asset.title}`}
                        className="min-h-[38px] min-w-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-emerald-800 dark:text-emerald-400 flex items-center justify-center hover:bg-emerald-50 dark:hover:bg-slate-700"
                      >
                        <Download className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* 26s Promo Video Generator */}
              <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                      <Film className="w-4 h-4 text-emerald-800 dark:text-emerald-400" aria-hidden="true" />
                      <span>Vídeo promocional para Play Console (26 segundos)</span>
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Generado directamente en el dispositivo (mínimo 25s cumplido). Formato WebM 1280×720.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={videoProgress !== null}
                    onClick={() => void handleGenerateVideo()}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <Film className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {videoProgress
                        ? `Grabando ${videoProgress.current}s / ${videoProgress.total}s…`
                        : 'Generar vídeo (26 seg)'}
                    </span>
                  </button>
                </div>

                {promoVideo && (
                  <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <video
                      src={promoVideo.url}
                      controls
                      className="w-full max-w-xl rounded-xl border border-slate-200 dark:border-slate-800 bg-black"
                    />
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => triggerBlobDownload(promoVideo.blob, promoVideo.fileName)}
                        className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <Download className="w-4 h-4" aria-hidden="true" />
                        <span>Descargar {promoVideo.fileName}</span>
                      </button>
                      <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        Duración: {promoVideo.durationSec}s
                      </span>
                    </div>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* TAB 2: PLAY BILLING TESTS, ADMOB IDS, TEST vs LIVE TOGGLE & LINKS */}
          {activeTab === 'admob' && (
            <div className="space-y-5">
              {/* Developer-only Google Play Billing Reset & Test Controls */}
              <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-emerald-800 dark:text-emerald-400" aria-hidden="true" />
                    <span>Pruebas de Google Play Billing (Solo tú)</span>
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    Estado actual:{' '}
                    <strong className="text-slate-900 dark:text-white">
                      {isPro
                        ? `Plan Pro activo (${proPlan === 'annual' ? 'Anual' : 'Mensual'})`
                        : 'Plan Gratis (4 docs/mes)'}
                    </strong>
                    . IDs: <span className="font-mono">invopdf_pro_mensual</span> (3,99 €) /{' '}
                    <span className="font-mono">invopdf_pro_anual</span> (29,99 €).
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {isPro && (
                    <button
                      type="button"
                      onClick={onResetProForDev}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      <span>Quitar Pro (volver a Gratis)</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onOpenProFromDev}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
                  >
                    <CreditCard className="w-4 h-4" aria-hidden="true" />
                    <span>{isPro ? 'Abrir pantalla de compra Pro' : 'Probar compra Play Billing'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onResetQuotasForDev}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center gap-2 transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    <span>Reiniciar contadores (0/4)</span>
                  </button>
                </div>
              </div>

              {/* Safe Cache Clear & App Restart (never deletes client records, invoices, Pro or quotas) */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                    <RotateCcw className="w-4 h-4 text-emerald-800 dark:text-emerald-400" aria-hidden="true" />
                    <span>Reiniciar app y vaciar caché temporal</span>
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    Limpia únicamente archivos temporales de memoria por si la app se nota lenta en WebView y la vuelve a cargar. No borra clientes, facturas, perfil, logo, plan Pro ni contadores.
                  </p>
                </div>

                {!confirmCacheRestart ? (
                  <button
                    type="button"
                    onClick={() => setConfirmCacheRestart(true)}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-2 transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    <span>Vaciar caché y reiniciar app</span>
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isRestartingCache}
                      onClick={handleSafeDevRestart}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {isRestartingCache ? 'Vaciando caché y reiniciando…' : 'Confirmar reinicio seguro'}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={isRestartingCache}
                      onClick={() => setConfirmCacheRestart(false)}
                      className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 text-xs font-semibold"
                    >
                      Cancelar
                    </button>
                  </div>
                )}
              </div>

              <form onSubmit={handleSaveDevConfig} className="space-y-5">
                {/* Test vs Real Switch */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                        Modo de anuncios AdMob
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Cambia entre IDs oficiales de prueba de Google y tus IDs reales de producción.
                      </p>
                    </div>

                    <div className="inline-flex p-1 rounded-xl bg-slate-200 dark:bg-slate-800 self-start">
                      <button
                        type="button"
                        onClick={() => setFormConfig({ ...formConfig, adMode: 'test' })}
                        className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          formConfig.adMode === 'test'
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        Anuncios de Prueba
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormConfig({ ...formConfig, adMode: 'live' })}
                        className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          formConfig.adMode === 'live'
                            ? 'bg-emerald-800 text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        Anuncios Reales
                      </button>
                    </div>
                  </div>

                  {/* Format Toggles */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
                    {[
                      { key: 'enableBanner' as const, label: 'Banner adaptable arriba' },
                      { key: 'enableInterstitial' as const, label: 'Intersticial al guardar' },
                      { key: 'enableRewarded' as const, label: 'Bonificados (voluntarios)' },
                    ].map((item) => (
                      <label
                        key={item.key}
                        className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-2 cursor-pointer text-xs font-semibold"
                      >
                        <span>{item.label}</span>
                        <input
                          type="checkbox"
                          checked={formConfig[item.key]}
                          onChange={(e) =>
                            setFormConfig({ ...formConfig, [item.key]: e.target.checked })
                          }
                          className="w-4 h-4 rounded accent-emerald-800"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                {/* AdMob Unit IDs */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                    IDs reales de AdMob (Producción)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        App ID de AdMob
                      </label>
                      <input
                        type="text"
                        value={formConfig.appId}
                        onChange={(e) => setFormConfig({ ...formConfig, appId: e.target.value })}
                        placeholder={formConfig.testAppId}
                        className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Banner Ad Unit ID
                      </label>
                      <input
                        type="text"
                        value={formConfig.bannerId}
                        onChange={(e) => setFormConfig({ ...formConfig, bannerId: e.target.value })}
                        placeholder={formConfig.testBannerId}
                        className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Intersticial Ad Unit ID
                      </label>
                      <input
                        type="text"
                        value={formConfig.interstitialId}
                        onChange={(e) =>
                          setFormConfig({ ...formConfig, interstitialId: e.target.value })
                        }
                        placeholder={formConfig.testInterstitialId}
                        className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Bonificado (Rewarded) Ad Unit ID
                      </label>
                      <input
                        type="text"
                        value={formConfig.rewardedId}
                        onChange={(e) => setFormConfig({ ...formConfig, rewardedId: e.target.value })}
                        placeholder={formConfig.testRewardedId}
                        className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* Official Website & YouTube URLs */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-emerald-800 dark:text-emerald-400" aria-hidden="true" />
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                      Enlaces de la tarjeta &quot;Más apps y YouTube&quot; en Ajustes
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        URL Página Web oficial (Más apps)
                      </label>
                      <input
                        type="url"
                        value={formConfig.websiteUrl}
                        onChange={(e) => setFormConfig({ ...formConfig, websiteUrl: e.target.value })}
                        placeholder="https://tudominio.com"
                        className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        URL Canal de YouTube (Vídeos)
                      </label>
                      <input
                        type="url"
                        value={formConfig.youtubeUrl}
                        onChange={(e) => setFormConfig({ ...formConfig, youtubeUrl: e.target.value })}
                        placeholder="https://www.youtube.com/@tucanal"
                        className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  {savedConfigNotice ? (
                    <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-400 inline-flex items-center gap-1.5">
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>Configuración AdMob y enlaces guardados</span>
                    </span>
                  ) : (
                    <span className="text-xs text-slate-500">
                      IDs activos ahora:{' '}
                      <strong className="text-slate-800 dark:text-slate-200">
                        {formConfig.adMode === 'test' ? 'PRUEBA GOOGLE' : 'PRODUCCIÓN REAL'}
                      </strong>
                    </span>
                  )}
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold"
                  >
                    Guardar configuración
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
