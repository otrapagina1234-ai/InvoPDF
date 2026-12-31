export type AssetCategory =
  | 'logo'
  | 'banner'
  | 'phone'
  | 'tablet7'
  | 'tablet10'
  | 'pc';

export interface GeneratedStoreAsset {
  id: string;
  category: AssetCategory;
  title: string;
  dimensionsLabel: string;
  fileName: string;
  dataUrl: string;
}

const BRAND_BLUE = '#065F46';
const BRAND_BLUE_DARK = '#064E3B';
const SLATE_900 = '#0F172A';
const SLATE_600 = '#475569';
const SLATE_200 = '#E2E8F0';
const SLATE_50 = '#F8FAFC';

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawAppIconMark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  // Background tile matching chosen Propuesta 3: warm pale sage-alabaster (#EEF3F0)
  roundRectPath(ctx, x, y, size, size, size * 0.22);
  ctx.fillStyle = '#EEF3F0';
  ctx.fill();

  // Deep forest emerald document slab (#065F46)
  const docW = size * 0.49;
  const docH = size * 0.62;
  const docX = x + size * 0.23;
  const docY = y + size * 0.17;
  const fold = docW * 0.3;
  const r = size * 0.04;

  ctx.beginPath();
  ctx.moveTo(docX + r, docY);
  ctx.lineTo(docX + docW - fold, docY);
  ctx.lineTo(docX + docW, docY + fold);
  ctx.lineTo(docX + docW, docY + docH - r);
  ctx.quadraticCurveTo(docX + docW, docY + docH, docX + docW - r, docY + docH);
  ctx.lineTo(docX + r, docY + docH);
  ctx.quadraticCurveTo(docX, docY + docH, docX, docY + docH - r);
  ctx.lineTo(docX, docY + r);
  ctx.quadraticCurveTo(docX, docY, docX + r, docY);
  ctx.closePath();
  ctx.fillStyle = '#065F46';
  ctx.fill();

  // Bright mint folded corner (#34D399)
  ctx.beginPath();
  ctx.moveTo(docX + docW - fold, docY);
  ctx.lineTo(docX + docW - fold, docY + fold - r * 0.5);
  ctx.quadraticCurveTo(
    docX + docW - fold,
    docY + fold,
    docX + docW - fold + r * 0.5,
    docY + fold
  );
  ctx.lineTo(docX + docW, docY + fold);
  ctx.closePath();
  ctx.fillStyle = '#34D399';
  ctx.fill();

  // Three crisp warm ivory line-item grooves (#FAF9F5)
  ctx.fillStyle = '#FAF9F5';
  const barH = Math.max(4, docH * 0.045);
  roundRectPath(ctx, docX + docW * 0.16, docY + docH * 0.36, docW * 0.64, barH, barH / 2);
  ctx.fill();
  roundRectPath(ctx, docX + docW * 0.16, docY + docH * 0.5, docW * 0.64, barH, barH / 2);
  ctx.fill();
  roundRectPath(ctx, docX + docW * 0.16, docY + docH * 0.64, docW * 0.42, barH, barH / 2);
  ctx.fill();

  // Overlapping burnished gold circular total seal (#D97706)
  const badgeR = size * 0.155;
  const bx = docX + docW * 0.86;
  const by = docY + docH * 0.84;
  ctx.beginPath();
  ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
  ctx.fillStyle = '#D97706';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bx, by, badgeR * 0.78, 0, Math.PI * 2);
  ctx.lineWidth = Math.max(2, size * 0.015);
  ctx.strokeStyle = 'rgba(180, 83, 9, 0.55)';
  ctx.stroke();

  // Bold ivory "=" symbol inside seal
  ctx.fillStyle = '#FAF9F5';
  const eqW = badgeR * 0.82;
  const eqH = Math.max(3, badgeR * 0.2);
  const eqGap = badgeR * 0.2;
  roundRectPath(ctx, bx - eqW / 2, by - eqGap / 2 - eqH, eqW, eqH, eqH / 2);
  ctx.fill();
  roundRectPath(ctx, bx - eqW / 2, by + eqGap / 2, eqW, eqH, eqH / 2);
  ctx.fill();
}

