import { jsPDF } from 'jspdf';
import type { BusinessProfile, DocumentRecord } from '../types';
import {
  calculateDocumentTotals,
  formatMoney,
  formatShortDate,
  getTypeLabel,
  sanitizePhoneForWhatsApp,
} from './calculations';
import { isAndroidWebView } from './androidBridge';

export interface GeneratedPdfResult {
  blob: Blob;
  base64: string;
  fileName: string;
}

function sanitizeFileName(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

async function getImageDimensions(dataUrl: string): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.width || 1, height: img.height || 1 });
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

export async function generateDocumentPdf(
  docRecord: DocumentRecord,
  profile: BusinessProfile,
  isPro: boolean
): Promise<GeneratedPdfResult> {
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  const currency = profile.currencySymbol || '€';
  const totals = calculateDocumentTotals(docRecord);
  const typeLabel = getTypeLabel(docRecord.type).toUpperCase();
  const showWatermark = !isPro && !docRecord.hideWatermarkOnce;

  let cursorY = 18;

  // Top Header: Logo + Issuer Info (Left) & Document Box (Right)
  let logoBottomY = cursorY;
  if (profile.logoDataUrl) {
    try {
      const dims = await getImageDimensions(profile.logoDataUrl);
      const maxW = 36;
      const maxH = 22;
      let drawW = maxW;
      let drawH = maxH;
      if (dims) {
        const ratio = Math.min(maxW / dims.width, maxH / dims.height);
        drawW = dims.width * ratio;
        drawH = dims.height * ratio;
      }
      const format = profile.logoDataUrl.includes('image/png') ? 'PNG' : 'JPEG';
      pdf.addImage(profile.logoDataUrl, format, margin, cursorY, drawW, drawH);
      logoBottomY = cursorY + drawH + 4;
    } catch {
      logoBottomY = cursorY;
    }
  }

  // Right-side Document Title & Meta Card
  const boxW = 74;
  const boxX = pageWidth - margin - boxW;
  pdf.setFillColor(241, 245, 249); // slate-100
  pdf.roundedRect(boxX, cursorY, boxW, 32, 2.5, 2.5, 'F');

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(14);
  pdf.setTextColor(6, 95, 70); // emerald-800 Verde Esmeralda Bosque
  pdf.text(typeLabel, boxX + 5, cursorY + 8.5);

  pdf.setFontSize(10.5);
  pdf.setTextColor(15, 23, 42); // slate-900
  pdf.text(`Nº ${docRecord.number || '—'}`, boxX + 5, cursorY + 15.5);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.8);
  pdf.setTextColor(71, 85, 105); // slate-600
  pdf.text(`Fecha: ${formatShortDate(docRecord.issueDate)}`, boxX + 5, cursorY + 22);
  if (docRecord.dueDate) {
    const datePrefix = docRecord.type === 'quote' ? 'Válido hasta:' : 'Vencimiento:';
    pdf.text(`${datePrefix} ${formatShortDate(docRecord.dueDate)}`, boxX + 5, cursorY + 27.5);
  }

  // Left-side Issuer Details
  let leftY = logoBottomY;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(12);
  pdf.setTextColor(15, 23, 42);
  const issuerName = profile.businessName.trim() || 'Mi Negocio / Autónomo';
  const issuerNameLines = pdf.splitTextToSize(issuerName, contentWidth - boxW - 10) as string[];
  pdf.text(issuerNameLines, margin, leftY + 3);
  leftY += issuerNameLines.length * 5.2 + 2;

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.8);
  pdf.setTextColor(71, 85, 105);

  const issuerMeta: string[] = [];
  if (profile.taxId.trim()) issuerMeta.push(`NIF/CIF: ${profile.taxId.trim()}`);
  if (profile.address.trim()) issuerMeta.push(profile.address.trim());
  const contactLine = [profile.phone.trim(), profile.email.trim()].filter(Boolean).join(' · ');
  if (contactLine) issuerMeta.push(contactLine);

  for (const line of issuerMeta) {
    const wrapped = pdf.splitTextToSize(line, contentWidth - boxW - 10) as string[];
    pdf.text(wrapped, margin, leftY);
    leftY += wrapped.length * 4.2;
  }

  cursorY = Math.max(leftY + 6, cursorY + 38);

  // Hairline Divider
  pdf.setDrawColor(226, 232, 240);
  pdf.setLineWidth(0.35);
  pdf.line(margin, cursorY, pageWidth - margin, cursorY);
  cursorY += 7;

  // Client Block
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8.2);
  pdf.setTextColor(100, 116, 139);
  pdf.text('DATOS DEL CLIENTE', margin, cursorY);
  cursorY += 4.5;

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(10.5);
  pdf.setTextColor(15, 23, 42);
  pdf.text(docRecord.clientName.trim() || 'Cliente sin especificar', margin, cursorY);
  cursorY += 4.8;

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.8);
  pdf.setTextColor(71, 85, 105);
  const clientLines: string[] = [];
  if (docRecord.clientTaxId.trim()) clientLines.push(`NIF/CIF: ${docRecord.clientTaxId.trim()}`);
  if (docRecord.clientAddress.trim()) clientLines.push(docRecord.clientAddress.trim());
  const clientContact = [docRecord.clientPhone.trim(), docRecord.clientEmail.trim()].filter(Boolean).join(' · ');
  if (clientContact) clientLines.push(clientContact);

  for (const line of clientLines) {
    const wrapped = pdf.splitTextToSize(line, contentWidth) as string[];
    pdf.text(wrapped, margin, cursorY);
    cursorY += wrapped.length * 4.2;
  }

  if (docRecord.convertedFromNumber) {
    pdf.setFontSize(8.2);
    pdf.setTextColor(100, 116, 139);
    pdf.text(`Referencia presupuesto: ${docRecord.convertedFromNumber}`, margin, cursorY + 1);
    cursorY += 4.5;
  }

  cursorY += 6;

  // Items Table Header
  const colDescX = margin + 3;
  const colQtyX = margin + 108;
  const colPriceX = margin + 140;
  const colTotalX = pageWidth - margin - 3;

  const drawTableHeader = (y: number) => {
    pdf.setFillColor(15, 23, 42); // slate-900
    pdf.roundedRect(margin, y, contentWidth, 8.5, 1.5, 1.5, 'F');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.4);
    pdf.setTextColor(255, 255, 255);
    pdf.text('CONCEPTO / DESCRIPCIÓN', colDescX, y + 5.7);
    pdf.text('CANT.', colQtyX, y + 5.7, { align: 'right' });
    pdf.text('PRECIO', colPriceX, y + 5.7, { align: 'right' });
    pdf.text('IMPORTE', colTotalX, y + 5.7, { align: 'right' });
    return y + 10.5;
  };

  cursorY = drawTableHeader(cursorY);

  // Table Rows
  const items = docRecord.items.length > 0 ? docRecord.items : [{ id: 'empty', description: 'Sin conceptos añadidos', quantity: 0, unitPrice: 0 }];

  items.forEach((item, index) => {
    const descText = item.description.trim() || 'Concepto';
    const descLines = pdf.splitTextToSize(descText, 88) as string[];
    const rowHeight = Math.max(8, descLines.length * 4.4 + 3.5);

    if (cursorY + rowHeight > pageHeight - 58) {
      pdf.addPage();
      cursorY = 18;
      cursorY = drawTableHeader(cursorY);
    }

    if (index % 2 === 1) {
      pdf.setFillColor(248, 250, 252);
      pdf.rect(margin, cursorY - 1.5, contentWidth, rowHeight, 'F');
    }

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.setTextColor(15, 23, 42);
    pdf.text(descLines, colDescX, cursorY + 3.2);

    const lineTotal = (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
    pdf.text(String(item.quantity ?? 0), colQtyX, cursorY + 3.2, { align: 'right' });
    pdf.text(formatMoney(Number(item.unitPrice) || 0, currency), colPriceX, cursorY + 3.2, { align: 'right' });

    pdf.setFont('helvetica', 'bold');
    pdf.text(formatMoney(lineTotal, currency), colTotalX, cursorY + 3.2, { align: 'right' });

    pdf.setDrawColor(226, 232, 240);
    pdf.setLineWidth(0.2);
    pdf.line(margin, cursorY + rowHeight - 1.5, pageWidth - margin, cursorY + rowHeight - 1.5);

    cursorY += rowHeight;
  });

  cursorY += 6;

  // Ensure enough space for totals + payment + notes
  if (cursorY > pageHeight - 78) {
    pdf.addPage();
    cursorY = 20;
  }

  // Left: Payment details (IBAN / Bizum) | Right: Totals summary
  const summaryStartY = cursorY;
  let paymentY = summaryStartY;
  const hasPaymentInfo = Boolean(profile.iban.trim() || profile.bizum.trim());

  if (hasPaymentInfo) {
    pdf.setFillColor(248, 250, 252);
    pdf.setDrawColor(226, 232, 240);
    const paymentBoxHeight = (profile.iban.trim() ? 10 : 0) + (profile.bizum.trim() ? 7 : 0) + 12;
    pdf.roundedRect(margin, paymentY, 94, paymentBoxHeight, 2, 2, 'FD');

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.3);
    pdf.setTextColor(6, 95, 70); // emerald-800 Verde Esmeralda Bosque
    pdf.text('DATOS DE PAGO', margin + 4, paymentY + 6);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.5);
    pdf.setTextColor(51, 65, 85);
    let innerY = paymentY + 11.5;
    if (profile.iban.trim()) {
      const ibanLines = pdf.splitTextToSize(`IBAN: ${profile.iban.trim()}`, 86) as string[];
      pdf.text(ibanLines, margin + 4, innerY);
      innerY += ibanLines.length * 4.3;
    }
    if (profile.bizum.trim()) {
      pdf.text(`Bizum: ${profile.bizum.trim()}`, margin + 4, innerY);
      innerY += 5;
    }
    paymentY += paymentBoxHeight + 6;
  }

  // Right Totals Table
  const totLabelX = pageWidth - margin - 72;
  const totValX = pageWidth - margin - 3;
  let totY = summaryStartY + 4;

  const drawTotalRow = (label: string, value: string, bold = false) => {
    pdf.setFont('helvetica', bold ? 'bold' : 'normal');
    pdf.setFontSize(9.2);
    pdf.setTextColor(bold ? 15 : 71, bold ? 23 : 85, bold ? 42 : 105);
    pdf.text(label, totLabelX, totY);
    pdf.text(value, totValX, totY, { align: 'right' });
    totY += 5.8;
  };

  drawTotalRow('Subtotal', formatMoney(totals.subtotal, currency));
  if (totals.discountAmount > 0) {
    drawTotalRow(`Descuento (${docRecord.discountPercent}%)`, `-${formatMoney(totals.discountAmount, currency)}`);
  }
  drawTotalRow('Base Imponible', formatMoney(totals.taxableBase, currency), true);
  drawTotalRow(
    `${docRecord.taxName || 'IVA'} (${docRecord.taxRate}%)`,
    formatMoney(totals.taxAmount, currency)
  );
  if (docRecord.irpfRate !== 0) {
    drawTotalRow(
      `IRPF (${docRecord.irpfRate}%)`,
      formatMoney(totals.irpfAmount, currency)
    );
  }

  totY += 1.5;
  pdf.setFillColor(6, 95, 70); // emerald-800 Verde Esmeralda Bosque
  pdf.roundedRect(totLabelX - 4, totY - 4.8, 79, 10.5, 2, 2, 'F');
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11);
  pdf.setTextColor(255, 255, 255);
  pdf.text('TOTAL', totLabelX, totY + 2);
  pdf.text(formatMoney(totals.total, currency), totValX, totY + 2, { align: 'right' });

  cursorY = Math.max(paymentY, totY + 12);

  // Notes / Conditions
  if (docRecord.notes.trim()) {
    if (cursorY > pageHeight - 36) {
      pdf.addPage();
      cursorY = 20;
    }
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.2);
    pdf.setTextColor(100, 116, 139);
    pdf.text('OBSERVACIONES Y CONDICIONES', margin, cursorY);
    cursorY += 4.5;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.5);
    pdf.setTextColor(71, 85, 105);
    const noteLines = pdf.splitTextToSize(docRecord.notes.trim(), contentWidth) as string[];
    pdf.text(noteLines, margin, cursorY);
  }

  // Footer on every page
  const totalPages = pdf.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    pdf.setPage(p);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7.8);
    pdf.setTextColor(148, 163, 184);

    if (showWatermark) {
      pdf.text('Creado con InvoPDF', margin, pageHeight - 10);
    }
    if (totalPages > 1) {
      pdf.text(`Página ${p} de ${totalPages}`, pageWidth - margin, pageHeight - 10, { align: 'right' });
    }
  }

  const prefix = docRecord.type === 'quote' ? 'Presupuesto' : 'Factura';
  const safeNum = sanitizeFileName(docRecord.number || 'Documento');
  const safeClient = sanitizeFileName(docRecord.clientName || '');
  const fileName = safeClient ? `${prefix}_${safeNum}_${safeClient}.pdf` : `${prefix}_${safeNum}.pdf`;

  const blob = pdf.output('blob');
  const dataUri = pdf.output('datauristring');
  const base64 = dataUri.split(',')[1] || '';

  return { blob, base64, fileName };
}

