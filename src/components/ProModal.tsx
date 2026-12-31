import { useState } from 'react';
import { Check, RefreshCw, Sparkles, X } from 'lucide-react';
import type { LanguageCode } from '../i18n/translations';
import {
  isAndroidWebView,
  requestAndroidPurchase,
  requestAndroidRestorePurchases,
} from '../utils/androidBridge';

interface ProModalProps {
  isOpen: boolean;
  language?: LanguageCode;
  onClose: () => void;
  onActivatePro: (plan: 'monthly' | 'annual') => void;
}

export function ProModal({ isOpen, language = 'en', onClose, onActivatePro }: ProModalProps) {
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'annual'>('annual');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  if (!isOpen) return null;

  const isEs = language === 'es';

  const copy = isEs
    ? {
        subtitle: 'Pensado para autónomos que emiten documentos cada semana.',
        close: 'Cerrar',
        features: [
          'Presupuestos y facturas ilimitados al mes',
          'Cero anuncios en toda la aplicación',
          'PDFs limpios sin el pie "Creado con InvoPDF"',
          'Exportación directa a CSV / Excel para tu gestoría',
        ],
        monthly: 'Mensual',
        perMonth: 'al mes',
        annual: 'Anual · Ahorras 37%',
        annualEquiv: 'solo 2,49 €/mes',
        connecting: 'Conectando con Google Play…',
        subscribeAnnual: 'Suscribirse por 29,99 €/año',
        subscribeMonthly: 'Suscribirse por 3,99 €/mes',
        restore: 'Restaurar compra',
        purchaseFailed: 'No se completó la compra en Google Play.',
        restoreEmpty: 'No se encontraron suscripciones activas en tu cuenta de Google Play.',
        webOnlyNote: 'Las compras se realizan desde la app oficial InvoPDF en Google Play.',
        footerDev:
          'Vista previa AI Studio: activa Pro en prueba (puedes quitarlo en Menú Dev). En Android usa Google Play Billing real.',
        footerProd: 'Pago seguro gestionado por Google Play Billing. Cancela cuando quieras.',
      }
    : {
        subtitle: 'Built for freelancers and small businesses sending quotes every week.',
        close: 'Close',
        features: [
          'Unlimited quotes & invoices every month',
          'Zero ads across the entire app',
          'Clean A4 PDFs without the "Created with InvoPDF" footer',
          'Direct CSV / Excel export for accounting',
        ],
        monthly: 'Monthly',
        perMonth: 'per month',
        annual: 'Annual · Save 37%',
        annualEquiv: 'just €2.49/mo',
        connecting: 'Connecting to Google Play…',
        subscribeAnnual: 'Subscribe for €29.99/year',
        subscribeMonthly: 'Subscribe for €3.99/month',
        restore: 'Restore purchase',
        purchaseFailed: 'Google Play purchase was not completed.',
        restoreEmpty: 'No active subscriptions found on your Google Play account.',
        webOnlyNote: 'Subscriptions are processed through the official InvoPDF app on Google Play.',
        footerDev:
          'AI Studio preview: simulates Pro activation (reset it anytime in Dev Menu). Android uses real Google Play Billing.',
        footerProd: 'Secure billing managed by Google Play. Cancel anytime.',
      };

  const handlePurchase = async () => {
    setBusy(true);
    setStatusMsg('');
    if (isAndroidWebView()) {
      const res = await requestAndroidPurchase(selectedPlan);
      setBusy(false);
      if (res.purchased) {
        onActivatePro(selectedPlan);
        onClose();
      } else {
        setStatusMsg(res.message || copy.purchaseFailed);
      }
      return;
    }

    // Strictly allow simulated purchase only in AI Studio development preview
    if (import.meta.env.DEV) {
      setTimeout(() => {
        setBusy(false);
        onActivatePro(selectedPlan);
        onClose();
      }, 400);
      return;
    }

    setBusy(false);
    setStatusMsg(copy.webOnlyNote);
  };

  const handleRestore = async () => {
    setBusy(true);
    setStatusMsg('');
    if (isAndroidWebView()) {
      const res = await requestAndroidRestorePurchases();
      setBusy(false);
      if (res.isPro) {
        onActivatePro(res.plan || 'monthly');
        onClose();
      } else {
        setStatusMsg(res.message || copy.restoreEmpty);
      }
      return;
    }

    setTimeout(() => {
      setBusy(false);
      setStatusMsg(copy.webOnlyNote);
    }, 300);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pro-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 shadow-xl">
        <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="pro-modal-title"
              className="text-lg font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2"
            >
              <Sparkles className="w-5 h-5 text-emerald-800 dark:text-emerald-400" aria-hidden="true" />
              <span>InvoPDF Pro</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{copy.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.close}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
          {copy.features.map((feat) => (
            <li key={feat} className="flex items-center gap-2.5">
              <Check className="w-4 h-4 text-emerald-800 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span>{feat}</span>
            </li>
          ))}
        </ul>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => setSelectedPlan('monthly')}
            className={`p-3.5 rounded-2xl border text-left transition-colors ${
              selectedPlan === 'monthly'
                ? 'border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950'
            }`}
          >
            <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
              {copy.monthly}
            </span>
            <span className="block text-lg font-bold text-slate-900 dark:text-slate-50 tabular-nums mt-0.5">
              {isEs ? '3,99 €' : '€3.99'}
            </span>
            <span className="block text-[11px] text-slate-500 dark:text-slate-400">
              {copy.perMonth}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedPlan('annual')}
            className={`p-3.5 rounded-2xl border text-left transition-colors ${
              selectedPlan === 'annual'
                ? 'border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950'
            }`}
          >
            <span className="block text-xs font-semibold text-emerald-800 dark:text-emerald-400">
              {copy.annual}
            </span>
            <span className="block text-lg font-bold text-slate-900 dark:text-slate-50 tabular-nums mt-0.5">
              {isEs ? '29,99 €' : '€29.99'}
            </span>
            <span className="block text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {copy.annualEquiv}
            </span>
          </button>
        </div>

        {statusMsg && (
          <p className="text-xs font-medium text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 rounded-xl px-3 py-2">
            {statusMsg}
          </p>
        )}

        <div className="space-y-2 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handlePurchase()}
            className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
          >
            {busy
              ? copy.connecting
              : selectedPlan === 'annual'
                ? copy.subscribeAnnual
                : copy.subscribeMonthly}
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleRestore()}
            className="w-full min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 inline-flex items-center justify-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{copy.restore}</span>
          </button>
        </div>

        <p className="text-[11px] text-center text-slate-400">
          {import.meta.env.DEV && !isAndroidWebView() ? copy.footerDev : copy.footerProd}
        </p>
      </div>
    </div>
  );
}