export function generatePlayLogoAsset(): GeneratedStoreAsset {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#EEF3F0';
  ctx.fillRect(0, 0, 512, 512);
  drawAppIconMark(ctx, 0, 0, 512);

  return {
    id: 'logo_512',
    category: 'logo',
    title: 'Logotipo oficial InvoPDF (512×512)',
    dimensionsLabel: '512 × 512 px · PNG',
    fileName: 'InvoPDF_Logo_512x512.png',
    dataUrl: canvas.toDataURL('image/png'),
  };
}

export function generatePlayBannerAsset(): GeneratedStoreAsset {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 500;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 1024, 500);
  grad.addColorStop(0, '#0B1713');
  grad.addColorStop(0.6, '#064E3B');
  grad.addColorStop(1, BRAND_BLUE);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 500);

  // Subtle geometric accent rings
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(880, 250, 260, 0, Math.PI * 2);
  ctx.stroke();

  drawAppIconMark(ctx, 64, 90, 110);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 54px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('InvoPDF', 196, 150);

  ctx.fillStyle = '#D1FAE5';
  ctx.font = '500 26px "DM Sans", system-ui, sans-serif';
  ctx.fillText('Presupuestos y Facturas en PDF por WhatsApp', 196, 194);

  const pills = ['100% En tu móvil', 'PDF A4 Profesional', 'IVA / IRPF · Excel'];
  let px = 64;
  pills.forEach((label) => {
    ctx.font = '600 18px "DM Sans", system-ui, sans-serif';
    const tw = ctx.measureText(label).width + 32;
    roundRectPath(ctx, px, 278, tw, 44, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(label, px + 16, 306);
    px += tw + 14;
  });

  // Right miniature PDF card preview
  roundRectPath(ctx, 735, 68, 230, 364, 18);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.fillStyle = BRAND_BLUE;
  roundRectPath(ctx, 758, 94, 96, 28, 6);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('FACTURA', 773, 113);

  ctx.fillStyle = SLATE_900;
  ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Nº 2026-014', 758, 152);
  ctx.fillStyle = SLATE_600;
  ctx.font = '400 13px "DM Sans", sans-serif';
  ctx.fillText('Reformas Martínez S.L.', 758, 174);

  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = '#F1F5F9';
    roundRectPath(ctx, 758, 200 + i * 44, 184, 32, 6);
    ctx.fill();
    ctx.fillStyle = SLATE_900;
    ctx.font = '600 12px "DM Sans", sans-serif';
    ctx.fillText(`Concepto ${i + 1}`, 768, 220 + i * 44);
    ctx.fillText('350,00 €', 880, 220 + i * 44);
  }

  roundRectPath(ctx, 758, 355, 184, 48, 10);
  ctx.fillStyle = BRAND_BLUE;
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 17px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('TOTAL: 1.270,50 €', 776, 385);

  return {
    id: 'banner_1024x500',
    category: 'banner',
    title: 'Banner Gráfico de Funciones (1024×500)',
    dimensionsLabel: '1024 × 500 px · PNG',
    fileName: 'InvoPDF_Banner_1024x500.png',
    dataUrl: canvas.toDataURL('image/png'),
  };
}

interface ScreenScene {
  headline: string;
  subline: string;
  tabLabel: string;
  mode: 'list' | 'editor' | 'pdf' | 'accounting';
}

const SCENES: ScreenScene[] = [
  {
    headline: 'Presupuestos y Facturas en 30s',
    subline: 'Control total de cobros, estados y conversión en 1 toque',
    tabLabel: 'Historial',
    mode: 'list',
  },
  {
    headline: 'Cálculo en vivo de IVA e IRPF',
    subline: 'Añade clientes y tarifas frecuentes sin reescribir nada',
    tabLabel: 'Editor rápido',
    mode: 'editor',
  },
  {
    headline: 'PDF A4 directo por WhatsApp',
    subline: 'Con tu logotipo, IBAN, Bizum y mensaje resumen automático',
    tabLabel: 'PDF A4',
    mode: 'pdf',
  },
  {
    headline: 'Resumen trimestral para gestoría',
    subline: 'Totales fiscales claros y exportación directa a CSV / Excel',
    tabLabel: 'Gestoría',
    mode: 'accounting',
  },
];

