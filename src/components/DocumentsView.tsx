import { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Copy,
  FileText,
  Plus,
  Search,
  Send,
  Trash2,
  PlayCircle,
  CheckCircle2,
  Clock,
  FileCheck2,
} from 'lucide-react';
import type { BusinessProfile, DocumentRecord, DocumentStatus, DocumentType } from '../types';
import { FREE_MONTHLY_DOC_LIMIT } from '../types';
import {
  calculateDocumentTotals,
  formatMoney,
  formatShortDate,
  getCurrentMonthKey,
  getStatusLabel,
  getTypeLabel,
} from '../utils/calculations';
import { getTranslations, type TranslationStrings } from '../i18n/translations';

interface DocumentsViewProps {
  documents: DocumentRecord[];
  profile: BusinessProfile;
  t?: TranslationStrings;
  isPro: boolean;
  monthlyUsed: number;
  monthlyLimit: number;
  dailyAdsRemaining: number;
  onCreateNew: (type?: DocumentType) => void;
  onOpenPreview: (doc: DocumentRecord) => void;
  onEditDoc: (doc: DocumentRecord) => void;
  onDuplicateDoc: (doc: DocumentRecord) => void;
  onConvertToInvoice: (doc: DocumentRecord) => void;
  onDeleteDoc: (id: string) => void;
  onWatchRewardedForDoc: () => void;
  onGoToSettings: () => void;
  onOpenPro: () => void;
}

