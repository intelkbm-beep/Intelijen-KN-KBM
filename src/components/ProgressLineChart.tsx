import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, TrendingDown, TrendingUp } from 'lucide-react';
import { ProgressRecord } from '../types/pps';
import {
  classifyDeviation,
  formatDateID,
  getSeverityColorClasses,
  NEGATIVE_DEVIATION_TIERS,
  POSITIVE_DEVIATION_TIERS,
} from '../utils/deviation';

interface ProgressLineChartProps {
  projectTitle: string;
  records: ProgressRecord[];
}

export const ProgressLineChart: React.FC<ProgressLineChartProps> = ({
  projectTitle,
  records,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [showRencana, setShowRencana] = useState(true);
  const [showRealisasi, setShowRealisasi] = useState(true);
  const [showDeviasi, setShowDeviasi] = useState(true);

  const sortedRecords = useMemo(
    () => [...records].sort((a, b) => a.mingguKe - b.mingguKe),
    [records]
  );

  // Chart geometry
  const width = 920;
  const height = 350;
  const padLeft = 58;
  const padRight = 34;
  const padTop = 30;
  const padBottom = 56;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const { yMin, yMax, yTicks } = useMemo(() => {
    if (sortedRecords.length === 0) {
      return { yMin: -20, yMax: 100, yTicks: [-20, 0, 20, 40, 60, 80, 100] };
    }
    const allValues: number[] = [0, 100];
    sortedRecords.forEach((r) => {
      if (showRencana) allValues.push(r.rencanaKerja);
      if (showRealisasi) allValues.push(r.realisasiKinerja);
      if (showDeviasi) allValues.push(r.deviasi);
    });
    const minVal = Math.min(...allValues);
    const maxVal = Math.max(...allValues);

    const computedMin = minVal < 0 ? Math.floor(minVal / 10) * 10 - 10 : 0;
    const computedMax = maxVal > 100 ? Math.ceil(maxVal / 10) * 10 : 100;

    const step = computedMax - computedMin > 120 ? 25 : 20;
    const ticks: number[] = [];
    for (let v = computedMin; v <= computedMax; v += step) {
      ticks.push(v);
    }
    if (!ticks.includes(0)) {
      ticks.push(0);
      ticks.sort((a, b) => a - b);
    }
    if (!ticks.includes(100) && computedMax >= 100) {
      ticks.push(100);
      ticks.sort((a, b) => a - b);
    }

    return { yMin: computedMin, yMax: computedMax, yTicks: ticks };
  }, [sortedRecords, showRencana, showRealisasi, showDeviasi]);

  const getX = (index: number) => {
    if (sortedRecords.length <= 1) return padLeft + plotW / 2;
    return padLeft + (index / (sortedRecords.length - 1)) * plotW;
  };

  const getY = (val: number) => {
    const ratio = (val - yMin) / (yMax - yMin || 1);
    return padTop + plotH - ratio * plotH;
  };

  const buildPath = (extractor: (r: ProgressRecord) => number) => {
    if (sortedRecords.length === 0) return '';
    return sortedRecords
      .map(
        (r, idx) =>
          `${idx === 0 ? 'M' : 'L'} ${getX(idx).toFixed(1)} ${getY(extractor(r)).toFixed(1)}`
      )
      .join(' ');
  };

  const rencanaPath = useMemo(() => buildPath((r) => r.rencanaKerja), [sortedRecords, yMin, yMax]);
  const realisasiPath = useMemo(
    () => buildPath((r) => r.realisasiKinerja),
    [sortedRecords, yMin, yMax]
  );
  const deviasiPath = useMemo(() => buildPath((r) => r.deviasi), [sortedRecords, yMin, yMax]);

  const realisasiAreaPath = useMemo(() => {
    if (sortedRecords.length === 0) return '';
    const baseY = getY(0).toFixed(1);
    const linePoints = sortedRecords
      .map(
        (r, idx) =>
          `${idx === 0 ? 'M' : 'L'} ${getX(idx).toFixed(1)} ${getY(r.realisasiKinerja).toFixed(1)}`
      )
      .join(' ');
    const lastX = getX(sortedRecords.length - 1).toFixed(1);
    const firstX = getX(0).toFixed(1);
    return `${linePoints} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;
  }, [sortedRecords, yMin, yMax]);

  const activeIndex =
    selectedIdx !== null && sortedRecords[selectedIdx] ? selectedIdx : sortedRecords.length - 1;
  const activeRecord = sortedRecords[activeIndex];
  const latestRecord = sortedRecords[sortedRecords.length - 1];
  const latestClassification = latestRecord ? classifyDeviation(latestRecord.deviasi) : null;
  const latestColors = latestClassification
    ? getSeverityColorClasses(latestClassification.severity)
    : null;

  if (sortedRecords.length === 0) {
    return (
      <div className="rounded-xl border border-slate-800 bg-[#0D1422] p-8 text-center">
        <p className="text-sm font-medium text-slate-300">
          Belum ada catatan progres mingguan untuk proyek ini.
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Tambahkan laporan progres mingguan melalui menu Input Data untuk melihat grafik pergerakan rencana, realisasi, dan deviasi.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Chart Header & 3-Line Interactive Toggles */}
      <div className="flex flex-col gap-4 border-b border-slate-800/80 pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h3 className="text-base font-semibold tracking-tight text-slate-100">
            Grafik Chartline Progres Mingguan (3 Parameter)
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="font-medium text-slate-200">{projectTitle}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{sortedRecords.length} laporan mingguan</span>
          </div>
        </div>

        {/* Interactive Legend / Series Toggle Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowRencana((v) => !v)}
            className={`flex min-h-[38px] items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              showRencana
                ? 'border-sky-500/40 bg-sky-500/10 text-sky-300'
                : 'border-slate-800 bg-slate-900/50 text-slate-500 hover:text-slate-300'
            }`}
          >
            <span className="h-0.5 w-4 border-t-2 border-dashed border-sky-400" />
            <span>Garis % Rencana</span>
          </button>

          <button
            type="button"
            onClick={() => setShowRealisasi((v) => !v)}
            className={`flex min-h-[38px] items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              showRealisasi
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-slate-800 bg-slate-900/50 text-slate-500 hover:text-slate-300'
            }`}
          >
            <span className="h-2 w-4 rounded-xs bg-emerald-400" />
            <span>Garis % Realisasi</span>
          </button>

          <button
            type="button"
            onClick={() => setShowDeviasi((v) => !v)}
            className={`flex min-h-[38px] items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              showDeviasi
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                : 'border-slate-800 bg-slate-900/50 text-slate-500 hover:text-slate-300'
            }`}
          >
            <span className="h-2 w-4 rounded-xs bg-amber-400" />
            <span>Garis % Deviasi</span>
          </button>
        </div>
      </div>

      {/* Main Chart SVG + Touch/Click Week Inspector */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="space-y-3 xl:col-span-9">
          <div className="relative overflow-x-auto rounded-lg border border-slate-800/80 bg-[#080D16] p-3">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="h-auto w-full min-w-[560px] select-none"
              role="img"
              aria-label={`Grafik pergerakan rencana, realisasi, dan deviasi mingguan ${projectTitle}`}
            >
              <defs>
                <linearGradient id="realisasiAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10B981" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Horizontal Grid Lines & Y-Axis Labels */}
              {yTicks.map((tick) => {
                const y = getY(tick);
                const isZero = tick === 0;
                return (
                  <g key={tick}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={width - padRight}
                      y2={y}
                      stroke={isZero ? '#475569' : '#1E293B'}
                      strokeWidth={isZero ? 1.5 : 1}
                      strokeDasharray={isZero ? '4 4' : undefined}
                    />
                    <text
                      x={padLeft - 10}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-400 text-[11px]"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {tick}%
                    </text>
                  </g>
                );
              })}

              {/* Vertical Active Crosshair */}
              {activeRecord && (
                <line
                  x1={getX(activeIndex)}
                  y1={padTop}
                  x2={getX(activeIndex)}
                  y2={height - padBottom}
                  stroke="#334155"
                  strokeWidth={1.2}
                  strokeDasharray="3 3"
                />
              )}

              {/* Subtle Area Fill under Realisasi */}
              {showRealisasi && realisasiAreaPath && (
                <path d={realisasiAreaPath} fill="url(#realisasiAreaGrad)" />
              )}

              {/* Line 1: % Rencana */}
              {showRencana && rencanaPath && (
                <path
                  d={rencanaPath}
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth={2.6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray="6 4"
                />
              )}

              {/* Line 2: % Realisasi */}
              {showRealisasi && realisasiPath && (
                <path
                  d={realisasiPath}
                  fill="none"
                  stroke="#10B981"
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Line 3: % Deviasi */}
              {showDeviasi && deviasiPath && (
                <path
                  d={deviasiPath}
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Data Nodes & Interactive Hit Columns */}
              {sortedRecords.map((rec, idx) => {
                const cx = getX(idx);
                const isSelected = idx === activeIndex;
                const devNodeColor =
                  rec.deviasi >= 0 ? '#10B981' : rec.deviasi >= -10 ? '#F59E0B' : '#F43F5E';

                return (
                  <g key={rec.id}>
                    {/* X-axis Week Label */}
                    <text
                      x={cx}
                      y={height - padBottom + 20}
                      textAnchor="middle"
                      className={`text-[11px] font-medium ${
                        isSelected ? 'fill-emerald-300' : 'fill-slate-400'
                      }`}
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      M-{rec.mingguKe}
                    </text>
                    <text
                      x={cx}
                      y={height - padBottom + 36}
                      textAnchor="middle"
                      className="fill-slate-500 text-[10px]"
                    >
                      {rec.tanggalSelesaiProgres.slice(5)}
                    </text>

                    {/* Rencana Point & Active Value */}
                    {showRencana && (
                      <>
                        <circle
                          cx={cx}
                          cy={getY(rec.rencanaKerja)}
                          r={isSelected ? 5.5 : 4}
                          fill="#080D16"
                          stroke="#38BDF8"
                          strokeWidth={2.3}
                        />
                        {isSelected && (
                          <text
                            x={cx}
                            y={getY(rec.rencanaKerja) - 10}
                            textAnchor="middle"
                            className="fill-sky-300 text-[10px] font-semibold"
                            style={{ fontFamily: 'var(--font-mono)' }}
                          >
                            {rec.rencanaKerja.toFixed(1)}%
                          </text>
                        )}
                      </>
                    )}

                    {/* Realisasi Point & Active Value */}
                    {showRealisasi && (
                      <>
                        <circle
                          cx={cx}
                          cy={getY(rec.realisasiKinerja)}
                          r={isSelected ? 6 : 4.3}
                          fill="#10B981"
                          stroke="#080D16"
                          strokeWidth={1.8}
                        />
                        {isSelected && (
                          <text
                            x={cx}
                            y={getY(rec.realisasiKinerja) + 16}
                            textAnchor="middle"
                            className="fill-emerald-300 text-[10px] font-semibold"
                            style={{ fontFamily: 'var(--font-mono)' }}
                          >
                            {rec.realisasiKinerja.toFixed(1)}%
                          </text>
                        )}
                      </>
                    )}

                    {/* Deviasi Point & Active Value */}
                    {showDeviasi && (
                      <>
                        <circle
                          cx={cx}
                          cy={getY(rec.deviasi)}
                          r={isSelected ? 5.5 : 4}
                          fill={devNodeColor}
                          stroke="#080D16"
                          strokeWidth={1.8}
                        />
                        {isSelected && (
                          <text
                            x={cx}
                            y={getY(rec.deviasi) - 10}
                            textAnchor="middle"
                            className="fill-amber-300 text-[10px] font-semibold"
                            style={{ fontFamily: 'var(--font-mono)' }}
                          >
                            {rec.deviasi > 0 ? '+' : ''}
                            {rec.deviasi.toFixed(1)}%
                          </text>
                        )}
                      </>
                    )}

                    {/* Invisible Hit Zone for both Mouse & Touch */}
                    <rect
                      x={cx - plotW / Math.max(sortedRecords.length, 1) / 2}
                      y={padTop}
                      width={Math.max(plotW / Math.max(sortedRecords.length, 1), 36)}
                      height={plotH + 38}
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setSelectedIdx(idx)}
                      onClick={() => setSelectedIdx(idx)}
                    />
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Mobile & Desktop Quick Week Tap Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <span className="mr-1 shrink-0 text-[11px] font-medium text-slate-400">
              Pilih Minggu:
            </span>
            {sortedRecords.map((rec, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`font-mono-tabular shrink-0 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    isSelected
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                      : 'border-slate-800 bg-[#080D16] text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  M-{rec.mingguKe}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Week Telemetry Inspector */}
        <div className="xl:col-span-3 flex flex-col justify-between rounded-lg border border-slate-800/80 bg-[#0A101B] p-4">
          {activeRecord && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                <div>
                  <span className="text-xs font-medium text-slate-400">Inspeksi Titik Progres</span>
                  <div className="font-mono-tabular text-base font-semibold text-slate-100">
                    Minggu ke-{activeRecord.mingguKe}
                  </div>
                </div>
                <span className="font-mono-tabular text-right text-xs text-slate-400">
                  {formatDateID(activeRecord.tanggalMulaiProgres)} –{' '}
                  {formatDateID(activeRecord.tanggalSelesaiProgres)}
                </span>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-sky-300">Rencana Kerja</span>
                  <span className="font-mono-tabular text-sm font-semibold text-sky-300">
                    {activeRecord.rencanaKerja.toFixed(2)}%
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-emerald-300">Realisasi Kinerja</span>
                  <span className="font-mono-tabular text-sm font-semibold text-emerald-300">
                    {activeRecord.realisasiKinerja.toFixed(2)}%
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-slate-800/70 pt-2">
                  <span className="text-xs text-amber-300">Deviasi (Realisasi - Rencana)</span>
                  <span
                    className={`font-mono-tabular text-sm font-bold ${
                      getSeverityColorClasses(classifyDeviation(activeRecord.deviasi).severity).text
                    }`}
                  >
                    {activeRecord.deviasi > 0 ? '+' : ''}
                    {activeRecord.deviasi.toFixed(2)}%
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 border-t border-slate-800/80 pt-3">
                <div className="text-xs font-medium text-slate-400">Uraian Pekerjaan</div>
                <p className="text-xs leading-relaxed text-slate-300">
                  {activeRecord.uraianPekerjaan}
                </p>
              </div>

              <div className="space-y-1 border-t border-slate-800/80 pt-3">
                <div className="text-xs font-medium text-slate-400">
                  Kendala ({activeRecord.kendalaKategori})
                </div>
                <ul className="list-disc space-y-1 pl-4 text-xs text-slate-300">
                  {activeRecord.kendalaUraian.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Keterangan Tambahan di Bawah Diagram Chartline Status Deviasi Terkini */}
      {latestRecord && latestClassification && latestColors && (
        <div className="space-y-5 border-t border-slate-800/80 pt-5">
          <div className={`rounded-xl border ${latestColors.border} ${latestColors.bg} p-4 sm:p-5`}>
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  {latestClassification.severity === 'optimal' ||
                  latestClassification.severity === 'low' ? (
                    <CheckCircle2 className={`h-5 w-5 shrink-0 ${latestColors.text}`} />
                  ) : (
                    <AlertTriangle className={`h-5 w-5 shrink-0 ${latestColors.text}`} />
                  )}
                  <h4 className="text-sm font-semibold text-slate-100">
                    Keterangan Status Deviasi Terkini — Minggu ke-{latestRecord.mingguKe}
                  </h4>
                  <span className={`font-mono-tabular text-xs font-semibold ${latestColors.text}`}>
                    (
                    {latestClassification.direction === 'negatif'
                      ? 'Deviasi Negatif'
                      : latestClassification.direction === 'positif'
                        ? 'Deviasi Positif'
                        : 'Tepat Target'}
                    : {latestClassification.statusLabel})
                  </span>
                </div>

                <p className="max-w-3xl text-xs leading-relaxed text-slate-300">
                  {latestClassification.description}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-400">
                  <span>
                    Kategori Kendala Terakhir:{' '}
                    <strong className="font-medium text-slate-200">
                      {latestRecord.kendalaKategori}
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Status Pekerjaan:{' '}
                    <strong className="font-medium text-slate-200">
                      {latestRecord.statusPekerjaan}
                    </strong>
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-4 border-t border-slate-800/60 pt-3 lg:border-t-0 lg:border-l lg:pl-5 lg:pt-0">
                <div>
                  <div className="text-xs text-slate-400">Nilai Deviasi Terkini</div>
                  <div
                    className={`font-mono-tabular mt-0.5 flex items-center gap-1.5 text-2xl font-bold ${latestColors.text}`}
                  >
                    {latestRecord.deviasi >= 0 ? (
                      <TrendingUp className="h-5 w-5" />
                    ) : (
                      <TrendingDown className="h-5 w-5" />
                    )}
                    <span>
                      {latestRecord.deviasi > 0 ? '+' : ''}
                      {latestRecord.deviasi.toFixed(2)}%
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400">
                    Rentang:{' '}
                    <span className="font-mono-tabular text-slate-200">
                      {latestClassification.rangeLabel}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Official Reference Matrix Tables */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-800/80 bg-[#0A101B] p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Info className="h-4 w-4 text-sky-400" />
                  <h5 className="text-xs font-semibold text-slate-200">
                    Klasifikasi Rentang Deviasi (Target / Positif)
                  </h5>
                </div>
                <span className="text-[11px] text-slate-500">Realisasi ≥ Rencana</span>
              </div>
              <div className="overflow-hidden rounded-lg border border-slate-800/80">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900/80 text-slate-400">
                    <tr>
                      <th className="px-3 py-2 font-medium">Rentang Deviasi</th>
                      <th className="px-3 py-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {POSITIVE_DEVIATION_TIERS.map((tier) => {
                      const isActive = latestClassification.tierId === tier.id;
                      const tierColor = getSeverityColorClasses(tier.severity);
                      return (
                        <tr
                          key={tier.id}
                          className={isActive ? `${tierColor.bg}` : 'hover:bg-slate-900/40'}
                        >
                          <td className="font-mono-tabular px-3 py-2 text-slate-200">
                            {tier.range}
                          </td>
                          <td className="px-3 py-2">
                            <span
                              className={`font-medium ${
                                isActive ? tierColor.text : 'text-slate-300'
                              }`}
                            >
                              {tier.status}
                            </span>
                            {isActive && (
                              <span className="ml-2 text-[11px] font-semibold text-slate-100">
                                — Posisi Terkini
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800/80 bg-[#0A101B] p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                  <h5 className="text-xs font-semibold text-slate-200">
                    Klasifikasi Deviasi Negatif (Defisit Progres)
                  </h5>
                </div>
                <span className="text-[11px] text-slate-500">Realisasi &lt; Rencana</span>
              </div>
              <div className="overflow-hidden rounded-lg border border-slate-800/80">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900/80 text-slate-400">
                    <tr>
                      <th className="px-3 py-2 font-medium">Deviasi Negatif</th>
                      <th className="px-3 py-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {NEGATIVE_DEVIATION_TIERS.map((tier) => {
                      const isActive = latestClassification.tierId === tier.id;
                      const tierColor = getSeverityColorClasses(tier.severity);
                      return (
                        <tr
                          key={tier.id}
                          className={isActive ? `${tierColor.bg}` : 'hover:bg-slate-900/40'}
                        >
                          <td className="font-mono-tabular px-3 py-2 text-slate-200">
                            {tier.range}
                          </td>
                          <td className="px-3 py-2">
                            <span className={`font-semibold ${tierColor.text}`}>{tier.status}</span>
                            {isActive && (
                              <span className="ml-2 text-[11px] font-semibold text-slate-100">
                                — Posisi Terkini
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
