import { useMemo, useState } from 'react';
import { FileSpreadsheet, Info, Lock, PlayCircle, Sparkles } from 'lucide-react';
import type { BusinessProfile, DocumentRecord } from '../types';
import { calculateDocumentTotals, formatMoney } from '../utils/calculations';
import { exportAccountingCsv } from '../utils/csvExport';

interface AccountingViewProps {
  documents: DocumentRecord[];
  profile: BusinessProfile;
  isPro: boolean;
  csvUnlocked: boolean;
  dailyAdsRemaining: number;
  onWatchRewardedForCsv: () => void;
  onOpenPro: () => void;
}

const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

type QuarterFilter = 'all' | 'Q1' | 'Q2' | 'Q3' | 'Q4';

export function AccountingView({
  documents,
  profile,
  isPro,
  csvUnlocked,
  dailyAdsRemaining,
  onWatchRewardedForCsv,
  onOpenPro,
}: AccountingViewProps) {
  const currentYear = String(new Date().getFullYear());
  const availableYears = useMemo(() => {
    const years = new Set<string>([currentYear]);
    for (const d of documents) {
      if (d.issueDate && d.issueDate.length >= 4) {
        years.add(d.issueDate.slice(0, 4));
      }
    }
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [documents, currentYear]);

  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedQuarter, setSelectedQuarter] = useState<QuarterFilter>('all');
  const [exportFeedback, setExportFeedback] = useState('');

  const currency = profile.currencySymbol || '€';

  const quarterMonths = useMemo(() => {
    switch (selectedQuarter) {
      case 'Q1':
        return [0, 1, 2];
      case 'Q2':
        return [3, 4, 5];
      case 'Q3':
        return [6, 7, 8];
      case 'Q4':
        return [9, 10, 11];
      default:
        return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    }
  }, [selectedQuarter]);

  const periodInvoices = useMemo(() => {
    return documents.filter((doc) => {
      if (doc.type !== 'invoice') return false;
      if (!doc.issueDate.startsWith(selectedYear)) return false;
      const monthIdx = parseInt(doc.issueDate.slice(5, 7), 10) - 1;
      return quarterMonths.includes(monthIdx);
    });
  }, [documents, selectedYear, quarterMonths]);

  const periodQuotes = useMemo(() => {
    return documents.filter((doc) => {
      if (doc.type !== 'quote') return false;
      if (!doc.issueDate.startsWith(selectedYear)) return false;
      const monthIdx = parseInt(doc.issueDate.slice(5, 7), 10) - 1;
      return quarterMonths.includes(monthIdx);
    });
  }, [documents, selectedYear, quarterMonths]);

  const summary = useMemo(() => {
    let taxableBase = 0;
    let taxAmount = 0;
    let irpfAmount = 0;
    let totalBilled = 0;
    let totalPaid = 0;

    const monthlyMap: Record<
      number,
      { count: number; base: number; tax: number; irpf: number; total: number }
    > = {};

    for (const m of quarterMonths) {
      monthlyMap[m] = { count: 0, base: 0, tax: 0, irpf: 0, total: 0 };
    }

    for (const inv of periodInvoices) {
      const t = calculateDocumentTotals(inv);
      taxableBase += t.taxableBase;
      taxAmount += t.taxAmount;
      irpfAmount += t.irpfAmount;
      totalBilled += t.total;
      if (inv.status === 'paid') {
        totalPaid += t.total;
      }
      const mIdx = parseInt(inv.issueDate.slice(5, 7), 10) - 1;
      if (monthlyMap[mIdx]) {
        monthlyMap[mIdx].count += 1;
        monthlyMap[mIdx].base += t.taxableBase;
        monthlyMap[mIdx].tax += t.taxAmount;
        monthlyMap[mIdx].irpf += t.irpfAmount;
        monthlyMap[mIdx].total += t.total;
      }
    }

    return {
      taxableBase,
      taxAmount,
      irpfAmount,
      totalBilled,
      totalPaid,
      pendingPayment: Math.max(0, totalBilled - totalPaid),
      monthlyRows: quarterMonths.map((m) => ({
        monthIndex: m,
        monthName: MONTH_NAMES[m],
        ...monthlyMap[m],
      })),
    };
  }, [periodInvoices, quarterMonths]);

  const canExportCsv = isPro || csvUnlocked;

  const handleExportCsv = () => {
    if (!canExportCsv) {
      if (dailyAdsRemaining > 0) {
        onWatchRewardedForCsv();
      } else {
        onOpenPro();
      }
      return;
    }
    const allInPeriod = [...periodInvoices, ...periodQuotes].sort((a, b) =>
      a.issueDate.localeCompare(b.issueDate)
    );
    if (allInPeriod.length === 0) {
      setExportFeedback('No hay documentos en el periodo seleccionado para exportar.');
      return;
    }
    const qLabel = selectedQuarter === 'all' ? 'Anual' : selectedQuarter;
    const fileName = exportAccountingCsv(allInPeriod, selectedYear, qLabel);
    setExportFeedback(`Archivo ${fileName} descargado listo para Excel o tu gestoría.`);
  };

  return (
    <div className="space-y-5">
      {/* Period Filters & CSV Export */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
              Resumen para Gestoría
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Totales calculados sobre las facturas emitidas en el periodo seleccionado.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              aria-label="Seleccionar año"
              className="min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-semibold text-slate-900 dark:text-slate-100"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  Año {y}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              {canExportCsv ? (
                <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
              ) : dailyAdsRemaining > 0 ? (
                <PlayCircle className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Lock className="w-4 h-4" aria-hidden="true" />
              )}
              <span>
                {canExportCsv
                  ? 'Exportar CSV / Excel'
                  : dailyAdsRemaining > 0
                    ? 'Ver 1 anuncio · CSV'
                    : 'Exportar CSV (Pro)'}
              </span>
            </button>
          </div>
        </div>

        {/* Quarter Segmented Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {([
            { id: 'all', label: 'Todo el año' },
            { id: 'Q1', label: '1T (Ene–Mar)' },
            { id: 'Q2', label: '2T (Abr–Jun)' },
            { id: 'Q3', label: '3T (Jul–Sep)' },
            { id: 'Q4', label: '4T (Oct–Dic)' },
          ] as const).map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() => {
                setSelectedQuarter(q.id);
                setExportFeedback('');
              }}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                selectedQuarter === q.id
                  ? 'border-slate-900 bg-slate-900 text-white dark:border-emerald-600 dark:bg-emerald-700'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              {q.label}
            </button>
          ))}
        </div>

        {!isPro && (
          <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {csvUnlocked
                ? 'Exportación CSV / Excel desbloqueada por 24 horas.'
                : 'Desbloquea la exportación CSV / Excel por 24h viendo 1 anuncio corto o con el Plan Pro.'}
            </p>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!csvUnlocked && dailyAdsRemaining > 0 && (
                <button
                  type="button"
                  onClick={onWatchRewardedForCsv}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-xs font-semibold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Desbloquear 24h gratis</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenPro}
                className="min-h-[38px] px-2.5 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-400 inline-flex items-center gap-1 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Ver Plan Pro</span>
              </button>
            </div>
          </div>
        )}

        {exportFeedback && (
          <p
            role="status"
            className="text-xs font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl px-3 py-2"
          >
            {exportFeedback}
          </p>
        )}
      </section>

      {/* Period Fiscal KPIs */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Base Imponible</p>
          <p className="text-xl font-bold text-slate-900 dark:text-slate-50 tabular-nums mt-1">
            {formatMoney(summary.taxableBase, currency)}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {periodInvoices.length} {periodInvoices.length === 1 ? 'factura' : 'facturas'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {profile.taxName || 'IVA'} Repercutido
          </p>
          <p className="text-xl font-bold text-slate-900 dark:text-slate-50 tabular-nums mt-1">
            {formatMoney(summary.taxAmount, currency)}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            IRPF: {formatMoney(summary.irpfAmount, currency)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Facturado</p>
          <p className="text-xl font-bold text-emerald-800 dark:text-emerald-400 tabular-nums mt-1">
            {formatMoney(summary.totalBilled, currency)}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Cobrado: {formatMoney(summary.totalPaid, currency)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Pendiente de cobro</p>
          <p className="text-xl font-bold text-amber-700 dark:text-amber-400 tabular-nums mt-1">
            {formatMoney(summary.pendingPayment, currency)}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {periodQuotes.length} presupuestos en periodo
          </p>
        </div>
      </section>

      {/* Monthly Table */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
            Desglose mensual ({selectedYear})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <th className="py-2.5 px-4 font-semibold">Mes</th>
                <th className="py-2.5 px-3 text-right font-semibold">Facturas</th>
                <th className="py-2.5 px-3 text-right font-semibold">Base Imp.</th>
                <th className="py-2.5 px-3 text-right font-semibold">{profile.taxName || 'IVA'}</th>
                <th className="py-2.5 px-4 text-right font-semibold">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {summary.monthlyRows.map((row) => (
                <tr
                  key={row.monthIndex}
                  className={row.count === 0 ? 'text-slate-400 dark:text-slate-600' : 'text-slate-900 dark:text-slate-100'}
                >
                  <td className="py-2.5 px-4 font-medium">{row.monthName}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">{row.count}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums">
                    {formatMoney(row.base, currency)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums">
                    {formatMoney(row.tax, currency)}
                  </td>
                  <td className="py-2.5 px-4 text-right tabular-nums font-semibold">
                    {formatMoney(row.total, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Fiscal Disclaimer */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/50 p-4 flex items-start gap-3">
        <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          Aviso informativo: InvoPDF es una herramienta de generación y gestión de presupuestos y facturas en PDF y no sustituye asesoría fiscal, contable ni legal oficial. Consulta siempre con tu gestor o asesoría para la presentación de modelos tributarios.
        </p>
      </div>
    </div>
  );
}
