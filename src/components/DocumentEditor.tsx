import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Minus,
  PlayCircle,
  Plus,
  Save,
  Send,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type {
  BusinessProfile,
  Client,
  DocumentRecord,
  DocumentStatus,
  DocumentType,
  LineItem,
  ServiceItem,
} from '../types';
import { IRPF_RATE_OPTIONS, TAX_NAME_OPTIONS, TAX_RATE_OPTIONS } from '../types';
import {
  addDaysISO,
  calculateDocumentTotals,
  formatMoney,
  generateId,
  getNextDocumentNumber,
} from '../utils/calculations';

interface DocumentEditorProps {
  initialDoc: DocumentRecord;
  isNew: boolean;
  allDocuments: DocumentRecord[];
  clients: Client[];
  services: ServiceItem[];
  profile: BusinessProfile;
  isPro: boolean;
  dailyAdsRemaining: number;
  onSave: (doc: DocumentRecord, openPdfAfter: boolean, saveNewClient?: Client) => void;
  onCancel: () => void;
  onWatchRewardedWatermark: (onUnlocked: () => void) => void;
}

export function DocumentEditor({
  initialDoc,
  isNew,
  allDocuments,
  clients,
  services,
  profile,
  isPro,
  dailyAdsRemaining,
  onSave,
  onCancel,
  onWatchRewardedWatermark,
}: DocumentEditorProps) {
  const [doc, setDoc] = useState<DocumentRecord>(initialDoc);
  const [saveClientToAgenda, setSaveClientToAgenda] = useState(false);
  const [showDocMeta, setShowDocMeta] = useState(!isNew);
  const [showExtraClient, setShowExtraClient] = useState(
    Boolean(initialDoc.clientTaxId || initialDoc.clientAddress)
  );
  const [showTaxesNotes, setShowTaxesNotes] = useState(!isNew || initialDoc.discountPercent > 0);
  const [errorMsg, setErrorMsg] = useState('');

  const currency = profile.currencySymbol || '€';
  const totals = useMemo(() => calculateDocumentTotals(doc), [doc]);

  const handleTypeChange = (nextType: DocumentType) => {
    if (nextType === doc.type) return;
    setDoc((prev) => ({
      ...prev,
      type: nextType,
      number: isNew ? getNextDocumentNumber(allDocuments, nextType) : prev.number,
      dueDate: prev.dueDate || addDaysISO(prev.issueDate, nextType === 'quote' ? 15 : 30),
    }));
  };

  const handleSelectClient = (clientId: string) => {
    if (!clientId) return;
    const found = clients.find((c) => c.id === clientId);
    if (!found) return;
    setDoc((prev) => ({
      ...prev,
      clientId: found.id,
      clientName: found.name,
      clientTaxId: found.taxId,
      clientPhone: found.phone,
      clientEmail: found.email,
      clientAddress: found.address,
    }));
    setSaveClientToAgenda(false);
  };

  const addLineItem = (preset?: ServiceItem) => {
    const newItem: LineItem = {
      id: generateId('item'),
      description: preset ? preset.description || preset.title : '',
      quantity: 1,
      unitPrice: preset ? preset.unitPrice : 0,
    };
    setDoc((prev) => ({
      ...prev,
      items: [...prev.items, newItem],
    }));
  };

  const updateLineItem = (id: string, patch: Partial<LineItem>) => {
    setDoc((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const removeLineItem = (id: string) => {
    setDoc((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.id !== id),
    }));
  };

  const validateAndSubmit = (openPdfAfter: boolean) => {
    const cleanNum = doc.number.trim();
    if (!cleanNum) {
      setErrorMsg('Introduce un número de documento.');
      return;
    }
    if (
      doc.type === 'invoice' &&
      allDocuments.some(
        (d) =>
          d.id !== doc.id &&
          d.type === 'invoice' &&
          d.number.trim().toLowerCase() === cleanNum.toLowerCase()
      )
    ) {
      setErrorMsg(`Ya existe una factura con el número ${cleanNum}. Usa un número distinto.`);
      return;
    }
    if (!doc.clientName.trim()) {
      setErrorMsg('Introduce el nombre del cliente.');
      return;
    }
    if (doc.items.length === 0 || doc.items.every((i) => !i.description.trim())) {
      setErrorMsg('Añade al menos un concepto con descripción.');
      return;
    }

    setErrorMsg('');
    const now = new Date().toISOString();
    const cleanedDoc: DocumentRecord = {
      ...doc,
      number: doc.number.trim(),
      clientName: doc.clientName.trim(),
      clientTaxId: doc.clientTaxId.trim(),
      clientPhone: doc.clientPhone.trim(),
      clientEmail: doc.clientEmail.trim(),
      clientAddress: doc.clientAddress.trim(),
      items: doc.items.filter((i) => i.description.trim() || i.unitPrice > 0),
      updatedAt: now,
    };

    let clientToSave: Client | undefined;
    if (saveClientToAgenda && cleanedDoc.clientName) {
      const existing = clients.find(
        (c) => c.name.toLowerCase() === cleanedDoc.clientName.toLowerCase()
      );
      if (!existing) {
        clientToSave = {
          id: generateId('cli'),
          name: cleanedDoc.clientName,
          taxId: cleanedDoc.clientTaxId,
          phone: cleanedDoc.clientPhone,
          email: cleanedDoc.clientEmail,
          address: cleanedDoc.clientAddress,
          createdAt: now,
        };
      }
    }

    onSave(cleanedDoc, openPdfAfter, clientToSave);
  };

  const clientAlreadySaved = Boolean(
    doc.clientId ||
      clients.some((c) => c.name.toLowerCase() === doc.clientName.trim().toLowerCase())
  );

  return (
    <div className="space-y-5 pb-24 lg:pb-8">
      {/* Top Subheader */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-sm font-medium inline-flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Volver</span>
        </button>
        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-50 truncate">
          {isNew ? 'Nuevo documento' : `Editar ${doc.number}`}
        </h2>
        <div className="w-20 hidden sm:block" />
      </div>

      {/* Simple 3-step visual cue */}
      <p className="text-xs text-slate-500 dark:text-slate-400 text-center sm:text-left">
        <span className="font-semibold text-slate-700 dark:text-slate-200">1. Cliente</span>
        <span className="mx-2" aria-hidden="true">→</span>
        <span className="font-semibold text-slate-700 dark:text-slate-200">2. Qué cobras</span>
        <span className="mx-2" aria-hidden="true">→</span>
        <span className="font-semibold text-emerald-800 dark:text-emerald-400">3. Generar PDF y WhatsApp</span>
      </p>

      {!isNew && initialDoc.status === 'paid' && (
        <div
          role="status"
          className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-xs sm:text-sm font-medium text-amber-900 dark:text-amber-200"
        >
          Aviso: este documento ya figura como Cobrado. Si cambias algún importe, recuerda generar y enviar el nuevo PDF.
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm font-medium text-rose-800 dark:text-rose-200"
        >
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left/Main Form Column */}
        <div className="lg:col-span-8 space-y-5">
          {/* Type & Numbering Card */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
            <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => handleTypeChange('quote')}
                className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                  doc.type === 'quote'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Presupuesto
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('invoice')}
                className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                  doc.type === 'invoice'
                    ? 'bg-emerald-800 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Factura
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowDocMeta((v) => !v)}
              aria-expanded={showDocMeta}
              className="w-full min-h-[40px] flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 pt-1"
            >
              <span className="truncate tabular-nums">
                Nº <strong className="font-mono text-slate-900 dark:text-slate-100">{doc.number}</strong> · Fecha {doc.issueDate}
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-800 dark:text-emerald-400 shrink-0">
                <span>{showDocMeta ? 'Ocultar' : 'Cambiar número / fechas'}</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${showDocMeta ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </span>
            </button>

            {showDocMeta && (
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Número *
                  </label>
                  <input
                    type="text"
                    value={doc.number}
                    onChange={(e) => setDoc({ ...doc, number: e.target.value })}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Fecha emisión
                  </label>
                  <input
                    type="date"
                    value={doc.issueDate}
                    onChange={(e) => setDoc({ ...doc, issueDate: e.target.value })}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    {doc.type === 'quote' ? 'Válido hasta' : 'Vencimiento'}
                  </label>
                  <input
                    type="date"
                    value={doc.dueDate}
                    onChange={(e) => setDoc({ ...doc, dueDate: e.target.value })}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Estado
                  </label>
                  <select
                    value={doc.status}
                    onChange={(e) => setDoc({ ...doc, status: e.target.value as DocumentStatus })}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                  >
                    <option value="draft">Borrador</option>
                    <option value="sent">Enviado</option>
                    <option value="accepted">{doc.type === 'quote' ? 'Aceptado' : 'Emitida'}</option>
                    <option value="paid">Cobrado</option>
                  </select>
                </div>
              </div>
            )}
          </section>

          {/* Client Card */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Datos del cliente
              </h3>
              {clients.length > 0 && (
                <select
                  value=""
                  onChange={(e) => handleSelectClient(e.target.value)}
                  aria-label="Elegir cliente guardado"
                  className="min-h-[40px] px-3 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-xs font-semibold text-emerald-800 dark:text-emerald-300"
                >
                  <option value="">Elegir cliente de tu agenda…</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.taxId ? `(${c.taxId})` : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Nombre o empresa *
                </label>
                <input
                  type="text"
                  value={doc.clientName}
                  onChange={(e) => setDoc({ ...doc, clientName: e.target.value, clientId: undefined })}
                  placeholder="Ej. Carlos García"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Teléfono / WhatsApp
                </label>
                <input
                  type="tel"
                  value={doc.clientPhone}
                  onChange={(e) => setDoc({ ...doc, clientPhone: e.target.value })}
                  placeholder="Ej. 612345678"
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowExtraClient((v) => !v)}
              aria-expanded={showExtraClient}
              className="min-h-[38px] text-xs font-semibold text-emerald-800 dark:text-emerald-400 inline-flex items-center gap-1"
            >
              <span>{showExtraClient ? 'Ocultar NIF y dirección' : '+ Añadir NIF/CIF o dirección (opcional)'}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${showExtraClient ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>

            {showExtraClient && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    NIF / CIF (opcional)
                  </label>
                  <input
                    type="text"
                    value={doc.clientTaxId}
                    onChange={(e) => setDoc({ ...doc, clientTaxId: e.target.value })}
                    placeholder="DNI, NIE o CIF"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Dirección (opcional)
                  </label>
                  <input
                    type="text"
                    value={doc.clientAddress}
                    onChange={(e) => setDoc({ ...doc, clientAddress: e.target.value })}
                    placeholder="Dirección del cliente"
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            )}

            {doc.clientName.trim() && !clientAlreadySaved && (
              <label className="inline-flex items-center gap-2.5 min-h-[40px] cursor-pointer text-xs font-medium text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={saveClientToAgenda}
                  onChange={(e) => setSaveClientToAgenda(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-emerald-800 focus:ring-emerald-700"
                />
                <UserPlus className="w-3.5 h-3.5 text-emerald-800 dark:text-emerald-400" aria-hidden="true" />
                <span>Guardar este cliente en mi agenda habitual</span>
              </label>
            )}
          </section>

          {/* Line Items Section */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Conceptos y precios
              </h3>
              <button
                type="button"
                onClick={() => addLineItem()}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-slate-800 dark:hover:bg-slate-700 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Añadir línea</span>
              </button>
            </div>

            {/* Quick Frequent Services Bar */}
            {services.length > 0 && (
              <div>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                  Añadir concepto frecuente en 1 toque:
                </p>
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  {services.map((srv) => (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() => addLineItem(srv)}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 hover:border-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5 text-emerald-800 dark:text-emerald-400" aria-hidden="true" />
                      <span>{srv.title}</span>
                      <span className="text-slate-400 tabular-nums">
                        {formatMoney(srv.unitPrice, currency)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Line Items Rows */}
            <div className="space-y-3">
              {doc.items.map((item, idx) => {
                const rowTotal = (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 pt-2">
                        #{idx + 1}
                      </span>
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) => updateLineItem(item.id, { description: e.target.value })}
                        placeholder="Descripción del trabajo o producto"
                        className="flex-1 min-h-[42px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={() => removeLineItem(item.id)}
                        aria-label="Eliminar línea"
                        className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="grid grid-cols-12 gap-2 items-center">
                      {/* Quantity Stepper */}
                      <div className="col-span-5 sm:col-span-4">
                        <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                          Cantidad
                        </label>
                        <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
                          <button
                            type="button"
                            onClick={() =>
                              updateLineItem(item.id, {
                                quantity: Math.max(0, Number((item.quantity - 1).toFixed(2))),
                              })
                            }
                            aria-label="Restar cantidad"
                            className="min-h-[40px] min-w-[36px] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <input
                            type="number"
                            step="any"
                            min="0"
                            value={item.quantity}
                            onFocus={(e) => e.currentTarget.select()}
                            onChange={(e) =>
                              updateLineItem(item.id, {
                                quantity: Math.max(0, parseFloat(e.target.value) || 0),
                              })
                            }
                            className="w-full min-h-[40px] text-center text-sm font-medium bg-transparent text-slate-900 dark:text-slate-100 tabular-nums focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateLineItem(item.id, {
                                quantity: Number((item.quantity + 1).toFixed(2)),
                              })
                            }
                            aria-label="Sumar cantidad"
                            className="min-h-[40px] min-w-[36px] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {/* Unit Price */}
                      <div className="col-span-4 sm:col-span-4">
                        <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                          Precio ({currency})
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={item.unitPrice}
                          onFocus={(e) => e.currentTarget.select()}
                          onChange={(e) =>
                            updateLineItem(item.id, {
                              unitPrice: Math.max(0, parseFloat(e.target.value) || 0),
                            })
                          }
                          className="w-full min-h-[40px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 tabular-nums"
                        />
                      </div>

                      {/* Line Total */}
                      <div className="col-span-3 sm:col-span-4 text-right">
                        <span className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                          Importe
                        </span>
                        <span className="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                          {formatMoney(rowTotal, currency)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Collapsible Taxes, Discount & Notes */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <button
              type="button"
              onClick={() => setShowTaxesNotes((v) => !v)}
              aria-expanded={showTaxesNotes}
              className="w-full min-h-[40px] flex items-center justify-between gap-2 text-left"
            >
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  Impuestos, descuento y notas
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
                  {doc.taxName} {doc.taxRate}%
                  {doc.irpfRate !== 0 ? ` · IRPF ${doc.irpfRate}%` : ''}
                  {doc.discountPercent > 0 ? ` · Dto. ${doc.discountPercent}%` : ''}
                </p>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${showTaxesNotes ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>

            {showTaxesNotes && (
              <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Descuento (%)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="100"
                      value={doc.discountPercent}
                      onFocus={(e) => e.currentTarget.select()}
                      onChange={(e) =>
                        setDoc({
                          ...doc,
                          discountPercent: Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)),
                        })
                      }
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm tabular-nums text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Nombre impuesto
                    </label>
                    <select
                      value={doc.taxName}
                      onChange={(e) => setDoc({ ...doc, taxName: e.target.value })}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                    >
                      {TAX_NAME_OPTIONS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      {doc.taxName} (%)
                    </label>
                    <select
                      value={doc.taxRate}
                      onChange={(e) => setDoc({ ...doc, taxRate: parseFloat(e.target.value) || 0 })}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm tabular-nums text-slate-900 dark:text-slate-100"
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
                      IRPF (%)
                    </label>
                    <select
                      value={doc.irpfRate}
                      onChange={(e) => setDoc({ ...doc, irpfRate: parseFloat(e.target.value) || 0 })}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm tabular-nums text-slate-900 dark:text-slate-100"
                    >
                      {IRPF_RATE_OPTIONS.map((r) => (
                        <option key={r} value={r}>
                          {r === 0 ? 'Sin IRPF (0%)' : `${r}%`}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Notas o condiciones de pago
                  </label>
                  <textarea
                    rows={3}
                    value={doc.notes}
                    onChange={(e) => setDoc({ ...doc, notes: e.target.value })}
                    placeholder="Ej. Validez 15 días. Forma de pago: transferencia o Bizum."
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right Sticky Summary Column (Desktop) & In-flow Summary (Mobile) */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Resumen en vivo
            </h3>

            <dl className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <dt>Subtotal</dt>
                <dd className="tabular-nums font-medium text-slate-900 dark:text-slate-100">
                  {formatMoney(totals.subtotal, currency)}
                </dd>
              </div>

              {totals.discountAmount > 0 && (
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <dt>Descuento ({doc.discountPercent}%)</dt>
                  <dd className="tabular-nums font-medium text-rose-600 dark:text-rose-400">
                    -{formatMoney(totals.discountAmount, currency)}
                  </dd>
                </div>
              )}

              <div className="flex justify-between text-slate-700 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                <dt className="font-medium">Base Imponible</dt>
                <dd className="tabular-nums font-semibold">
                  {formatMoney(totals.taxableBase, currency)}
                </dd>
              </div>

              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <dt>
                  {doc.taxName} ({doc.taxRate}%)
                </dt>
                <dd className="tabular-nums font-medium text-slate-900 dark:text-slate-100">
                  {formatMoney(totals.taxAmount, currency)}
                </dd>
              </div>

              {doc.irpfRate !== 0 && (
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <dt>IRPF ({doc.irpfRate}%)</dt>
                  <dd className="tabular-nums font-medium text-rose-600 dark:text-rose-400">
                    {formatMoney(totals.irpfAmount, currency)}
                  </dd>
                </div>
              )}

              <div className="flex justify-between items-baseline pt-3 border-t border-slate-200 dark:border-slate-700">
                <dt className="text-base font-bold text-slate-900 dark:text-slate-50">Total</dt>
                <dd className="text-2xl font-bold text-emerald-800 dark:text-emerald-400 tabular-nums">
                  {formatMoney(totals.total, currency)}
                </dd>
              </div>
            </dl>

            {/* Watermark Option for Free Users */}
            {!isPro && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                {doc.hideWatermarkOnce ? (
                  <p className="text-xs font-medium text-emerald-800 dark:text-emerald-400 flex items-center gap-1.5">
                    <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Pie de marca quitado para este PDF</span>
                  </p>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      El PDF gratis incluye el pie discreto "Creado con InvoPDF".
                    </p>
                    <button
                      type="button"
                      disabled={dailyAdsRemaining <= 0}
                      onClick={() =>
                        onWatchRewardedWatermark(() =>
                          setDoc((prev) => ({ ...prev, hideWatermarkOnce: true }))
                        )
                      }
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <PlayCircle className="w-4 h-4 text-emerald-800 dark:text-emerald-400" aria-hidden="true" />
                      <span>Ver 1 anuncio corto y quitar pie</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Desktop Action Buttons */}
            <div className="hidden lg:flex flex-col gap-2 pt-2">
              <button
                type="button"
                onClick={() => validateAndSubmit(true)}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>Guardar y Generar PDF A4</span>
              </button>
              <button
                type="button"
                onClick={() => validateAndSubmit(false)}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>Guardar borrador</span>
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile Sticky Bottom CTA Bar (replaces bottom nav while editing) */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-4 py-3 pb-safe flex items-center gap-2">
        <button
          type="button"
          onClick={() => validateAndSubmit(false)}
          className="min-h-[48px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-semibold flex items-center justify-center gap-1.5"
        >
          <Save className="w-4 h-4" aria-hidden="true" />
          <span>Guardar</span>
        </button>
        <button
          type="button"
          onClick={() => validateAndSubmit(true)}
          className="flex-1 min-h-[48px] px-4 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          <span>PDF A4 y WhatsApp · {formatMoney(totals.total, currency)}</span>
        </button>
      </div>
    </div>
  );
}
