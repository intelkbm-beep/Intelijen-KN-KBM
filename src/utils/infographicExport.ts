import { jsPDF } from 'jspdf';
import { ProgressRecord, ProjectSummary } from '../types/pps';
import {
  classifyDeviation,
  formatDateID,
  formatRupiah,
  getSeverityColorClasses,
} from './deviation';

export interface InfographicExportOptions {
  totalProjects: number;
  totalContractValue: number;
  inProgressCount: number;
  completedCount: number;
  activeProject: ProjectSummary | null;
  allProjects: ProjectSummary[];
  logoUrl: string;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function renderDashboardInfographicCanvas(
  options: InfographicExportOptions
): Promise<HTMLCanvasElement> {
  const {
    totalProjects,
    totalContractValue,
    inProgressCount,
    completedCount,
    activeProject,
    allProjects,
    logoUrl,
  } = options;

  const W = 1600;
  const projectRowsCount = Math.min(allProjects.length, 8);
  const H = 1580 + projectRowsCount * 54;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // 1. Background Canvas
  ctx.fillStyle = '#070B12';
  ctx.fillRect(0, 0, W, H);

  // Subtle tactical grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.045)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx < W; gx += 48) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = 0; gy < H; gy += 48) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  // Top Header Card
  const padX = 56;
  const contentW = W - padX * 2;

  drawRoundedRect(ctx, padX, 44, contentW, 132, 18);
  ctx.fillStyle = '#0D1422';
  ctx.fill();
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Gold accent top bar inside header
  drawRoundedRect(ctx, padX, 44, contentW, 5, 3);
  ctx.fillStyle = '#D4AF37';
  ctx.fill();

  // Draw Logo
  const logoImg = await loadImage(logoUrl);
  if (logoImg) {
    ctx.drawImage(logoImg, padX + 28, 66, 88, 88);
  } else {
    ctx.beginPath();
    ctx.arc(padX + 72, 110, 40, 0, Math.PI * 2);
    ctx.fillStyle = '#064E3B';
    ctx.fill();
    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // Header Titles (3 lines as requested)
  ctx.fillStyle = '#FCD34D';
  ctx.font = '700 17px "Outfit", "Plus Jakarta Sans", sans-serif';
  ctx.fillText('KEJAKSAAN NEGERI KEBUMEN', padX + 136, 84);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 28px "Outfit", "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Portal Monitoring Intelijen', padX + 136, 118);

  ctx.fillStyle = '#34D399';
  ctx.font = '600 17px "Outfit", "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Pengamanan Proyek Strategis', padX + 136, 145);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
  const dateNow = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date());
  ctx.textAlign = 'right';
  ctx.fillText(`Dicetak: ${dateNow} WIB`, padX + contentW - 28, 154);
  ctx.textAlign = 'left';

  // 2. Four KPI Summary Cards
  const kpiY = 204;
  const kpiGap = 24;
  const kpiW = (contentW - kpiGap * 3) / 4;
  const kpiH = 148;

  const exactContractStr = formatRupiah(totalContractValue);

  const kpis = [
    {
      label: 'JUMLAH PROYEK',
      value: String(totalProjects),
      sub: 'Proyek Strategis Terdaftar',
      color: '#38BDF8',
    },
    {
      label: 'AKUMULASI NILAI KONTRAK',
      value: exactContractStr,
      sub: 'Nilai Real Kontrak (Rp)',
      color: '#FBBF24',
    },
    {
      label: 'DALAM PROGRES PEKERJAAN',
      value: String(inProgressCount),
      sub: 'Pengamanan PPS Aktif',
      color: '#10B981',
    },
    {
      label: 'JUMLAH PROYEK SELESAI',
      value: String(completedCount),
      sub: 'Tuntas / Serah Terima',
      color: '#2DD4BF',
    },
  ];