export function DocumentsView({
  documents,
  profile,
  t: tProp,
  isPro,
  monthlyUsed,
  monthlyLimit,
  dailyAdsRemaining,
  onCreateNew,
  onOpenPreview,
  onEditDoc,
  onDuplicateDoc,
  onConvertToInvoice,
  onDeleteDoc,
  onWatchRewardedForDoc,
  onGoToSettings,
  onOpenPro,
}: DocumentsViewProps) {
  const t = tProp || getTranslations('es');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | DocumentType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | DocumentStatus>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const currency = profile.currencySymbol || '€';
  const currentMonth = getCurrentMonthKey();

  const metrics = useMemo(() => {
    let billedMonth = 0;
    let paidMonth = 0;
    let pendingQuotes = 0;

    for (const doc of documents) {
      const totals = calculateDocumentTotals(doc);
      if (doc.type === 'invoice' && doc.issueDate.startsWith(currentMonth)) {
        billedMonth += totals.total;
        if (doc.status === 'paid') {
          paidMonth += totals.total;
        }
      }
      if (doc.type === 'quote' && (doc.status === 'draft' || doc.status === 'sent')) {
        pendingQuotes += totals.total;
      }
    }

    return { billedMonth, paidMonth, pendingQuotes };
  }, [documents, currentMonth]);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents
      .filter((doc) => {
        if (typeFilter !== 'all' && doc.type !== typeFilter) return false;
        if (statusFilter !== 'all' && doc.status !== statusFilter) return false;
        if (!q) return true;
        const matchNumber = doc.number.toLowerCase().includes(q);
        const matchClient = doc.clientName.toLowerCase().includes(q);
        const matchItems = doc.items.some((item) => item.description.toLowerCase().includes(q));
        return matchNumber || matchClient || matchItems;
      })
      .sort((a, b) => {
        if (a.issueDate !== b.issueDate) return b.issueDate.localeCompare(a.issueDate);
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [documents, search, typeFilter, statusFilter]);

  const remainingDocs = Math.max(0, monthlyLimit - monthlyUsed);
  const limitReached = !isPro && remainingDocs === 0;

  const getStatusVisual = (status: DocumentStatus, type: DocumentType) => {
    switch (status) {
      case 'paid':
        return {
          textClass: 'text-emerald-800 dark:text-emerald-400',
          icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
          label: getStatusLabel(status, type),
        };
      case 'accepted':
        return {
          textClass: 'text-sky-700 dark:text-sky-400',
          icon: <FileCheck2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
          label: getStatusLabel(status, type),
        };
      case 'sent':
        return {
          textClass: 'text-amber-700 dark:text-amber-400',
          icon: <Send className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
          label: getStatusLabel(status, type),
        };
      default:
        return {
          textClass: 'text-slate-500 dark:text-slate-400',
          icon: <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
          label: getStatusLabel(status, type),
        };
    }
  };

  return (
    <div className="space-y-5">
      {/* Business setup prompt if empty */}
      {!profile.businessName.trim() && (
        <div className="rounded-2xl border border-amber-300 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-amber-950 dark:text-amber-200">
              1. Configura tu negocio una sola vez
            </p>
            <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5">
              Añade tu nombre, NIF/CIF, logo e IBAN o Bizum para que salgan solos en tus PDFs.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToSettings}
            className="shrink-0 min-h-[44px] px-4 py-2 rounded-xl bg-amber-900 dark:bg-amber-200 text-white dark:text-amber-950 text-xs font-semibold hover:bg-amber-800 dark:hover:bg-amber-100 transition-colors whitespace-nowrap"
          >
            Ir a Mi Negocio
          </button>
        </div>
      )}

      {/* Summary KPI Grid (2 cols mobile, 4 cols desktop) */}
      <section aria-label="Resumen rápido" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.billedThisMonth}</p>
          <p className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums mt-1">
            {formatMoney(metrics.billedMonth, currency)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.collectedThisMonth}</p>
          <p className="text-xl sm:text-2xl font-bold tracking-tight text-emerald-800 dark:text-emerald-400 tabular-nums mt-1">
            {formatMoney(metrics.paidMonth, currency)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.openQuotes}</p>
          <p className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums mt-1">
            {formatMoney(metrics.pendingQuotes, currency)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isPro ? t.proActive : t.docsThisMonth}
            </p>
          </div>
          {isPro ? (
            <p className="text-lg font-bold text-emerald-800 dark:text-emerald-400 mt-1">
              {t.unlimited}
            </p>
          ) : (
            <div className="mt-1">
              <p className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
                {monthlyUsed} / {monthlyLimit}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {remainingDocs > 0 ? `${remainingDocs} ${t.available}` : t.limitReached}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Free limit / Rewarded Ad callout when close or reached */}
      {!isPro && (limitReached || monthlyUsed >= FREE_MONTHLY_DOC_LIMIT - 1) && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {limitReached
                ? 'Has completado tus documentos gratis de este mes'
                : 'Te queda poco margen en el plan gratuito'}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Desbloquea +1 documento viendo un anuncio corto ({dailyAdsRemaining} disponibles hoy) o pásate a Pro.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={dailyAdsRemaining <= 0}
              onClick={onWatchRewardedForDoc}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <PlayCircle className="w-4 h-4" aria-hidden="true" />
              <span>{t.watchAdExtraDoc}</span>
            </button>
            <button
              type="button"
              onClick={onOpenPro}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
            >
              {t.planPro}
            </button>
          </div>
        </section>
      )}

      {/* Search + Primary CTA + Filters */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchDocsPlaceholder}
              aria-label="Buscar documentos"
              className="w-full min-h-[46px] pl-10 pr-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onCreateNew('quote')}
              className="flex-1 sm:flex-initial min-h-[46px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{t.quote}</span>
            </button>
            <button
              type="button"
              onClick={() => onCreateNew('invoice')}
              className="flex-1 sm:flex-initial min-h-[46px] px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{t.invoice}</span>
            </button>
          </div>
        </div>

        {/* Segmented Filter Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="inline-flex items-center p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start">
            {([
              { id: 'all', label: t.all },
              { id: 'quote', label: t.quotesPlural },
              { id: 'invoice', label: t.invoicesPlural },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  typeFilter === tab.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {([
              { id: 'all', label: t.anyStatus },
              { id: 'draft', label: t.draft },
              { id: 'sent', label: t.sent },
              { id: 'accepted', label: t.accepted },
              { id: 'paid', label: t.paid },
            ] as const).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === st.id
                    ? 'border-emerald-800 bg-emerald-800 text-white dark:border-emerald-600 dark:bg-emerald-700'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Documents List */}
      {filteredDocs.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center mx-auto mb-3">
            <FileText className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {documents.length === 0 ? t.noDocsTitle : 'Sin resultados con esos filtros'}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            {documents.length === 0
              ? t.noDocsSubtitle
              : 'Prueba a limpiar el buscador o seleccionar otra pestaña de estado.'}
          </p>
          {documents.length === 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => onCreateNew('quote')}
                className="min-h-[46px] px-5 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{t.createFirstQuote} (PDF A4)</span>
              </button>
              <button
                type="button"
                onClick={() => onCreateNew('invoice')}
                className="min-h-[46px] px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <FileText className="w-4 h-4 text-emerald-800 dark:text-emerald-400" aria-hidden="true" />
                <span>Crear Factura en PDF A4</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredDocs.map((doc) => {
            const totals = calculateDocumentTotals(doc);
            const statusInfo = getStatusVisual(doc.status, doc.type);
            const isConfirmingDelete = confirmDeleteId === doc.id;

            return (
              <article
                key={doc.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 transition-colors hover:border-slate-300 dark:hover:border-slate-700"
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenPreview(doc)}
                    className="min-w-0 flex-1 text-left focus:outline-none"
                  >
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {getTypeLabel(doc.type)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{doc.number}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatShortDate(doc.issueDate)}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`inline-flex items-center gap-1 font-medium ${statusInfo.textClass}`}>
                        {statusInfo.icon}
                        <span>{statusInfo.label}</span>
                      </span>
                    </div>

                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50 truncate mt-1">
                      {doc.clientName.trim() || 'Cliente sin nombre'}
                    </h3>

                    {doc.convertedToNumber && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Convertido a factura {doc.convertedToNumber}
                      </p>
                    )}
                    {doc.convertedFromNumber && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Desde presupuesto {doc.convertedFromNumber}
                      </p>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenPreview(doc)}
                    className="shrink-0 text-right min-h-[44px] flex flex-col justify-center"
                  >
                    <span className="text-lg font-bold text-slate-900 dark:text-slate-50 tabular-nums">
                      {formatMoney(totals.total, currency)}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {doc.items.length} {doc.items.length === 1 ? 'concepto' : 'conceptos'}
                    </span>
                  </button>
                </div>

                {/* Quick 1-tap Action Row */}
                <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenPreview(doc)}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.pdfWhatsapp}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onEditDoc(doc)}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium transition-colors whitespace-nowrap"
                    >
                      {t.edit}
                    </button>

                    {doc.type === 'quote' && !doc.convertedToId && (
                      <button
                        type="button"
                        onClick={() => onConvertToInvoice(doc)}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.convertToInvoice}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onDuplicateDoc(doc)}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.duplicate}</span>
                    </button>
                  </div>

                  {isConfirmingDelete ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteDoc(doc.id);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold whitespace-nowrap"
                      >
                        {t.confirm}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[40px] px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        {t.cancel}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(doc.id)}
                      aria-label={`Eliminar ${doc.number}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