function drawDeviceScreenContent(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  scene: ScreenScene,
  isWideDesktop: boolean
) {
  // Screen container
  roundRectPath(ctx, x, y, w, h, Math.min(28, w * 0.04));
  ctx.fillStyle = SLATE_50;
  ctx.fill();
  ctx.lineWidth = Math.max(2, w * 0.005);
  ctx.strokeStyle = '#CBD5E1';
  ctx.stroke();

  const pad = w * 0.05;
  const headerH = h * 0.085;

  // Top Header inside screen
  ctx.save();
  roundRectPath(ctx, x, y, w, headerH, Math.min(24, w * 0.04));
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.fillStyle = SLATE_900;
  const hFont = Math.round(w * (isWideDesktop ? 0.02 : 0.04));
  ctx.font = `700 ${hFont}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText('InvoPDF', x + pad, y + headerH * 0.62);

  // Header action pill
  const btnW = w * (isWideDesktop ? 0.16 : 0.32);
  const btnH = headerH * 0.56;
  roundRectPath(ctx, x + w - pad - btnW, y + headerH * 0.22, btnW, btnH, 10);
  ctx.fillStyle = BRAND_BLUE;
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `600 ${Math.round(hFont * 0.62)}px "DM Sans", sans-serif`;
  ctx.fillText('+ Nuevo', x + w - pad - btnW + btnW * 0.2, y + headerH * 0.58);
  ctx.restore();

  const bodyY = y + headerH + pad * 0.7;
  const bodyW = w - pad * 2;
  const bodyH = h - headerH - pad * 1.8;
  const baseFont = Math.round(w * (isWideDesktop ? 0.014 : 0.032));

  if (scene.mode === 'list') {
    // 2 or 4 KPI boxes
    const cols = isWideDesktop ? 4 : 2;
    const gap = pad * 0.45;
    const cardW = (bodyW - gap * (cols - 1)) / cols;
    const cardH = bodyH * 0.17;
    const kpis = [
      { l: 'Facturado mes', v: '3.480,00 €', c: SLATE_900 },
      { l: 'Cobrado mes', v: '2.920,00 €', c: BRAND_BLUE },
      { l: 'Presupuestos', v: '1.150,00 €', c: SLATE_900 },
      { l: 'Documentos', v: '12 emitidos', c: SLATE_900 },
    ];
    for (let i = 0; i < cols; i += 1) {
      const cx = x + pad + i * (cardW + gap);
      roundRectPath(ctx, cx, bodyY, cardW, cardH, 14);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = SLATE_200;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = SLATE_600;
      ctx.font = `500 ${Math.round(baseFont * 0.85)}px "DM Sans", sans-serif`;
      ctx.fillText(kpis[i].l, cx + cardW * 0.1, bodyY + cardH * 0.36);

      ctx.fillStyle = kpis[i].c;
      ctx.font = `700 ${Math.round(baseFont * 1.2)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(kpis[i].v, cx + cardW * 0.1, bodyY + cardH * 0.74);
    }

    // List rows
    const listY = bodyY + cardH + gap * 1.4;
    const rowH = bodyH * 0.18;
    const rows = [
      { n: 'Factura · 2026-014', c: 'Reformas Sol S.L.', a: '1.270,50 €', s: 'Cobrado' },
      { n: 'Presupuesto · P-2026-021', c: 'Carlos Mendoza', a: '680,00 €', s: 'Enviado' },
      { n: 'Factura · 2026-013', c: 'Clínica Dental Norte', a: '945,00 €', s: 'Cobrado' },
    ];
    rows.forEach((r, idx) => {
      const ry = listY + idx * (rowH + gap);
      roundRectPath(ctx, x + pad, ry, bodyW, rowH, 16);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = SLATE_200;
      ctx.stroke();

      ctx.fillStyle = BRAND_BLUE;
      ctx.font = `600 ${Math.round(baseFont * 0.8)}px "DM Sans", sans-serif`;
      ctx.fillText(`${r.n} · ${r.s}`, x + pad + 18, ry + rowH * 0.34);

      ctx.fillStyle = SLATE_900;
      ctx.font = `700 ${Math.round(baseFont * 1.05)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(r.c, x + pad + 18, ry + rowH * 0.7);

      ctx.font = `700 ${Math.round(baseFont * 1.05)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(r.a, x + pad + bodyW - baseFont * 6.5, ry + rowH * 0.56);
    });
  } else if (scene.mode === 'editor') {
    roundRectPath(ctx, x + pad, bodyY, bodyW, bodyH * 0.88, 18);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = SLATE_200;
    ctx.stroke();

    ctx.fillStyle = SLATE_900;
    ctx.font = `700 ${Math.round(baseFont * 1.1)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('Factura Nº 2026-015 · Juan García', x + pad + 24, bodyY + bodyH * 0.1);

    const lines = [
      ['Instalación eléctrica cuadro', '1 ud', '320,00 €'],
      ['Mano de obra técnica', '4 h', '180,00 €'],
      ['Material y cableado certificado', '1 lot', '95,00 €'],
    ];
    lines.forEach((ln, idx) => {
      const ly = bodyY + bodyH * (0.18 + idx * 0.15);
      roundRectPath(ctx, x + pad + 20, ly, bodyW - 40, bodyH * 0.12, 12);
      ctx.fillStyle = SLATE_50;
      ctx.fill();
      ctx.fillStyle = SLATE_900;
      ctx.font = `600 ${baseFont}px "DM Sans", sans-serif`;
      ctx.fillText(ln[0], x + pad + 34, ly + bodyH * 0.075);
      ctx.fillStyle = BRAND_BLUE;
      ctx.fillText(ln[2], x + pad + bodyW - baseFont * 6.2, ly + bodyH * 0.075);
    });

    roundRectPath(ctx, x + pad + 20, bodyY + bodyH * 0.68, bodyW - 40, bodyH * 0.14, 14);
    ctx.fillStyle = BRAND_BLUE;
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(baseFont * 1.15)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('Base 595,00 € + IVA 21% · TOTAL 719,95 €', x + pad + 38, bodyY + bodyH * 0.765);
  } else if (scene.mode === 'pdf') {
    // A4 White sheet inside screen
    const sheetW = isWideDesktop ? bodyW * 0.56 : bodyW * 0.92;
    const sheetX = x + (w - sheetW) / 2;
    roundRectPath(ctx, sheetX, bodyY, sheetW, bodyH * 0.78, 14);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.stroke();

    ctx.fillStyle = BRAND_BLUE;
    ctx.font = `700 ${Math.round(baseFont * 1.25)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('PRESUPUESTO P-2026-021', sheetX + 24, bodyY + bodyH * 0.1);

    ctx.fillStyle = SLATE_600;
    ctx.font = `500 ${Math.round(baseFont * 0.9)}px "DM Sans", sans-serif`;
    ctx.fillText('Mi Negocio Autónomo · NIF 12345678A', sheetX + 24, bodyY + bodyH * 0.17);
    ctx.fillText('IBAN: ES45 0049 1234 56 1234567890 · Bizum: 612345678', sheetX + 24, bodyY + bodyH * 0.23);

    roundRectPath(ctx, sheetX + 24, bodyY + bodyH * 0.3, sheetW - 48, bodyH * 0.07, 6);
    ctx.fillStyle = SLATE_900;
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `600 ${Math.round(baseFont * 0.85)}px "DM Sans", sans-serif`;
    ctx.fillText('CONCEPTO', sheetX + 36, bodyY + bodyH * 0.345);
    ctx.fillText('IMPORTE', sheetX + sheetW - baseFont * 6.8, bodyY + bodyH * 0.345);

    ctx.fillStyle = SLATE_900;
    ctx.font = `500 ${Math.round(baseFont * 0.9)}px "DM Sans", sans-serif`;
    ctx.fillText('Reforma integral baño y fontanería', sheetX + 32, bodyY + bodyH * 0.44);
    ctx.fillText('1.250,00 €', sheetX + sheetW - baseFont * 7, bodyY + bodyH * 0.44);

    roundRectPath(ctx, sheetX + 24, bodyY + bodyH * 0.61, sheetW - 48, bodyH * 0.11, 10);
    ctx.fillStyle = BRAND_BLUE;
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(baseFont * 1.1)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('TOTAL A4 PDF: 1.512,50 €', sheetX + 40, bodyY + bodyH * 0.68);

    // WhatsApp CTA below sheet
    roundRectPath(ctx, sheetX, bodyY + bodyH * 0.82, sheetW, bodyH * 0.11, 14);
    ctx.fillStyle = BRAND_BLUE;
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${baseFont}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('Enviar PDF directo por WhatsApp', sheetX + sheetW * 0.14, bodyY + bodyH * 0.89);
  } else {
    // Accounting view
    roundRectPath(ctx, x + pad, bodyY, bodyW, bodyH * 0.22, 16);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = SLATE_200;
    ctx.stroke();

    ctx.fillStyle = SLATE_900;
    ctx.font = `700 ${Math.round(baseFont * 1.1)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('Trimestre 4T · 2026 · Resumen Gestoría', x + pad + 22, bodyY + bodyH * 0.09);

    ctx.fillStyle = BRAND_BLUE;
    ctx.font = `700 ${Math.round(baseFont * 1.3)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('Base: 14.200,00 € · IVA: 2.982,00 €', x + pad + 22, bodyY + bodyH * 0.17);

    const months = ['Octubre', 'Noviembre', 'Diciembre'];
    months.forEach((m, idx) => {
      const my = bodyY + bodyH * (0.28 + idx * 0.16);
      roundRectPath(ctx, x + pad, my, bodyW, bodyH * 0.13, 12);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = SLATE_200;
      ctx.stroke();
      ctx.fillStyle = SLATE_900;
      ctx.font = `600 ${baseFont}px "DM Sans", sans-serif`;
      ctx.fillText(m, x + pad + 20, my + bodyH * 0.08);
      ctx.fillStyle = BRAND_BLUE;
      ctx.fillText(`${(4200 + idx * 650).toLocaleString('es-ES')},00 €`, x + pad + bodyW - baseFont * 7, my + bodyH * 0.08);
    });

    roundRectPath(ctx, x + pad, bodyY + bodyH * 0.78, bodyW, bodyH * 0.11, 14);
    ctx.fillStyle = BRAND_BLUE;
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${baseFont}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('Exportar CSV / Excel para Gestoría', x + pad + 24, bodyY + bodyH * 0.85);
  }
}

function renderStoreScreenshot(
  width: number,
  height: number,
  category: AssetCategory,
  dimLabel: string,
  sceneIndex: number
): GeneratedStoreAsset {
  const scene = SCENES[sceneIndex];
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Rich Cobalt & Slate Backdrop
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, '#0B1713');
  grad.addColorStop(0.45, '#064E3B');
  grad.addColorStop(1, BRAND_BLUE);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const isWide = width > height;

  if (isWide) {
    // PC 1920x1080 layout: headline top, wide app window below
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 52px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(scene.headline, 88, 106);

    ctx.fillStyle = '#D1FAE5';
    ctx.font = '500 28px "DM Sans", sans-serif';
    ctx.fillText(scene.subline, 88, 152);

    drawDeviceScreenContent(ctx, 88, 198, width - 176, height - 252, scene, true);
  } else {
    // Portrait Phone / Tablet 7" / Tablet 10"
    const titleSize = Math.round(width * 0.062);
    const subSize = Math.round(width * 0.032);
    const padX = width * 0.08;

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${titleSize}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(scene.headline, padX, height * 0.09);

    ctx.fillStyle = '#D1FAE5';
    ctx.font = `500 ${subSize}px "DM Sans", sans-serif`;
    ctx.fillText(scene.subline, padX, height * 0.13);

    const frameX = width * 0.075;
    const frameY = height * 0.175;
    const frameW = width * 0.85;
    const frameH = height * 0.775;

    // Outer device bezel
    roundRectPath(ctx, frameX - 12, frameY - 12, frameW + 24, frameH + 24, 38);
    ctx.fillStyle = '#020617';
    ctx.fill();

    drawDeviceScreenContent(ctx, frameX, frameY, frameW, frameH, scene, false);
  }

  const catPrefix =
    category === 'phone'
      ? 'Movil'
      : category === 'tablet7'
        ? 'Tablet7'
        : category === 'tablet10'
          ? 'Tablet10'
          : 'PC';

  return {
    id: `${category}_${sceneIndex + 1}`,
    category,
    title: `${catPrefix} #${sceneIndex + 1} — ${scene.tabLabel}`,
    dimensionsLabel: dimLabel,
    fileName: `InvoPDF_${catPrefix}_${sceneIndex + 1}_${width}x${height}.png`,
    dataUrl: canvas.toDataURL('image/png'),
  };
}

export function generateAssetsByCategory(category: AssetCategory): GeneratedStoreAsset[] {
  switch (category) {
    case 'logo':
      return [generatePlayLogoAsset()];
    case 'banner':
      return [generatePlayBannerAsset()];
    case 'phone':
      return SCENES.map((_, i) => renderStoreScreenshot(1080, 1920, 'phone', '1080 × 1920 px · PNG', i));
    case 'tablet7':
      return SCENES.map((_, i) => renderStoreScreenshot(1200, 1920, 'tablet7', '1200 × 1920 px · PNG', i));
    case 'tablet10':
      return SCENES.map((_, i) => renderStoreScreenshot(1600, 2560, 'tablet10', '1600 × 2560 px · PNG', i));
    case 'pc':
      return SCENES.map((_, i) => renderStoreScreenshot(1920, 1080, 'pc', '1920 × 1080 px · PNG', i));
  }
}

export async function generatePromoVideo26Seconds(
  onProgress: (secondsElapsed: number, totalSeconds: number) => void
): Promise<{ blob: Blob; url: string; fileName: string; durationSec: number }> {
  const width = 1280;
  const height = 720;
  const fps = 24;
  const totalSeconds = 26;
  const totalFrames = fps * totalSeconds;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const stream = canvas.captureStream(fps);
  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';

  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 3_000_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const completed = new Promise<Blob>((resolve) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType }));
    };
  });

  recorder.start(250);

  const slides = [
    {
      start: 0,
      end: 5,
      title: 'InvoPDF',
      sub: 'Presupuestos y Facturas en segundos desde tu móvil',
      sceneIndex: -1,
    },
    {
      start: 5,
      end: 10,
      title: '1. Crea y calcula IVA / IRPF al instante',
      sub: 'Clientes habituales y conceptos frecuentes en un toque',
      sceneIndex: 1,
    },
    {
      start: 10,
      end: 16,
      title: '2. Genera PDF A4 con tu logo e IBAN',
      sub: '100% en tu dispositivo, sin servidores ni suscripciones obligatorias',
      sceneIndex: 2,
    },
    {
      start: 16,
      end: 21,
      title: '3. Envía por WhatsApp y convierte a Factura',
      sub: 'Control de estados: Borrador, Enviado, Aceptado y Cobrado',
      sceneIndex: 0,
    },
    {
      start: 21,
      end: 26,
      title: '4. Resumen para Gestoría + 16 idiomas',
      sub: 'Descarga InvoPDF gratis en Google Play',
      sceneIndex: 3,
    },
  ];

  for (let frame = 0; frame <= totalFrames; frame += 1) {
    const tSec = frame / fps;
    const activeSlide =
      slides.find((s) => tSec >= s.start && tSec < s.end) || slides[slides.length - 1];
    const localProgress = Math.min(1, (tSec - activeSlide.start) / (activeSlide.end - activeSlide.start));

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#0B1713');
    grad.addColorStop(0.55, '#064E3B');
    grad.addColorStop(1, BRAND_BLUE);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    if (activeSlide.sceneIndex === -1) {
      const scalePulse = 0.94 + Math.sin(localProgress * Math.PI) * 0.08;
      const iconSize = 170 * scalePulse;
      drawAppIconMark(ctx, width / 2 - iconSize / 2, 130, iconSize);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 62px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(activeSlide.title, width / 2, 390);
      ctx.fillStyle = '#D1FAE5';
      ctx.font = '500 28px "DM Sans", sans-serif';
      ctx.fillText(activeSlide.sub, width / 2, 442);
      ctx.textAlign = 'left';
    } else {
      const slideOffset = (1 - Math.min(1, localProgress * 3.5)) * 28;
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 38px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(activeSlide.title, 70, 84 + slideOffset * 0.3);

      ctx.fillStyle = '#D1FAE5';
      ctx.font = '500 22px "DM Sans", sans-serif';
      ctx.fillText(activeSlide.sub, 70, 122 + slideOffset * 0.3);

      drawDeviceScreenContent(
        ctx,
        70,
        155 + slideOffset * 0.5,
        width - 140,
        height - 210,
        SCENES[activeSlide.sceneIndex],
        true
      );
    }

    // Subtle progress bar at bottom
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(0, height - 8, width, 8);
    ctx.fillStyle = '#6EE7B7';
    ctx.fillRect(0, height - 8, (tSec / totalSeconds) * width, 8);

    if (frame % fps === 0) {
      onProgress(Math.min(totalSeconds, Math.round(tSec)), totalSeconds);
    }

    await new Promise((r) => setTimeout(r, 1000 / fps));
  }

  recorder.stop();
  const blob = await completed;
  const url = URL.createObjectURL(blob);
  return {
    blob,
    url,
    fileName: 'InvoPDF_Promo_26s_1280x720.webm',
    durationSec: totalSeconds,
  };
}
