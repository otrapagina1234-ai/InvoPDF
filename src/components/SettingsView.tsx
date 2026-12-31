import { useEffect, useRef, useState } from 'react';
import {
  Building2,
  Check,
  ChevronDown,
  CreditCard,
  Download,
  ExternalLink,
  Globe,
  HardDriveDownload,
  ImagePlus,
  Info,
  Languages,
  Moon,
  RefreshCw,
  Shield,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  Youtube,
} from 'lucide-react';
import type {
  BusinessProfile,
  DevAdMobConfig,
  MonetizationState,
  ThemeMode,
} from '../types';
import {
  CURRENCY_OPTIONS,
  DAILY_REWARDED_AD_LIMIT,
  FREE_MONTHLY_DOC_LIMIT,
  IRPF_RATE_OPTIONS,
  TAX_NAME_OPTIONS,
  TAX_RATE_OPTIONS,
} from '../types';
import {
  SUPPORTED_LANGUAGES,
  type LanguageCode,
  type TranslationStrings,
} from '../i18n/translations';
import { compressImageFileToDataUrl } from '../utils/storage';
import { clearSafeCacheAndRestart } from '../utils/security';
import { isAndroidWebView, requestAndroidConsentForm } from '../utils/androidBridge';

interface SettingsViewProps {
  profile: BusinessProfile;
  theme: ThemeMode;
  language: LanguageCode;
  t: TranslationStrings;
  devConfig: DevAdMobConfig;
  monetization: MonetizationState;
  monthlyUsed: number;
  monthlyBonus: number;
  dailyAdsUsed: number;
  onSaveProfile: (profile: BusinessProfile) => void;
  onToggleTheme: (theme: ThemeMode) => void;
  onChangeLanguage: (lang: LanguageCode) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => Promise<void>;
  onOpenPro: () => void;
  onRestorePurchases: () => void;
  onOpenPrivacy: () => void;
}

type SettingsSectionId = 'profile' | 'plan' | 'backup' | 'preferences' | 'legal';

