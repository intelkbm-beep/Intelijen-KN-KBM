import React, { useMemo, useState } from 'react';
import {
  Activity,
  Briefcase,
  CheckCircle2,
  Coins,
  Download,
  Eye,
  FileImage,
  FileText,
  FolderKanban,
  Loader2,
  Plus,
  X,
} from 'lucide-react';
import { ProgressRecord } from '../types/pps';
import {
  classifyDeviation,
  formatDateID,
  formatRupiah,
  getSeverityColorClasses,
  groupRecordsByProject,
} from '../utils/deviation';
import {
  exportDashboardInfographic,
  renderDashboardInfographicCanvas,
} from '../utils/infographicExport';
import { ProgressLineChart } from './ProgressLineChart';

interface DashboardViewProps {
  records: ProgressRecord[];
  logoUrl: string;
  onNavigateToInput: (prefillProjectKey?: string) => void;
  onNavigateToDatabase: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  records,
  logoUrl,
  onNavigateToInput,
  onNavigateToDatabase,
}) => {
  const [selectedProjectKey, setSelectedProjectKey] = useState<string>('');
  const [exportingFormat, setExportingFormat] = useState<'pdf' | 'png' | 'jpg' | null>(null);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const allProjects = useMemo(() => groupRecordsByProject(records), [records]);

  const kpiStats = useMemo(() => {
    const totalProjects = allProjects.length;
    const totalContractValue = allProjects.reduce((acc, p) => acc + (p.nilaiKontrak || 0), 0);
    const inProgressCount = allProjects.filter((p) => p.latestStatus === 'Dalam Progres').length;
    const completedCount = allProjects.filter((p) => p.latestStatus === 'Selesai').length;
    return {
      totalProjects,
      totalContractValue,
      inProgressCount,
      completedCount,
    };
  }, [allProjects]);

  const activeProject = useMemo(() => {
    if (allProjects.length === 0) return null;
    const found = allProjects.find((p) => p.projectKey === selectedProjectKey);
    return found || allProjects[0];
  }, [allProjects, selectedProjectKey]);

  const buildExportOptions = () => ({
    ...kpiStats,
    activeProject,
    allProjects,
    logoUrl,
  });

  const handleExport = async (format: 'pdf' | 'png' | 'jpg') => {
    try {
      setExportingFormat(format);
      await exportDashboardInfographic(format, buildExportOptions());
    } finally {
      setExportingFormat(null);
    }
  };

  const handleOpenPreview = async () => {
    try {
      setPreviewLoading(true);
      const canvas = await renderDashboardInfographicCanvas(buildExportOptions());
      setPreviewDataUrl(canvas.toDataURL('image/png'));
    } finally {
      setPreviewLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Infographic Export Action Strip */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-800/90 bg-[#0D1422] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">
            Ikhtisar Intelijen & Ekspor Infografis Dasbor
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Unduh ringkasan kartu KPI, grafik 3 parameter proyek, dan status deviasi terkini dalam format infografis siap cetak.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleOpenPreview}
            disabled={previewLoading || allProjects.length === 0}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-700 bg-[#070B12] px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-emerald-500/50 hover:text-emerald-300 disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            {previewLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Eye className="h-3.5 w-3.5" />
            )}
            <span>Pratinjau Infografis</span>
          </button>

          <button
            type="button"
            onClick={() => handleExport('pdf')}
            disabled={exportingFormat !== null || allProjects.length === 0}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-300 transition-colors hover:bg-amber-500/25 disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            {exportingFormat === 'pdf' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileText className="h-3.5 w-3.5" />
            )}
            <span>Ekspor PDF</span>
          </button>

          <button
            type="button"
            onClick={() => handleExport('png')}
            disabled={exportingFormat !== null || allProjects.length === 0}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/25 disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            {exportingFormat === 'png' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileImage className="h-3.5 w-3.5" />
            )}
            <span>Ekspor PNG</span>
          </button>

          <button
            type="button"
            onClick={() => handleExport('jpg')}
            disabled={exportingFormat !== null || allProjects.length === 0}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-300 transition-colors hover:bg-sky-500/25 disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            {exportingFormat === 'jpg' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            <span>Ekspor JPG</span>
          </button>
        </div>
      </div>

      {/* 4 Post Cards: KPI Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-800/90 bg-[#0D1422] p-5 transition-colors hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Jumlah Proyek</span>
            <FolderKanban className="h-4 w-4 text-sky-400" />
          </div>
          <div className="font-mono-tabular mt-3 text-3xl font-bold tracking-tight text-slate-100">
            {kpiStats.totalProjects}
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-slate-400">
            <span>Proyek Strategis PPS</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-300">Kejari Kebumen</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#0D1422] p-5 transition-colors hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">
              Jumlah Akumulasi Nilai Kontrak
            </span>
            <Coins className="h-4 w-4 text-amber-400" />
          </div>
          <div className="font-mono-tabular mt-3 break-words text-lg font-bold tracking-tight text-amber-300 sm:text-xl">
            {formatRupiah(kpiStats.totalContractValue)}
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-slate-400">
            <span>Nilai Real Kontrak (Rp)</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-300">{kpiStats.totalProjects} proyek</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#0D1422] p-5 transition-colors hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">
              Proyek Dalam Progres Pekerjaan
            </span>
            <Activity className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="font-mono-tabular mt-3 text-3xl font-bold tracking-tight text-emerald-400">
            {kpiStats.inProgressCount}
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-slate-400">
            <span>Pengamanan Aktif</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onNavigateToDatabase}
              className="text-emerald-400 hover:underline"
            >
              Lihat Basis Data
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#0D1422] p-5 transition-colors hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Jumlah Proyek Selesai</span>
            <CheckCircle2 className="h-4 w-4 text-teal-400" />
          </div>
          <div className="font-mono-tabular mt-3 text-3xl font-bold tracking-tight text-teal-300">
            {kpiStats.completedCount}
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-slate-400">
            <span>Serah Terima / Tuntas</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-300">100% Realisasi</span>
          </div>
        </div>
      </div>

      {/* Project Switcher & Interactive Chartline Section */}
      {allProjects.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-[#0D1422] p-12 text-center">
          <Briefcase className="mx-auto h-10 w-10 text-slate-600" />
          <h3 className="mt-3 text-base font-semibold text-slate-200">
            Belum Ada Data Proyek Strategis
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-400">
            Mulai input data proyek strategis dan progres mingguan pertama melalui menu Input Data untuk memantau kurva rencana, realisasi, dan deviasi.
          </p>
          <button
            type="button"
            onClick={() => onNavigateToInput()}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500"
          >
            <Plus className="h-4 w-4" />
            <span>Input Data Proyek Pertama</span>
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-800/90 bg-[#0D1422] p-4 sm:p-6">
          <div className="mb-6 space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-200">
                  Pilih Proyek Strategis untuk Analisis Kurva Mingguan
                </h3>
                <p className="text-xs text-slate-400">
                  Pilih salah satu proyek di bawah untuk melihat pergerakan garis % Rencana, % Realisasi, dan % Deviasi per minggu.
                </p>
              </div>
              {activeProject && (
                <button
                  type="button"
                  onClick={() => onNavigateToInput(activeProject.projectKey)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500/20 whitespace-nowrap shrink-0 self-start sm:self-auto"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah Progres Minggu ke-{activeProject.latestRecord.mingguKe + 1}</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
              {allProjects.map((proj) => {
                const isSelected = activeProject?.projectKey === proj.projectKey;
                const devClass = classifyDeviation(proj.latestRecord.deviasi);
                const devColor = getSeverityColorClasses(devClass.severity);
                return (
                  <button
                    key={proj.projectKey}
                    type="button"
                    onClick={() => setSelectedProjectKey(proj.projectKey)}
                    className={`group flex flex-col justify-between rounded-lg border p-3.5 text-left transition-all ${
                      isSelected
                        ? 'border-emerald-500/60 bg-emerald-500/10'
                        : 'border-slate-800 bg-[#080D16] hover:border-slate-700 hover:bg-slate-900/50'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                        <span className="font-mono-tabular truncate">{proj.nomorKontrak}</span>
                        <span
                          className={`font-medium shrink-0 ${
                            proj.latestStatus === 'Selesai' ? 'text-teal-400' : 'text-sky-400'
                          }`}
                        >
                          {proj.latestStatus}
                        </span>
                      </div>
                      <div className="mt-1.5 line-clamp-2 text-xs font-semibold leading-snug text-slate-100">
                        {proj.namaProyek}
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-800/80 pt-2.5 text-xs">
                      <span className="font-mono-tabular text-slate-400">
                        M-{proj.latestRecord.mingguKe} · {proj.latestRecord.realisasiKinerja.toFixed(1)}%
                      </span>
                      <span className={`font-mono-tabular font-semibold ${devColor.text}`}>
                        {proj.latestRecord.deviasi > 0 ? '+' : ''}
                        {proj.latestRecord.deviasi.toFixed(2)}% ({devClass.statusLabel})
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {activeProject && (
            <div className="mb-6 grid grid-cols-1 gap-3 rounded-lg border border-slate-800/80 bg-[#080D16] p-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <div className="text-[11px] text-slate-500">Penanggung Jawab Proyek</div>
                <div className="mt-0.5 text-xs font-medium text-slate-200">
                  {activeProject.penanggungJawab}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Konsultan Pengawas</div>
                <div className="mt-0.5 text-xs font-medium text-slate-200">
                  {activeProject.konsultanPengawas}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Nilai Kontrak</div>
                <div className="font-mono-tabular mt-0.5 text-xs font-semibold text-amber-300">
                  {formatRupiah(activeProject.nilaiKontrak)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Masa Pelaksanaan Kontrak</div>
                <div className="font-mono-tabular mt-0.5 text-xs text-slate-200">
                  {formatDateID(activeProject.tanggalAwalKontrak)} –{' '}
                  {formatDateID(activeProject.tanggalSelesaiKontrak)}
                </div>
              </div>
            </div>
          )}

          {activeProject && (
            <ProgressLineChart
              projectTitle={activeProject.namaProyek}
              records={activeProject.records}
            />
          )}
        </div>
      )}

      {/* Infographic Preview Modal */}
      {previewDataUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-xs sm:p-6"
          onClick={() => setPreviewDataUrl(null)}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-slate-700 bg-[#0D1422]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-4 py-3 sm:px-6">
              <div>
                <h3 className="text-sm font-semibold text-slate-100">
                  Pratinjau Infografis Dasbor Monitoring PPS
                </h3>
                <p className="text-[11px] text-slate-400">
                  Siap diunduh dalam format PDF, PNG, atau JPG
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleExport('pdf')}
                  disabled={exportingFormat !== null}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-500"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Unduh PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleExport('png')}
                  disabled={exportingFormat !== null}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  <FileImage className="h-3.5 w-3.5" />
                  <span>Unduh PNG</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleExport('jpg')}
                  disabled={exportingFormat !== null}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Unduh JPG</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDataUrl(null)}
                  aria-label="Tutup pratinjau"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto bg-[#05080F] p-4 sm:p-6">
              <img
                src={previewDataUrl}
                alt="Pratinjau Infografis Dashboard Monitoring PPS Kejaksaan Negeri Kebumen"
                className="mx-auto w-full max-w-4xl rounded-lg border border-slate-800 shadow-2xl"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