export function buildWhatsAppSummaryMessage(
  docRecord: DocumentRecord,
  profile: BusinessProfile
): string {
  const totals = calculateDocumentTotals(docRecord);
  const currency = profile.currencySymbol || '€';
  const typeText = docRecord.type === 'quote' ? 'el presupuesto' : 'la factura';
  const clientGreeting = docRecord.clientName.trim() ? `Hola ${docRecord.clientName.trim()},` : 'Hola,';
  const lines = [
    `${clientGreeting} te envío ${typeText} *Nº ${docRecord.number}* con fecha ${formatShortDate(docRecord.issueDate)}.`,
    `Importe total: *${formatMoney(totals.total, currency)}* (${docRecord.taxName || 'IVA'} incluido).`,
  ];

  if (docRecord.type === 'invoice') {
    if (profile.iban.trim()) {
      lines.push(`IBAN para transferencia: ${profile.iban.trim()}`);
    }
    if (profile.bizum.trim()) {
      lines.push(`Bizum: ${profile.bizum.trim()}`);
    }
  } else if (docRecord.dueDate) {
    lines.push(`Válido hasta: ${formatShortDate(docRecord.dueDate)}.`);
  }

  if (profile.businessName.trim()) {
    lines.push(`Un saludo,\n${profile.businessName.trim()}`);
  } else {
    lines.push('¡Muchas gracias!');
  }

  return lines.join('\n');
}