export function SettingsView({
  profile,
  theme,
  language,
  t,
  devConfig,
  monetization,
  monthlyUsed,
  monthlyBonus,
  dailyAdsUsed,
  onSaveProfile,
  onToggleTheme,
  onChangeLanguage,
  onExportBackup,
  onImportBackup,
  onOpenPro,
  onRestorePurchases,
  onOpenPrivacy,
}: SettingsViewProps) {
  const [form, setForm] = useState<BusinessProfile>(profile);
  const [openSection, setOpenSection] = useState<SettingsSectionId | null>(() =>
    profile.businessName.trim() ? null : 'profile'
  );
  const [savedNotice, setSavedNotice] = useState(false);
  const [backupNotice, setBackupNotice] = useState('');
  const [backupError, setBackupError] = useState('');
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [restarting, setRestarting] = useState(false);
  const [legalNotice, setLegalNotice] = useState('');
  const logoInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  const toggleSection = (id: SettingsSectionId) => {
    setOpenSection((prev) => (prev === id ? null : id));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile(form);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2400);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 420);
      const updated = { ...form, logoDataUrl: dataUrl };
      setForm(updated);
      onSaveProfile(updated);
    } catch {
      setBackupError('No se pudo cargar esa imagen. Prueba con un PNG o JPG.');
    } finally {
      e.target.value = '';
    }
  };

  const handleBackupFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBackupError('');
    setBackupNotice('');
    try {
      await onImportBackup(file);
      setBackupNotice('Copia de seguridad restaurada correctamente.');
    } catch (err) {
      setBackupError((err as Error)?.message || 'Error al importar el archivo JSON.');
    } finally {
      e.target.value = '';
    }
  };

  const handleGdprSettings = async () => {
    await requestAndroidConsentForm();
    setLegalNotice('Preferencias de consentimiento actualizadas.');
    setTimeout(() => setLegalNotice(''), 2600);
  };

  const activeLanguageLabel =
    SUPPORTED_LANGUAGES.find((l) => l.code === language)?.nativeName || 'Español';
  const totalMonthLimit = FREE_MONTHLY_DOC_LIMIT + monthlyBonus;

  const profileSummary = profile.businessName.trim()
    ? `${profile.businessName.trim()} · ${profile.taxName} ${profile.defaultTaxRate}% (${profile.currencySymbol})`
    : 'Sin configurar · Toca para añadir tus datos';

  const planSummary = monetization.isPro
    ? t.proActive
    : `Plan Gratis · ${monthlyUsed} / ${totalMonthLimit} docs este mes`;

  const preferencesSummary = `${activeLanguageLabel} · ${
    theme === 'light' ? t.lightTheme : t.darkTheme
  }`;

  return (
    <div className="max-w-3xl mx-auto space-y-4 pb-8">
      {/* Unified Logical Accordion List */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
        {/* 1. PERFIL DE MI NEGOCIO */}
        <section>
          <button
            type="button"
            onClick={() => toggleSection('profile')}
            aria-expanded={openSection === 'profile'}
            className="w-full min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Building2 className="w-5 h-5 text-emerald-800 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                  1. {t.businessProfileTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {profileSummary}
                </p>
              </div>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                openSection === 'profile' ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {openSection === 'profile' && (
            <form
              onSubmit={handleSave}
              className="px-4 pb-5 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-5 bg-slate-50/40 dark:bg-slate-950/30"
            >
              {/* Sub-block A: Logo & Identity */}
              <div className="space-y-3">
                <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-400">
                  Identidad y datos de contacto
                </p>

                <div className="flex items-center gap-3.5 py-2">
                  {form.logoDataUrl ? (
                    <img
                      src={form.logoDataUrl}
                      alt="Logo actual"
                      className="w-14 h-14 rounded-xl object-contain bg-white p-1 border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-slate-200/70 dark:bg-slate-800 flex items-center justify-center text-slate-400 shrink-0">
                      <ImagePlus className="w-5 h-5" aria-hidden="true" />
                    </div>
                  )}

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Logo en tus PDFs (guardado localmente)
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleLogoUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100"
                      >
                        {form.logoDataUrl ? 'Cambiar logo' : 'Subir logo'}
                      </button>
                      {form.logoDataUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            const updated = { ...form, logoDataUrl: '' };
                            setForm(updated);
                            onSaveProfile(updated);
                          }}
                          className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Quitar</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Nombre comercial o Autónomo *
                    </label>
                    <input
                      type="text"
                      value={form.businessName}
                      onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                      placeholder="Ej. Juan Pérez · Fontanería"
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      NIF / CIF / RUC / RFC
                    </label>
                    <input
                      type="text"
                      value={form.taxId}
                      onChange={(e) => setForm({ ...form, taxId: e.target.value })}
                      placeholder="Ej. 12345678A"
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Dirección fiscal
                    </label>
                    <input
                      type="text"
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                      placeholder="Calle, número, código postal, ciudad"
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Teléfono
                    </label>
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="Ej. +34 600 000 000"
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Correo electrónico
                    </label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="contacto@minegocio.com"
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
              </div>

              {/* Sub-block B: Payment Methods */}
              <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
                <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-400">
                  Datos de cobro (aparecen en tus facturas)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      IBAN / Cuenta bancaria
                    </label>
                    <input
                      type="text"
                      value={form.iban}
                      onChange={(e) => setForm({ ...form, iban: e.target.value })}
                      placeholder="ES00 0000 0000 00 0000000000"
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Bizum (opcional)
                    </label>
                    <input
                      type="text"
                      value={form.bizum}
                      onChange={(e) => setForm({ ...form, bizum: e.target.value })}
                      placeholder="Teléfono o código Bizum"
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
              </div>

              {/* Sub-block C: Moneda, Impuestos y Condiciones */}
              <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
                <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-400">
                  Moneda, impuestos y notas por defecto
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Moneda
                    </label>
                    <select
                      value={form.currencySymbol}
                      onChange={(e) => setForm({ ...form, currencySymbol: e.target.value })}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
                    >
                      {CURRENCY_OPTIONS.map((c) => (
                        <option key={c.symbol} value={c.symbol}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Impuesto
                      </label>
                      <select
                        value={form.taxName}
                        onChange={(e) => setForm({ ...form, taxName: e.target.value })}
                        className="w-full min-h-[44px] px-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
                      >
                        {TAX_NAME_OPTIONS.map((tOpt) => (
                          <option key={tOpt} value={tOpt}>
                            {tOpt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        % Defecto
                      </label>
                      <select
                        value={form.defaultTaxRate}
                        onChange={(e) =>
                          setForm({ ...form, defaultTaxRate: parseFloat(e.target.value) || 0 })
                        }
                        className="w-full min-h-[44px] px-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm tabular-nums text-slate-900 dark:text-slate-100"
                      >
                        {TAX_RATE_OPTIONS.map((r) => (
                          <option key={r} value={r}>
                            {r}%
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        IRPF
                      </label>
                      <select
                        value={form.defaultIrpfRate}
                        onChange={(e) =>
                          setForm({ ...form, defaultIrpfRate: parseFloat(e.target.value) || 0 })
                        }
                        className="w-full min-h-[44px] px-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm tabular-nums text-slate-900 dark:text-slate-100"
                      >
                        {IRPF_RATE_OPTIONS.map((r) => (
                          <option key={r} value={r}>
                            {r}%
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Condiciones por defecto en nuevos documentos
                    </label>
                    <textarea
                      rows={2}
                      value={form.defaultNotes}
                      onChange={(e) => setForm({ ...form, defaultNotes: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                {savedNotice ? (
                  <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-400 inline-flex items-center gap-1.5">
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>Perfil guardado en el dispositivo</span>
                  </span>
                ) : (
                  <span />
                )}
                <button
                  type="submit"
                  className="min-h-[46px] px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold transition-colors"
                >
                  {t.saveProfile}
                </button>
              </div>
            </form>
          )}
        </section>

        {/* 2. PLAN PRO Y USO MENSUAL */}
        <section>
          <button
            type="button"
            onClick={() => toggleSection('plan')}
            aria-expanded={openSection === 'plan'}
            className="w-full min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <CreditCard className="w-5 h-5 text-emerald-800 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                  2. Plan y Suscripción Pro
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5 tabular-nums">
                  {planSummary}
                </p>
              </div>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                openSection === 'plan' ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {openSection === 'plan' && (
            <div className="px-4 pb-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3 bg-slate-50/40 dark:bg-slate-950/30">
              {monetization.isPro ? (
                <p className="text-xs font-medium text-emerald-800 dark:text-emerald-400">
                  Tienes InvoPDF Pro activo: documentos ilimitados, cero anuncios, PDFs sin marca y exportación CSV.
                </p>
              ) : (
                <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                  Documentos usados este mes: <strong>{monthlyUsed} / {totalMonthLimit}</strong> · Anuncios bonificados hoy: <strong>{dailyAdsUsed} / {DAILY_REWARDED_AD_LIMIT}</strong>
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2">
                {!monetization.isPro && (
                  <button
                    type="button"
                    onClick={onOpenPro}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                    <span>Pasar a Pro (3,99 €/mes o 29,99 €/año)</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onRestorePurchases}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.restorePurchase}</span>
                </button>
              </div>
            </div>
          )}
        </section>

        {/* 3. IDIOMA Y APARIENCIA */}
        <section>
          <button
            type="button"
            onClick={() => toggleSection('preferences')}
            aria-expanded={openSection === 'preferences'}
            className="w-full min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Languages className="w-5 h-5 text-emerald-800 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                  3. Idioma y Apariencia
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {preferencesSummary}
                </p>
              </div>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                openSection === 'preferences' ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {openSection === 'preferences' && (
            <div className="px-4 pb-4 pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50/40 dark:bg-slate-950/30">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t.languageTitle}
                </label>
                <select
                  value={language}
                  onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
                  aria-label={t.languageTitle}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium text-slate-900 dark:text-slate-100"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.nativeName} ({lang.spanishName})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t.appearanceTitle}
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleTheme('light')}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-2 ${
                      theme === 'light'
                        ? 'border-emerald-800 bg-emerald-50 text-emerald-900'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Sun className="w-4 h-4" aria-hidden="true" />
                    <span>{t.lightTheme}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleTheme('dark')}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-2 ${
                      theme === 'dark'
                        ? 'border-emerald-700 bg-slate-800 text-white'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Moon className="w-4 h-4" aria-hidden="true" />
                    <span>{t.darkTheme}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* 4. COPIA DE SEGURIDAD (JSON) */}
        <section>
          <button
            type="button"
            onClick={() => toggleSection('backup')}
            aria-expanded={openSection === 'backup'}
            className="w-full min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <HardDriveDownload className="w-5 h-5 text-emerald-800 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                  4. {t.backupTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  Guardar o recuperar tus datos al cambiar de móvil
                </p>
              </div>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                openSection === 'backup' ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {openSection === 'backup' && (
            <div className="px-4 pb-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3 bg-slate-50/40 dark:bg-slate-950/30">
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Tus documentos y clientes viven 100% en tu dispositivo. Exporta una copia en JSON para guardarla a salvo o importarla en otro teléfono.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onExportBackup}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>{t.exportJson}</span>
                </button>

                <input
                  ref={jsonInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleBackupFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => jsonInputRef.current?.click()}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  <span>{t.importJson}</span>
                </button>
              </div>
              {backupNotice && (
                <p className="text-xs font-medium text-emerald-800 dark:text-emerald-400">{backupNotice}</p>
              )}
              {backupError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{backupError}</p>
              )}

              {/* Safe Cache Reset & Force Restart */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Mantenimiento rápido (si la app va lenta)
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Vacía la caché temporal y reinicia la pantalla. No borra tus facturas, clientes ni tu perfil.
                </p>
                {confirmRestart ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={restarting}
                      onClick={() => {
                        setRestarting(true);
                        void clearSafeCacheAndRestart();
                      }}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${restarting ? 'animate-spin' : ''}`} aria-hidden="true" />
                      <span>{restarting ? 'Reiniciando…' : 'Confirmar reinicio y vaciar caché'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRestart(false)}
                      className="min-h-[42px] px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmRestart(true)}
                    className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reiniciar app y vaciar caché</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {/* 5. PRIVACIDAD, AVISO LEGAL Y OPCIONES AVANZADAS */}
        <section>
          <button
            type="button"
            onClick={() => toggleSection('legal')}
            aria-expanded={openSection === 'legal'}
            className="w-full min-h-[64px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Shield className="w-5 h-5 text-emerald-800 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                  5. Privacidad y Aviso Legal
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  Política de privacidad, consentimiento RGPD y aviso fiscal
                </p>
              </div>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                openSection === 'legal' ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {openSection === 'legal' && (
            <div className="px-4 pb-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3 bg-slate-50/40 dark:bg-slate-950/30">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onOpenPrivacy}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Shield className="w-4 h-4 text-emerald-800 dark:text-emerald-400" aria-hidden="true" />
                  <span>{t.privacyPolicy}</span>
                </button>

                {isAndroidWebView() && (
                  <button
                    type="button"
                    onClick={() => void handleGdprSettings()}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5"
                  >
                    <span>Consentimiento RGPD (UMP)</span>
                  </button>
                )}
              </div>

              {legalNotice && (
                <p className="text-xs font-medium text-emerald-800 dark:text-emerald-400">{legalNotice}</p>
              )}

              <div className="flex items-start gap-2 pt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                <p>{t.fiscalDisclaimer}</p>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Standalone Card: Official Website & YouTube Channel */}
      <section className="rounded-2xl border border-emerald-200 dark:border-emerald-900/70 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
            {t.moreAppsCardTitle}
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            {t.moreAppsCardDesc}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <a
            href={devConfig.websiteUrl || 'https://otrapagina1234-ai.github.io'}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[46px] px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-between gap-2 transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.visitWebsiteBtn}</span>
            </span>
            <ExternalLink className="w-4 h-4 shrink-0 opacity-80" aria-hidden="true" />
          </a>

          <a
            href={devConfig.youtubeUrl || 'https://www.youtube.com/@AMPAppsoficial'}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 text-xs sm:text-sm font-semibold inline-flex items-center justify-between gap-2 transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <Youtube className="w-4 h-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span>{t.watchYoutubeBtn}</span>
            </span>
            <ExternalLink className="w-4 h-4 shrink-0 text-slate-400" aria-hidden="true" />
          </a>
        </div>
      </section>
    </div>
  );
}
