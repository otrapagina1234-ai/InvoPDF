import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRightLeft,
  Check,
  Copy,
  Download,
  MessageCircle,
  Pencil,
  PlayCircle,
  Share2,
} from 'lucide-react';
import type { BusinessProfile, DocumentRecord, DocumentStatus } from '../types';
import {
  calculateDocumentTotals,
  formatMoney,
  formatShortDate,
  getTypeLabel,
} from '../utils/calculations';
import { buildWhatsAppSummaryMessage, dispatchDocumentPdf } from '../utils/pdfGenerator';

interface DocumentPreviewModalProps {
  doc: DocumentRecord;
  profile: BusinessProfile;
  isPro: boolean;
  dailyAdsRemaining: number;
  onClose: () => void;
  onEdit: (doc: DocumentRecord) => void;
  onStatusChange: (id: string, status: DocumentStatus) => void;
  onConvertToInvoice: (doc: DocumentRecord) => void;
  onRemoveWatermarkOnce: (id: string) => void;
}

export function DocumentPreviewModal({
  doc,
  profile,
  isPro,
  dailyAdsRemaining,
  onClose,
  onEdit,
  onStatusChange,
  onConvertToInvoice,
  onRemoveWatermarkOnce,
}: DocumentPreviewModalProps) {
  const [busyAction, setBusyAction] = useState<'whatsapp' | 'share' | 'download' | null>(null);
  const [feedback, setFeedback] = useState<string>('');
  const [copiedMsg, setCopiedMsg] = useState(false);

  const currency = profile.currencySymbol || '€';
  const totals = useMemo(() => calculateDocumentTotals(doc), [doc]);
  const showWatermark = !isPro && !doc.hideWatermarkOnce;

  const handleAction = async (action: 'whatsapp' | 'share' | 'download') => {
    setBusyAction(action);
    setFeedback('');
    try {
      const res = await dispatchDocumentPdf(doc, profile, isPro, action);
      setFeedback(res.message);
    } catch {
      setFeedback('No se pudo generar el PDF. Inténtalo de nuevo.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleCopyMessage = async () => {
    const text = buildWhatsAppSummaryMessage(doc, profile);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 2000);
    } catch {
      setFeedback('No se pudo copiar al portapapeles.');
    }
  };

  return (
    <div className="space-y-4 pb-10">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-sm font-medium inline-flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Historial</span>
        </button>

        <div className="flex items-center gap-2">
          {doc.type === 'quote' && !doc.convertedToId && (
            <button
              type="button"
              onClick={() => onConvertToInvoice(doc)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <ArrowRightLeft className="w-4 h-4" aria-hidden="true" />
              <span>Convertir a Factura</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onEdit(doc)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Pencil className="w-4 h-4" aria-hidden="true" />
            <span>Editar</span>
          </button>
        </div>
      </div>

      {/* Primary Send & Share Actions */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void handleAction('whatsapp')}
            className="min-h-[48px] px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            <span>{busyAction === 'whatsapp' ? 'Preparando PDF…' : 'Enviar por WhatsApp'}</span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void handleAction('share')}
            className="min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Share2 className="w-4 h-4" aria-hidden="true" />
            <span>{busyAction === 'share' ? 'Preparando…' : 'Compartir PDF'}</span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void handleAction('download')}
            className="min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{busyAction === 'download' ? 'Generando…' : 'Descargar PDF A4'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <span className="text-xs text-slate-500 dark:text-slate-400 mr-1">Estado:</span>
            {(['draft', 'sent', 'accepted', 'paid'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => onStatusChange(doc.id, st)}
                className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  doc.status === st
                    ? 'bg-slate-900 dark:bg-emerald-700 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {st === 'draft'
                  ? 'Borrador'
                  : st === 'sent'
                    ? 'Enviado'
                    : st === 'accepted'
                      ? doc.type === 'quote'
                        ? 'Aceptado'
                        : 'Emitida'
                      : 'Cobrado'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void handleCopyMessage()}
            className="min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
          >
            {copiedMsg ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                <span>Mensaje copiado</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copiar texto WhatsApp</span>
              </>
            )}
          </button>
        </div>

        {showWatermark && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Este PDF incluye el pie discreto "Creado con InvoPDF".
            </p>
            <button
              type="button"
              disabled={dailyAdsRemaining <= 0}
              onClick={() => onRemoveWatermarkOnce(doc.id)}
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap self-start"
            >
              <PlayCircle className="w-3.5 h-3.5 text-emerald-800 dark:text-emerald-400" aria-hidden="true" />
              <span>Ver 1 anuncio corto y quitar marca</span>
            </button>
          </div>
        )}

        {feedback && (
          <p
            role="status"
            className="text-xs font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl px-3 py-2"
          >
            {feedback}
          </p>
        )}
      </div>

      {/* Crisp A4 Visual Sheet Preview (Always paper-white for accurate PDF preview) */}
      <div className="max-w-3xl mx-auto space-y-2">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 px-1">
          Vista previa exacta del archivo PDF A4 que se descargará o enviará por WhatsApp
        </p>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white text-slate-900 p-5 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row justify-between gap-4 pb-6 border-b border-slate-200">
          <div className="space-y-1.5">
            {profile.logoDataUrl && (
              <img
                src={profile.logoDataUrl}
                alt="Logo del negocio"
                className="h-12 w-auto object-contain mb-2"
              />
            )}
            <h3 className="text-lg font-bold text-slate-900">
              {profile.businessName.trim() || 'Mi Negocio / Autónomo'}
            </h3>
            {profile.taxId && <p className="text-xs text-slate-600">NIF/CIF: {profile.taxId}</p>}
            {profile.address && <p className="text-xs text-slate-600">{profile.address}</p>}
            {(profile.phone || profile.email) && (
              <p className="text-xs text-slate-600">
                {[profile.phone, profile.email].filter(Boolean).join(' · ')}
              </p>
            )}
          </div>

          <div className="rounded-xl bg-slate-100 p-4 sm:min-w-[210px] self-start">
            <p className="text-xs font-bold tracking-wide text-emerald-800 uppercase">
              {getTypeLabel(doc.type)}
            </p>
            <p className="text-base font-bold font-mono text-slate-900 mt-0.5">Nº {doc.number}</p>
            <p className="text-xs text-slate-600 mt-2">Fecha: {formatShortDate(doc.issueDate)}</p>
            {doc.dueDate && (
              <p className="text-xs text-slate-600">
                {doc.type === 'quote' ? 'Válido hasta' : 'Vencimiento'}: {formatShortDate(doc.dueDate)}
              </p>
            )}
          </div>
        </div>

        {/* Client Block */}
        <div className="py-4 border-b border-slate-100">
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Cliente</p>
          <p className="text-sm font-bold text-slate-900 mt-1">{doc.clientName}</p>
          {doc.clientTaxId && <p className="text-xs text-slate-600">NIF/CIF: {doc.clientTaxId}</p>}
          {doc.clientAddress && <p className="text-xs text-slate-600">{doc.clientAddress}</p>}
          {(doc.clientPhone || doc.clientEmail) && (
            <p className="text-xs text-slate-600">
              {[doc.clientPhone, doc.clientEmail].filter(Boolean).join(' · ')}
            </p>
          )}
        </div>

        {/* Items Table */}
        <div className="py-4 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-900 text-white text-xs">
                <th className="py-2 px-3 rounded-l-lg font-semibold">Concepto</th>
                <th className="py-2 px-3 text-right font-semibold">Cant.</th>
                <th className="py-2 px-3 text-right font-semibold">Precio</th>
                <th className="py-2 px-3 text-right rounded-r-lg font-semibold">Importe</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              {doc.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-2.5 px-3 text-slate-900">{item.description}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-slate-700">{item.quantity}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-slate-700">
                    {formatMoney(item.unitPrice, currency)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums font-semibold text-slate-900">
                    {formatMoney((Number(item.quantity) || 0) * (Number(item.unitPrice) || 0), currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Bottom Payment & Totals */}
        <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-6 items-start">
          <div>
            {(profile.iban || profile.bizum) && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs space-y-1">
                <p className="font-bold text-emerald-800">Datos de pago</p>
                {profile.iban && <p className="text-slate-700 font-mono break-all">IBAN: {profile.iban}</p>}
                {profile.bizum && <p className="text-slate-700">Bizum: {profile.bizum}</p>}
              </div>
            )}
          </div>

          <dl className="space-y-1.5 text-xs sm:text-sm">
            <div className="flex justify-between text-slate-600">
              <dt>Subtotal</dt>
              <dd className="tabular-nums">{formatMoney(totals.subtotal, currency)}</dd>
            </div>
            {totals.discountAmount > 0 && (
              <div className="flex justify-between text-slate-600">
                <dt>Descuento ({doc.discountPercent}%)</dt>
                <dd className="tabular-nums">-{formatMoney(totals.discountAmount, currency)}</dd>
              </div>
            )}
            <div className="flex justify-between font-semibold text-slate-900">
              <dt>Base Imponible</dt>
              <dd className="tabular-nums">{formatMoney(totals.taxableBase, currency)}</dd>
            </div>
            <div className="flex justify-between text-slate-600">
              <dt>
                {doc.taxName} ({doc.taxRate}%)
              </dt>
              <dd className="tabular-nums">{formatMoney(totals.taxAmount, currency)}</dd>
            </div>
            {doc.irpfRate !== 0 && (
              <div className="flex justify-between text-slate-600">
                <dt>IRPF ({doc.irpfRate}%)</dt>
                <dd className="tabular-nums">{formatMoney(totals.irpfAmount, currency)}</dd>
              </div>
            )}
            <div className="flex justify-between items-center bg-emerald-800 text-white rounded-xl px-3.5 py-2.5 mt-2 font-bold text-base">
              <dt>TOTAL</dt>
              <dd className="tabular-nums">{formatMoney(totals.total, currency)}</dd>
            </div>
          </dl>
        </div>

        {doc.notes && (
          <div className="mt-6 pt-4 border-t border-slate-100 text-xs text-slate-600 whitespace-pre-line">
            <p className="font-semibold text-slate-700 mb-1">Observaciones</p>
            <p>{doc.notes}</p>
          </div>
        )}

        {showWatermark && (
          <p className="mt-8 text-[11px] text-slate-400">Creado con InvoPDF</p>
        )}
        </div>
      </div>
    </div>
  );
}
