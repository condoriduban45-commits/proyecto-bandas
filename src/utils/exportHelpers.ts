import { Coreografia, EscenaCoreografia } from '../types';
import { formatFieldCoordinate } from './formationGenerators';
export function exportToExcelCSV(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number>>
) {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvLines = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ];
  // Add UTF-8 BOM so Excel opens Spanish characters cleanly
  const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
export function exportJSONFile(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
export function exportPrintablePDFReport(options: {
  title: string;
  subtitle: string;
  bandName?: string;
  headers: string[];
  rows: Array<Array<string | number>>;
  summaryItems?: Array<{ label: string; value: string | number }>;
}) {
  const htmlContent = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>${options.title} - MARCHCORE</title>
  <style>
    * { box-sizing: border-box; font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
    body { margin: 0; padding: 32px; color: #0f172a; background: #ffffff; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #0A1628; padding-bottom:16px; margin-bottom: 24px; }
    .brand { font-size: 12px; font-weight: 800; letter-spacing: 0.12em; color: #0284C7; text-transform: uppercase; }
    h1 { margin: 4px 0 6px 0; font-size: 24px; color: #0A1628; }
    .sub { margin: 0; font-size: 13px; color: #475569; }
    .meta { text-align: right; font-size: 12px; color: #475569; }
    .summary { display: flex; gap: 14px; flex-wrap: wrap; margin-bottom: 22px; }
    .card { background: #F8FAFC; border: 1px solid #CBD5E1; border-left: 4px solid #0EA5E9; border-radius: 8px; padding: 10px 16px;min-width: 140px; }
    .card-label { font-size: 11px; color: #64748B; text-transform: uppercase; font-weight: 600; }
    .card-val { font-size: 18px; font-weight: 800; color: #0A1628; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th { background: #0A1628; color: #FFFFFF; text-align: left; padding: 10px 12px; font-weight: 700; text-transform: uppercase; font-size:11px; letter-spacing: 0.04em; }
    td { padding: 9px 12px; border-bottom: 1px solid #E2E8F0; color: #1E293B; }
    tr:nth-child(even) td { background: #F8FAFC; }
    .footer { margin-top: 28px; padding-top: 12px; border-top: 1px solid #CBD5E1; display: flex; justify-content: space-between; font-size:11px; color: #64748B; }
    .toolbar { margin-bottom: 20px; padding: 12px 16px; background: #0A1628; color: white; border-radius: 8px; display: flex;justify-content: space-between; align-items: center; }
    .btn { background: #0EA5E9; color: white; border: none; padding: 8px 16px; border-radius: 6px; font-weight: 700; cursor: pointer; }
    @media print { .toolbar { display: none !important; } body { padding: 12px; } }
  </style>
</head>
<body>
  <div class="toolbar">
    <span>Vista Oficial de Documento PDF — <strong>${options.title}</strong></span>
    <button class="btn" onclick="window.print()">Imprimir / Guardar como PDF</button>
  </div>
  <div class="header">
    <div>
      <div class="brand">MARCHCORE • DOCUMENTO OFICIAL</div>
      <h1>${options.title}</h1>
      <p class="sub">${options.subtitle}</p>
    </div>
    <div class="meta">
      <div><strong>Banda:</strong> ${options.bandName || 'Todas las Bandas'}</div>
      <div><strong>Fecha de emisión:</strong> ${new Date().toLocaleDateString('es-ES')}</div>
      <div><strong>Registros:</strong> ${options.rows.length}</div>
    </div>
  </div>
  ${
    options.summaryItems && options.summaryItems.length > 0
      ? `<div class="summary">${options.summaryItems
          .map(
            (s) =>
              `<div class="card"><div class="card-label">${s.label}</div><div class="card-val">${s.value}</div></div>`
          )
          .join('')}</div>`
      : ''
  }
  <table>
    <thead>
      <tr>${options.headers.map((h) => `<th>${h}</th>`).join('')}</tr>
    </thead>
    <tbody>
      ${options.rows
        .map((r) => `<tr>${r.map((c) => `<td>${c ?? ''}</td>`).join('')}</tr>`)
        .join('')}
    </tbody>
  </table>
  <div class="footer">
    <span>Generado por MARCHCORE v2.4</span>
    <span>Firma del Director / Instructor Responsable: ___________________________</span>
  </div>
</body>
</html>`;
  const win = window.open('', '_blank', 'width=1024,height=768');
  if (win) {
    win.document.open();
    win.document.write(htmlContent);
    win.document.close();
    setTimeout(() => {
      try {
        win.focus();
        win.print();
      } catch {
        // Fallback if print dialog is deferred
      }
    }, 350);
  } else {
    // Fallback download as HTML/PDF-ready document if popup blocked
    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${options.title.toLowerCase().replace(/\s+/g, '_')}_reporte.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}
export function exportDrillSceneToPNG(
  coreografia: Coreografia,
  escena: EscenaCoreografia,
  bandName: string
) {
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 960;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  // Background Navy Header & Frame
  ctx.fillStyle = '#060D1A';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  // Header Banner
  ctx.fillStyle = '#0A1628';
  ctx.fillRect(40, 24, 1520, 84);
  ctx.strokeStyle = '#0EA5E9';
  ctx.lineWidth = 2;
  ctx.strokeRect(40, 24, 1520, 84);
  ctx.fillStyle = '#38BDF8';
  ctx.font = 'bold 16px Inter, sans-serif';
  ctx.fillText('MARCHCORE • HOJA DE FORMACIÓN (DRILL CHART)', 64, 54);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 26px Inter, sans-serif';
  ctx.fillText(`${coreografia.nombre} — ${escena.nombre}`, 64, 88);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '16px Inter, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(
    `${bandName} | Conteos: ${escena.conteos} | Compases: ${escena.compasInicio}-${escena.compasFin} | Tempo: ${coreografia.bpm} BPM`,
    1536,
    62
  );
  ctx.fillText(`Integrantes en campo: ${escena.posiciones.length} | Campo: ${coreografia.tipoCampo.toUpperCase()}`, 1536, 88);
  ctx.textAlign = 'left';
  // Field Box
  const fx = 80;
  const fy = 132;
  const fw = 1440;
  const fh = 740;
  ctx.fillStyle = '#0B281E';
  ctx.fillRect(fx, fy, fw, fh);
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 3;
  ctx.strokeRect(fx, fy, fw, fh);
  // Grid lines (every 5% = 5 yards)
  for (let i = 5; i < 100; i += 5) {
    const lx = fx + (i / 100) * fw;
    ctx.strokeStyle = i === 50 ? 'rgba(56, 189, 248, 0.7)' : i % 10 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.12)';
    ctx.lineWidth = i === 50 ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(lx, fy);
    ctx.lineTo(lx, fy + fh);
    ctx.stroke();
    if (i % 10 === 0) {
      const yardNum = 50 - Math.abs(50 - i);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(yardNum), lx, fy + 34);
      ctx.fillText(String(yardNum), lx, fy + fh - 16);
    }
  }
  // Hash marks at y=35% and y=65%
  [0.35, 0.65].forEach((hy) => {
    const ly = fy + hy * fh;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.setLineDash([10, 10]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fx, ly);
    ctx.lineTo(fx + fw, ly);
    ctx.stroke();
    ctx.setLineDash([]);
  });
  // Draw members
  escena.posiciones.forEach((pos) => {
    const px = fx + (pos.x / 100) * fw;
    const py = fy + (pos.y / 100) * fh;
    ctx.beginPath();
    ctx.arc(px, py, 16, 0, Math.PI * 2);
    ctx.fillStyle = pos.color || '#38BDF8';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
    ctx.fillStyle = '#060D1A';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pos.numero, px, py);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '11px Inter, sans-serif';
    ctx.fillText(pos.nombre.split(' ')[0], px, py + 25);
  });
  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#38BDF8';
  ctx.font = 'bold 14px Inter, sans-serif';
  ctx.fillText('▼ FRENTE / PALCO PRINCIPAL DEL DIRECTOR (YARDA 50) ▼', fx + fw / 2, fy + fh + 32);
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `${coreografia.nombre.toLowerCase().replace(/\s+/g, '_')}_${escena.nombre.toLowerCase().replace(/\s+/g, '_')}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
export function exportChoreographyCoordinateSheetPDF(
  coreografia: Coreografia,
  bandName: string
) {
  const rows: Array<Array<string | number>> = [];
  coreografia.escenas.forEach((esc) => {
    esc.posiciones.forEach((pos) => {
      const coord = formatFieldCoordinate(pos.x, pos.y);
      rows.push([
        `Escena ${esc.orden}: ${esc.nombre}`,
        `${esc.conteos} (${esc.compasInicio}-${esc.compasFin})`,
        pos.numero,
        pos.nombre,
        pos.instrumento,
        pos.seccion,
        coord.horizontalLabel,
        coord.verticalLabel,
      ]);
    });
  });
  exportPrintablePDFReport({
    title: `Libro de Coordenadas — ${coreografia.nombre}`,
    subtitle: `Planilla técnica de posiciones y desplazamientos por escena (${coreografia.bpm} BPM • Compás ${coreografia.compas})`,
    bandName,
    headers: [
      'Escena',
      'Conteos / Compases',
      'Código',
      'Integrante',
      'Instrumento',
      'Sección',
      'Coordenada Horizontal (Yardas)',
      'Coordenada Vertical (Hash)',
    ],
    rows,
    summaryItems: [
      { label: 'Total Escenas', value: coreografia.escenas.length },
      { label: 'Integrantes en Campo', value: coreografia.escenas[0]?.posiciones.length || 0 },
      { label: 'Tempo', value: `${coreografia.bpm} BPM` },
      { label: 'Tipo de Campo', value: coreografia.tipoCampo.toUpperCase() },
    ],
  });
}
