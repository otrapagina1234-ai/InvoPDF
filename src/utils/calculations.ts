import type { DocumentRecord, DocumentStatus, DocumentType } from '../types';

export interface DocumentTotals {
  subtotal: number;
  discountAmount: number;
  taxableBase: number;
  taxAmount: number;
  irpfAmount: number;
  total: number;
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateDocumentTotals(doc: Pick<DocumentRecord, 'items' | 'discountPercent' | 'taxRate' | 'irpfRate'>): DocumentTotals {
  const subtotal = roundCurrency(
    doc.items.reduce((sum, item) => {
      const qty = Number.isFinite(item.quantity) ? Math.max(0, item.quantity) : 0;
      const price = Number.isFinite(item.unitPrice) ? Math.max(0, item.unitPrice) : 0;
      return sum + qty * price;
    }, 0)
  );

  const discountPct = Number.isFinite(doc.discountPercent)
    ? Math.min(100, Math.max(0, doc.discountPercent))
    : 0;

  const discountAmount = roundCurrency(subtotal * (discountPct / 100));
  const taxableBase = roundCurrency(Math.max(0, subtotal - discountAmount));
  const taxRate = Number.isFinite(doc.taxRate) ? doc.taxRate : 0;
  const irpfRate = Number.isFinite(doc.irpfRate) ? doc.irpfRate : 0;

  const taxAmount = roundCurrency(taxableBase * (taxRate / 100));
  // irpfRate is stored as 0, -7, -15 (negative deduction), handle gracefully if someone enters positive too
  const normalizedIrpf = irpfRate > 0 ? -irpfRate : irpfRate;
  const irpfAmount = roundCurrency(taxableBase * (normalizedIrpf / 100));

  const total = roundCurrency(taxableBase + taxAmount + irpfAmount);

  return {
    subtotal,
    discountAmount,
    taxableBase,
    taxAmount,
    irpfAmount,
    total,
  };
}

export function formatMoney(amount: number, currencySymbol = '€'): string {
  const formatted = new Intl.NumberFormat('es-ES', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

  if (currencySymbol === '€') {
    return `${formatted} €`;
  }
  return `${currencySymbol} ${formatted}`;
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return '—';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function addDaysISO(dateStr: string, days: number): string {
  const base = dateStr ? new Date(`${dateStr}T12:00:00`) : new Date();
  base.setDate(base.getDate() + days);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const d = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getNextDocumentNumber(docs: DocumentRecord[], type: DocumentType): string {
  const year = new Date().getFullYear();
  const prefix = type === 'quote' ? `P-${year}-` : `${year}-`;
  const matching = docs.filter((d) => d.type === type);

  let maxSeq = 0;
  for (const doc of matching) {
    const num = doc.number.trim();
    // Match trailing number after '-' or full digits
    const match = num.match(/(\d+)$/);
    if (match) {
      // Only consider if it contains current year or has same prefix
      if (num.startsWith(prefix) || num.includes(String(year))) {
        const parsed = parseInt(match[1], 10);
        if (!Number.isNaN(parsed) && parsed > maxSeq) {
          maxSeq = parsed;
        }
      }
    }
  }

  const nextSeq = String(maxSeq + 1).padStart(3, '0');
  return `${prefix}${nextSeq}`;
}

export function getStatusLabel(status: DocumentStatus, type: DocumentType): string {
  switch (status) {
    case 'draft':
      return 'Borrador';
    case 'sent':
      return 'Enviado';
    case 'accepted':
      return type === 'quote' ? 'Aceptado' : 'Emitida';
    case 'paid':
      return 'Cobrado';
  }
}

export function getTypeLabel(type: DocumentType): string {
  return type === 'quote' ? 'Presupuesto' : 'Factura';
}

export function sanitizePhoneForWhatsApp(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('+')) {
    return cleaned.slice(1);
  }
  // If 9-digit Spanish mobile number without prefix, prepend 34
  if (cleaned.length === 9 && (cleaned.startsWith('6') || cleaned.startsWith('7') || cleaned.startsWith('9'))) {
    return `34${cleaned}`;
  }
  return cleaned;
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}