  kpis.forEach((k, idx) => {
    const kx = padX + idx * (kpiW + kpiGap);
    drawRoundedRect(ctx, kx, kpiY, kpiW, kpiH, 16);
    ctx.fillStyle = '#0D1422';
    ctx.fill();
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(k.label, kx + 24, kpiY + 34);

    ctx.fillStyle = k.color;
    let fontSize = 34;
    ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`;
    const maxValWidth = kpiW - 48;
    while (ctx.measureText(k.value).width > maxValWidth && fontSize > 16) {
      fontSize -= 2;
      ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`;
    }
    ctx.fillText(k.value, kx + 24, kpiY + 86);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(k.sub, kx + 24, kpiY + 122);
  });

  // 3. Active Project Detail & Chartline Box
  const chartBoxY = 380;
  const chartBoxH = 740;
  drawRoundedRect(ctx, padX, chartBoxY, contentW, chartBoxH, 18);
  ctx.fillStyle = '#0D1422';
  ctx.fill();
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  if (activeProject) {
    const sortedRecords: ProgressRecord[] = [...activeProject.records].sort(
      (a, b) => a.mingguKe - b.mingguKe
    );
    const latest = sortedRecords[sortedRecords.length - 1];
    const devCls = classifyDeviation(latest.deviasi);
    const devColor = getSeverityColorClasses(devCls.severity);

    // Project Title & Metadata
    ctx.fillStyle = '#10B981';
    ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      `ANALISIS KURVA PROGRES MINGGUAN · NO. KONTRAK: ${activeProject.nomorKontrak}`,
      padX + 28,
      chartBoxY + 38
    );

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 24px "Outfit", "Plus Jakarta Sans", sans-serif';
    const titleLines = wrapText(ctx, activeProject.namaProyek, contentW - 360);
    ctx.fillText(titleLines[0] || activeProject.namaProyek, padX + 28, chartBoxY + 72);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      `Penanggung Jawab: ${activeProject.penanggungJawab}   ·   Pengawas: ${activeProject.konsultanPengawas}   ·   Nilai: ${formatRupiah(activeProject.nilaiKontrak)}`,
      padX + 28,
      chartBoxY + 102
    );

    // Legend on Top Right
    const legendItems = [
      { label: '% Rencana', color: '#38BDF8', dashed: true },
      { label: '% Realisasi', color: '#10B981', dashed: false },
      { label: '% Deviasi', color: '#F59E0B', dashed: false },
    ];
    let lx = padX + contentW - 390;
    const ly = chartBoxY + 60;
    legendItems.forEach((item) => {
      ctx.save();
      ctx.strokeStyle = item.color;
      ctx.lineWidth = 4;
      if (item.dashed) ctx.setLineDash([7, 4]);
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + 26, ly);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#E2E8F0';
      ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(item.label, lx + 34, ly + 5);
      lx += 128;
    });

    // Inner Chart Frame
    const cX = padX + 28;
    const cY = chartBoxY + 126;
    const cW = contentW - 56;
    const cH = 400;

    drawRoundedRect(ctx, cX, cY, cW, cH, 12);
    ctx.fillStyle = '#080D16';
    ctx.fill();
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Compute Y scale
    const allVals: number[] = [0, 100];
    sortedRecords.forEach((r) => {
      allVals.push(r.rencanaKerja, r.realisasiKinerja, r.deviasi);
    });
    const minV = Math.min(...allVals);
    const maxV = Math.max(...allVals);
    const yMin = minV < 0 ? Math.floor(minV / 10) * 10 - 10 : 0;
    const yMax = maxV > 100 ? Math.ceil(maxV / 10) * 10 : 100;
    const step = yMax - yMin > 120 ? 25 : 20;
    const yTicks: number[] = [];
    for (let t = yMin; t <= yMax; t += step) yTicks.push(t);
    if (!yTicks.includes(0)) yTicks.push(0);
    if (!yTicks.includes(100) && yMax >= 100) yTicks.push(100);
    yTicks.sort((a, b) => a - b);

    const pLeft = cX + 70;
    const pRight = cX + cW - 44;
    const pTop = cY + 34;
    const pBottom = cY + cH - 56;
    const pW = pRight - pLeft;
    const pH = pBottom - pTop;

    const getX = (i: number) =>
      sortedRecords.length <= 1 ? pLeft + pW / 2 : pLeft + (i / (sortedRecords.length - 1)) * pW;
    const getY = (val: number) => pTop + pH - ((val - yMin) / (yMax - yMin || 1)) * pH;

    // Gridlines
    yTicks.forEach((t) => {
      const yy = getY(t);
      ctx.save();
      ctx.strokeStyle = t === 0 ? '#475569' : '#1E293B';
      ctx.lineWidth = t === 0 ? 1.8 : 1;
      if (t === 0) ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(pLeft, yy);
      ctx.lineTo(pRight, yy);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`${t}%`, pLeft - 12, yy + 4);
    });
    ctx.textAlign = 'left';

    // Realisasi area fill
    if (sortedRecords.length > 0) {
      const grad = ctx.createLinearGradient(0, pTop, 0, pBottom);
      grad.addColorStop(0, 'rgba(16, 185, 129, 0.22)');
      grad.addColorStop(1, 'rgba(16, 185, 129, 0.0)');
      ctx.beginPath();
      sortedRecords.forEach((r, idx) => {
        const px = getX(idx);
        const py = getY(r.realisasiKinerja);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.lineTo(getX(sortedRecords.length - 1), getY(0));
      ctx.lineTo(getX(0), getY(0));
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
    }

    // Helper to draw a series line
    const drawSeries = (
      extractor: (r: ProgressRecord) => number,
      color: string,
      width: number,
      dashed: boolean
    ) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      if (dashed) ctx.setLineDash([8, 6]);
      ctx.beginPath();
      sortedRecords.forEach((r, idx) => {
        const px = getX(idx);
        const py = getY(extractor(r));
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();
    };

    drawSeries((r) => r.rencanaKerja, '#38BDF8', 3.2, true);
    drawSeries((r) => r.realisasiKinerja, '#10B981', 3.8, false);
    drawSeries((r) => r.deviasi, '#F59E0B', 3.0, false);

    // Draw nodes & X-axis week labels
    sortedRecords.forEach((r, idx) => {
      const cx = getX(idx);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = '600 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`M-${r.mingguKe}`, cx, pBottom + 24);

      ctx.fillStyle = '#64748B';
      ctx.font = '400 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(r.tanggalSelesaiProgres.slice(5), cx, pBottom + 40);

      // Rencana node
      ctx.beginPath();
      ctx.arc(cx, getY(r.rencanaKerja), 5, 0, Math.PI * 2);
      ctx.fillStyle = '#080D16';
      ctx.fill();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Realisasi node
      ctx.beginPath();
      ctx.arc(cx, getY(r.realisasiKinerja), 5.5, 0, Math.PI * 2);
      ctx.fillStyle = '#10B981';
      ctx.fill();
      ctx.strokeStyle = '#080D16';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Deviasi node
      ctx.beginPath();
      ctx.arc(cx, getY(r.deviasi), 5, 0, Math.PI * 2);
      ctx.fillStyle = r.deviasi >= 0 ? '#10B981' : r.deviasi >= -10 ? '#F59E0B' : '#F43F5E';
      ctx.fill();
      ctx.strokeStyle = '#080D16';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Show numeric values on last point
      if (idx === sortedRecords.length - 1) {
        ctx.textAlign = 'right';
        ctx.font = '700 12px "JetBrains Mono", monospace';
        ctx.fillStyle = '#38BDF8';
        ctx.fillText(`${r.rencanaKerja.toFixed(1)}%`, cx - 10, getY(r.rencanaKerja) - 10);
        ctx.fillStyle = '#10B981';
        ctx.fillText(`${r.realisasiKinerja.toFixed(1)}%`, cx - 10, getY(r.realisasiKinerja) + 18);
        ctx.fillStyle = '#FBBF24';
        ctx.fillText(
          `${r.deviasi > 0 ? '+' : ''}${r.deviasi.toFixed(1)}%`,
          cx - 10,
          getY(r.deviasi) - 10
        );
      }
    });
    ctx.textAlign = 'left';

    // Status Deviasi Terkini Box inside ChartBox
    const statusY = cY + cH + 22;
    const statusH = 166;
    drawRoundedRect(ctx, cX, statusY, cW, statusH, 12);
    ctx.fillStyle = '#0A101B';
    ctx.fill();
    ctx.strokeStyle = devColor.accent;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = devColor.accent;
    ctx.font = '700 15px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      `STATUS DEVIASI TERKINI (MINGGU KE-${latest.mingguKe}): ${devCls.statusLabel.toUpperCase()} (${latest.deviasi > 0 ? '+' : ''}${latest.deviasi.toFixed(2)}%)`,
      cX + 24,
      statusY + 34
    );

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      `Rencana: ${latest.rencanaKerja.toFixed(2)}%   |   Realisasi: ${latest.realisasiKinerja.toFixed(2)}%   |   Rentang Klasifikasi: ${devCls.rangeLabel}   |   Status: ${latest.statusPekerjaan}`,
      cX + 24,
      statusY + 62
    );

    ctx.fillStyle = '#94A3B8';
    ctx.font = '400 13.5px "Plus Jakarta Sans", sans-serif';
    const descLines = wrapText(ctx, `Analisis: ${devCls.description}`, cW - 48);
    ctx.fillText(descLines[0] || '', cX + 24, statusY + 94);

    const kendalaStr = `Kendala (${latest.kendalaKategori}): ${latest.kendalaUraian.join(' · ')}`;
    const kendalaLines = wrapText(ctx, kendalaStr, cW - 48);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillText(kendalaLines[0] || '', cX + 24, statusY + 124);
    if (kendalaLines[1]) {
      ctx.fillText(kendalaLines[1], cX + 24, statusY + 144);
    }
  }

  // 4. Portfolio Summary Table of All Strategic Projects
  const tableBoxY = chartBoxY + chartBoxH + 28;
  const tableBoxH = 128 + projectRowsCount * 54;
  drawRoundedRect(ctx, padX, tableBoxY, contentW, tableBoxH, 18);
  ctx.fillStyle = '#0D1422';
  ctx.fill();
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 18px "Outfit", "Plus Jakarta Sans", sans-serif';
  ctx.fillText('REKAPITULASI PROYEK STRATEGIS (PPS) TERDAFTAR', padX + 28, tableBoxY + 40);

  // Table Headers
  const thY = tableBoxY + 76;
  ctx.fillStyle = '#080D16';
  ctx.fillRect(padX + 24, thY - 22, contentW - 48, 34);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('NAMA PROYEK & NO. KONTRAK', padX + 36, thY);
  ctx.fillText('NILAI KONTRAK', padX + 700, thY);
  ctx.fillText('MINGGU', padX + 930, thY);
  ctx.fillText('RENCANA', padX + 1040, thY);
  ctx.fillText('REALISASI', padX + 1150, thY);
  ctx.fillText('DEVIASI & STATUS', padX + 1270, thY);

  allProjects.slice(0, projectRowsCount).forEach((proj, idx) => {
    const ry = thY + 46 + idx * 54;
    if (idx > 0) {
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX + 24, ry - 26);
      ctx.lineTo(padX + contentW - 24, ry - 26);
      ctx.stroke();
    }

    const latest = proj.latestRecord;
    const cls = classifyDeviation(latest.deviasi);
    const col = getSeverityColorClasses(cls.severity);

    ctx.fillStyle = '#F1F5F9';
    ctx.font = '600 13.5px "Plus Jakarta Sans", sans-serif';
    const shortTitle =
      proj.namaProyek.length > 58 ? proj.namaProyek.slice(0, 55) + '...' : proj.namaProyek;
    ctx.fillText(shortTitle, padX + 36, ry - 4);

    ctx.fillStyle = '#64748B';
    ctx.font = '500 12px "JetBrains Mono", monospace';
    ctx.fillText(`${proj.nomorKontrak} · ${proj.latestStatus}`, padX + 36, ry + 15);

    ctx.fillStyle = '#FCD34D';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillText(formatRupiah(proj.nilaiKontrak), padX + 700, ry + 4);

    ctx.fillStyle = '#E2E8F0';
    ctx.fillText(`M-${latest.mingguKe}`, padX + 930, ry + 4);

    ctx.fillStyle = '#38BDF8';
    ctx.fillText(`${latest.rencanaKerja.toFixed(1)}%`, padX + 1040, ry + 4);

    ctx.fillStyle = '#10B981';
    ctx.fillText(`${latest.realisasiKinerja.toFixed(1)}%`, padX + 1150, ry + 4);

    ctx.fillStyle = col.accent;
    ctx.fillText(
      `${latest.deviasi > 0 ? '+' : ''}${latest.deviasi.toFixed(2)}% (${cls.statusLabel})`,
      padX + 1270,
      ry + 4
    );
  });

  // 5. Footer
  const footerY = H - 34;
  ctx.fillStyle = '#64748B';
  ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    'KEJAKSAAN NEGERI KEBUMEN · Seksi Intelijen — Portal Digital Monitoring Pengamanan Proyek Strategis (PPS)',
    padX,
    footerY
  );
  ctx.textAlign = 'right';
  ctx.fillText(
    `Total Entri Periode Aktif: ${formatDateID(new Date().toISOString().slice(0, 10))}`,
    W - padX,
    footerY
  );
  ctx.textAlign = 'left';

  return canvas;
}

export async function exportDashboardInfographic(
  format: 'png' | 'jpg' | 'pdf',
  options: InfographicExportOptions
): Promise<void> {
  const canvas = await renderDashboardInfographicCanvas(options);
  const stamp = new Date().toISOString().slice(0, 10);
  const baseName = `infografis-pps-kejari-kebumen-${stamp}`;

  if (format === 'png') {
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `${baseName}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return;
  }

  if (format === 'jpg') {
    const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `${baseName}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return;
  }

  // PDF Export with exact canvas aspect ratio
  const imgData = canvas.toDataURL('image/jpeg', 0.95);
  const pdfWidthMm = 210; // A4 width in mm
  const pdfHeightMm = (canvas.height / canvas.width) * pdfWidthMm;
  const pdf = new jsPDF({
    orientation: pdfHeightMm > pdfWidthMm ? 'portrait' : 'landscape',
    unit: 'mm',
    format: [pdfWidthMm, pdfHeightMm],
  });
  pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidthMm, pdfHeightMm);
  pdf.save(`${baseName}.pdf`);
}