export function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  setTimeout(() => {
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, 1500);
}

export function openExternalLinkSafe(url: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  setTimeout(() => {
    document.body.removeChild(link);
  }, 500);
}

export async function dispatchDocumentPdf(
  docRecord: DocumentRecord,
  profile: BusinessProfile,
  isPro: boolean,
  action: 'download' | 'share' | 'whatsapp'
): Promise<{ status: 'ok'; message: string }> {
  const { blob, base64, fileName } = await generateDocumentPdf(docRecord, profile, isPro);
  const summaryMessage = buildWhatsAppSummaryMessage(docRecord, profile);
  const waPhone = sanitizePhoneForWhatsApp(docRecord.clientPhone);

  if (action === 'download') {
    if (isAndroidWebView() && window.AndroidAds?.downloadPdfBase64) {
      window.AndroidAds.downloadPdfBase64(base64, fileName);
      return { status: 'ok', message: `PDF ${fileName} guardado en Descargas.` };
    }
    triggerBlobDownload(blob, fileName);
    return { status: 'ok', message: `PDF ${fileName} descargado.` };
  }

  if (action === 'share') {
    if (isAndroidWebView() && window.AndroidAds?.sharePdfBase64) {
      window.AndroidAds.sharePdfBase64(base64, fileName, summaryMessage, waPhone);
      return { status: 'ok', message: 'Abriendo selector para compartir PDF…' };
    }

    const pdfFile = new File([blob], fileName, { type: 'application/pdf' });
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [pdfFile] })
    ) {
      try {
        await navigator.share({
          title: `${getTypeLabel(docRecord.type)} ${docRecord.number}`,
          text: summaryMessage,
          files: [pdfFile],
        });
        return { status: 'ok', message: 'Documento compartido correctamente.' };
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          return { status: 'ok', message: 'Compartición cancelada.' };
        }
      }
    }

    // Fallback: download PDF
    triggerBlobDownload(blob, fileName);
    return {
      status: 'ok',
      message: 'Tu navegador no permite adjuntar archivos directamente; se ha descargado el PDF.',
    };
  }

  // action === 'whatsapp'
  if (isAndroidWebView() && window.AndroidAds?.sharePdfBase64) {
    window.AndroidAds.sharePdfBase64(base64, fileName, summaryMessage, waPhone);
    return { status: 'ok', message: 'Compartiendo PDF en WhatsApp…' };
  }

  // Try Web Share API first on mobile browsers so the PDF attaches directly to WhatsApp if user picks it,
  // or download + open wa.me directly with pre-filled message
  triggerBlobDownload(blob, fileName);
  const waUrl = waPhone
    ? `https://wa.me/${waPhone}?text=${encodeURIComponent(summaryMessage)}`
    : `https://wa.me/?text=${encodeURIComponent(summaryMessage)}`;

  if (isAndroidWebView() && window.AndroidAds?.openWhatsApp) {
    window.AndroidAds.openWhatsApp(waPhone, summaryMessage);
  } else {
    openExternalLinkSafe(waUrl);
  }

  return {
    status: 'ok',
    message: 'PDF descargado y WhatsApp abierto con el mensaje resumen listo para adjuntar el archivo.',
  };
}
