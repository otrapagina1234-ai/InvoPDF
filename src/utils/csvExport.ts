import type { DocumentRecord } from '../types';
import { calculateDocumentTotals, getStatusLabel, getTypeLabel } from './calculations';
import { triggerBlobDownload } from './pdfGenerator';

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (str.includes(';') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function formatExcelNumber(num: number): string {
  return num.toFixed(2).replace('.', ',');
}

export function exportAccountingCsv(
  documents: DocumentRecord[],
  yearLabel: string,
  quarterLabel: string
): string {
  const headers = [
    'Tipo',
    'Numero',
    'Fecha Emision',
    'Fecha Vencimiento',
    'Estado',
    'Cliente',
    'NIF/CIF Cliente',
    'Base Imponible',
    'Impuesto',
    'Tipo Impuesto %',
    'Cuota Impuesto',
    'IRPF %',
    'Retencion IRPF',
    'Total',
  ];

  const rows = documents.map((doc) => {
    const totals = calculateDocumentTotals(doc);
    return [
      getTypeLabel(doc.type),
      doc.number,
      doc.issueDate,
      doc.dueDate || '',
      getStatusLabel(doc.status, doc.type),
      doc.clientName,
      doc.clientTaxId || '',
      formatExcelNumber(totals.taxableBase),
      doc.taxName || 'IVA',
      formatExcelNumber(doc.taxRate),
      formatExcelNumber(totals.taxAmount),
      formatExcelNumber(doc.irpfRate),
      formatExcelNumber(totals.irpfAmount),
      formatExcelNumber(totals.total),
    ]
      .map(escapeCsvCell)
      .join(';');
  });

  const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const fileName = `InvoPDF_Gestoria_${yearLabel}_${quarterLabel}.csv`;
  triggerBlobDownload(blob, fileName);
  return fileName;
}
