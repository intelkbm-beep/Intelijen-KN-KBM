import React, { useMemo, useState } from 'react';
import {
  Download,
  Edit3,
  Eye,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { ProgressRecord } from '../types/pps';
import {
  classifyDeviation,
  exportRecordsToCSV,
  formatDateID,
  formatMonthLabel,
  formatRupiah,
  getMonthKey,
  getSeverityColorClasses,
  groupRecordsByProject,
  KENDALA_OPTIONS,
} from '../utils/deviation';

interface DatabaseViewProps {
  records: ProgressRecord[];
  onEditRecord: (record: ProgressRecord) => void;
  onDeleteRecord: (id: string) => void;
  onNavigateToInput: () => void;
}

export const DatabaseView: React.FC<DatabaseViewProps> = ({
  records,
  onEditRecord,
  onDeleteRecord,
  onNavigateToInput,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [kendalaFilter, setKendalaFilter] = useState<string>('all');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'logs' | 'projects'>('logs');
  const [detailRecord, setDetailRecord] = useState<ProgressRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    records.forEach((r) => {
      const m = getMonthKey(r.tanggalSelesaiProgres) || getMonthKey(r.tanggalMulaiProgres);
      if (m) set.add(m);
    });
    return Array.from(set).sort();
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...records]
      .filter((r) => {
        if (statusFilter !== 'all' && r.statusPekerjaan !== statusFilter) return false;
        if (kendalaFilter !== 'all' && r.kendalaKategori !== kendalaFilter) return false;
        if (
          monthFilter !== 'all' &&
          getMonthKey(r.tanggalMulaiProgres) !== monthFilter &&
          getMonthKey(r.tanggalSelesaiProgres) !== monthFilter
        ) {
          return false;
        }
        if (q) {
          const hay = `${r.namaProyek} ${r.nomorKontrak} ${r.penanggungJawab} ${r.konsultanPengawas} ${r.uraianPekerjaan}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const nameCmp = a.namaProyek.localeCompare(b.namaProyek);
        if (nameCmp !== 0) return nameCmp;
        return b.mingguKe - a.mingguKe;
      });
  }, [records, searchQuery, statusFilter, kendalaFilter, monthFilter]);

  const projectSummaries = useMemo(
    () => groupRecordsByProject(filteredRecords),
    [filteredRecords]
  );

  return (
    <div className="space-y-5">
      {/* Toolbar: Search, Filters, View Mode, Export */}
      <div className="rounded-xl border border-slate-800/90 bg-[#0D1422] p-4 space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Basis Data Pengamanan Proyek Strategis (PPS)
            </h2>
            <p className="text-xs text-slate-400">
              Arsip lengkap seluruh hasil penginputan progres mingguan, nilai kontrak, deviasi, dan kendala lapangan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#070B12] p-1">
              <button
                type="button"
                onClick={() => setViewMode('logs')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'logs'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Log Mingguan ({filteredRecords.length})
              </button>
              <button
                type="button"
                onClick={() => setViewMode('projects')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'projects'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Per Proyek ({projectSummaries.length})
              </button>
            </div>

            <button
              type="button"
              onClick={() => exportRecordsToCSV(filteredRecords)}
              disabled={filteredRecords.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0A101B] px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-emerald-500/50 hover:text-emerald-300 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Ekspor CSV</span>
            </button>

            <button
              type="button"
              onClick={onNavigateToInput}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Input Data Baru</span>
            </button>
          </div>
        </div>

        {/* Search & Dropdown Filters */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Cari proyek, nomor kontrak, PPK..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-slate-700/80 bg-[#070B12] py-2 pr-3 pl-9 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter status pekerjaan"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-700/80 bg-[#070B12] px-3 py-2 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
          >
            <option value="all">Semua Status Pekerjaan</option>
            <option value="Dalam Progres">Dalam Progres</option>
            <option value="Selesai">Selesai</option>
          </select>

          <select
            aria-label="Filter kategori kendala"
            value={kendalaFilter}
            onChange={(e) => setKendalaFilter(e.target.value)}
            className="rounded-lg border border-slate-700/80 bg-[#070B12] px-3 py-2 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
          >
            <option value="all">Semua Kategori Kendala</option>
            {KENDALA_OPTIONS.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter bulan laporan"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="rounded-lg border border-slate-700/80 bg-[#070B12] px-3 py-2 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
          >
            <option value="all">Semua Bulan</option>
            {availableMonths.map((ym) => (
              <option key={ym} value={ym}>
                {formatMonthLabel(ym)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Data Table (Desktop) & Cards (Mobile) */}
      <div className="overflow-hidden rounded-xl border border-slate-800/90 bg-[#0D1422]">
        {filteredRecords.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-300">
              {records.length === 0
                ? 'Belum ada data proyek tersimpan di Basis Data.'
                : 'Tidak ada data yang sesuai dengan kriteria filter.'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {records.length === 0
                ? 'Silakan tambahkan laporan proyek strategis dan progres mingguan melalui menu Input Data.'
                : 'Ubah kata kunci pencarian atau tambahkan laporan progres mingguan baru.'}
            </p>
            {records.length === 0 && (
              <button
                type="button"
                onClick={onNavigateToInput}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500"
              >
                <Plus className="h-4 w-4" />
                <span>Input Data Pertama</span>
              </button>
            )}
          </div>
        ) : viewMode === 'logs' ? (
          <>
            {/* Mobile Card List */}
            <div className="divide-y divide-slate-800/80 md:hidden">
              {filteredRecords.map((rec) => {
                const devCls = classifyDeviation(rec.deviasi);
                const devColor = getSeverityColorClasses(devCls.severity);
                const isDeleting = confirmDeleteId === rec.id;

                return (
                  <div key={rec.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-mono-tabular text-[11px] text-slate-400">
                          {rec.nomorKontrak} · Minggu ke-{rec.mingguKe}
                        </div>
                        <h3 className="mt-0.5 text-sm font-semibold text-slate-100">
                          {rec.namaProyek}
                        </h3>
                      </div>
                      <span
                        className={`shrink-0 text-xs font-semibold ${
                          rec.statusPekerjaan === 'Selesai' ? 'text-teal-400' : 'text-sky-400'
                        }`}
                      >
                        {rec.statusPekerjaan}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-800/80 bg-[#080D16] p-2.5 text-xs">
                      <div>
                        <div className="text-[10px] text-slate-500">Rencana</div>
                        <div className="font-mono-tabular font-semibold text-sky-300">
                          {rec.rencanaKerja.toFixed(1)}%
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Realisasi</div>
                        <div className="font-mono-tabular font-semibold text-emerald-300">
                          {rec.realisasiKinerja.toFixed(1)}%
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-500">Deviasi</div>
                        <div className={`font-mono-tabular font-semibold ${devColor.text}`}>
                          {rec.deviasi > 0 ? '+' : ''}
                          {rec.deviasi.toFixed(1)}%
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                      <span className="font-mono-tabular text-amber-300">
                        {formatRupiah(rec.nilaiKontrak)}
                      </span>
                      <span>{rec.kendalaKategori}</span>
                    </div>

                    <div className="flex items-center justify-end gap-2 border-t border-slate-800/60 pt-2.5">
                      {isDeleting ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteRecord(rec.id);
                              setConfirmDeleteId(null);
                            }}
                            className="min-h-[36px] rounded bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            Ya, Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[36px] rounded border border-slate-700 px-3 py-1.5 text-xs text-slate-300"
                          >
                            Batal
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setDetailRecord(rec)}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-800 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Detail</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditRecord(rec)}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-800 px-3 py-1.5 text-xs text-amber-300 hover:bg-slate-800"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(rec.id)}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-800 px-3 py-1.5 text-xs text-rose-400 hover:bg-slate-800"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Hapus</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 bg-[#090E18] text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Proyek & Kontrak</th>
                    <th className="px-3 py-3 font-medium text-right">Nilai Kontrak</th>
                    <th className="px-3 py-3 font-medium text-center">Minggu</th>
                    <th className="px-3 py-3 font-medium">Periode Progres</th>
                    <th className="px-3 py-3 font-medium text-right">Rencana</th>
                    <th className="px-3 py-3 font-medium text-right">Realisasi</th>
                    <th className="px-3 py-3 font-medium text-right">Deviasi & Status</th>
                    <th className="px-3 py-3 font-medium">Kendala</th>
                    <th className="px-3 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {filteredRecords.map((rec) => {
                    const devCls = classifyDeviation(rec.deviasi);
                    const devColor = getSeverityColorClasses(devCls.severity);
                    const isDeleting = confirmDeleteId === rec.id;

                    return (
                      <tr key={rec.id} className="transition-colors hover:bg-slate-900/50">
                        <td className="max-w-[260px] px-4 py-3">
                          <div className="truncate font-semibold text-slate-100" title={rec.namaProyek}>
                            {rec.namaProyek}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                            <span className="font-mono-tabular">{rec.nomorKontrak}</span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{rec.penanggungJawab}</span>
                          </div>
                        </td>

                        <td className="font-mono-tabular px-3 py-3 text-right whitespace-nowrap text-amber-300">
                          {formatRupiah(rec.nilaiKontrak)}
                        </td>

                        <td className="font-mono-tabular px-3 py-3 text-center font-semibold text-slate-200">
                          M-{rec.mingguKe}
                        </td>

                        <td className="font-mono-tabular px-3 py-3 whitespace-nowrap text-slate-300">
                          {formatDateID(rec.tanggalMulaiProgres)} – {formatDateID(rec.tanggalSelesaiProgres)}
                        </td>

                        <td className="font-mono-tabular px-3 py-3 text-right text-sky-300">
                          {rec.rencanaKerja.toFixed(2)}%
                        </td>

                        <td className="font-mono-tabular px-3 py-3 text-right text-emerald-300">
                          {rec.realisasiKinerja.toFixed(2)}%
                        </td>

                        <td className="px-3 py-3 text-right whitespace-nowrap">
                          <div className={`font-mono-tabular font-semibold ${devColor.text}`}>
                            {rec.deviasi > 0 ? '+' : ''}
                            {rec.deviasi.toFixed(2)}%
                          </div>
                          <div className="text-[11px] text-slate-400">{devCls.statusLabel}</div>
                        </td>

                        <td className="max-w-[190px] px-3 py-3">
                          <div className="truncate font-medium text-slate-200">
                            {rec.kendalaKategori}
                          </div>
                          <div className="truncate text-[11px] text-slate-400" title={rec.kendalaUraian.join('; ')}>
                            {rec.kendalaUraian[0] || '-'}
                          </div>
                        </td>

                        <td className="px-3 py-3 whitespace-nowrap">
                          <span
                            className={`font-medium ${
                              rec.statusPekerjaan === 'Selesai' ? 'text-teal-400' : 'text-sky-400'
                            }`}
                          >
                            {rec.statusPekerjaan}
                          </span>
                        </td>

                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          {isDeleting ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteRecord(rec.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="rounded bg-rose-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-rose-500"
                              >
                                Ya, Hapus
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-800"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setDetailRecord(rec)}
                                title="Lihat Detail"
                                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onEditRecord(rec)}
                                title="Edit Data"
                                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-amber-300"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(rec.id)}
                                title="Hapus Data"
                                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-rose-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <>
            {/* Mobile Project Summary Cards */}
            <div className="divide-y divide-slate-800/80 md:hidden">
              {projectSummaries.map((proj) => {
                const devCls = classifyDeviation(proj.latestRecord.deviasi);
                const devColor = getSeverityColorClasses(devCls.severity);
                return (
                  <div
                    key={proj.projectKey}
                    onClick={() => setDetailRecord(proj.latestRecord)}
                    className="cursor-pointer space-y-2.5 p-4 hover:bg-slate-900/40"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-mono-tabular text-[11px] text-slate-400">
                          {proj.nomorKontrak}
                        </div>
                        <div className="mt-0.5 text-sm font-semibold text-slate-100">
                          {proj.namaProyek}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 text-xs font-semibold ${
                          proj.latestStatus === 'Selesai' ? 'text-teal-400' : 'text-sky-400'
                        }`}
                      >
                        {proj.latestStatus}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono-tabular text-amber-300">
                        {formatRupiah(proj.nilaiKontrak)}
                      </span>
                      <span className={`font-mono-tabular font-semibold ${devColor.text}`}>
                        M-{proj.latestRecord.mingguKe} · {proj.latestRecord.deviasi > 0 ? '+' : ''}
                        {proj.latestRecord.deviasi.toFixed(1)}% ({devCls.statusLabel})
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Project Summary Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 bg-[#090E18] text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Nama Proyek</th>
                    <th className="px-3 py-3 font-medium">Penanggung Jawab & Pengawas</th>
                    <th className="px-3 py-3 font-medium text-right">Nilai Kontrak</th>
                    <th className="px-3 py-3 font-medium">Masa Kontrak</th>
                    <th className="px-3 py-3 font-medium text-center">Total Laporan</th>
                    <th className="px-3 py-3 font-medium text-right">Realisasi Terakhir</th>
                    <th className="px-3 py-3 font-medium text-right">Deviasi Terkini</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {projectSummaries.map((proj) => {
                    const devCls = classifyDeviation(proj.latestRecord.deviasi);
                    const devColor = getSeverityColorClasses(devCls.severity);
                    return (
                      <tr
                        key={proj.projectKey}
                        onClick={() => setDetailRecord(proj.latestRecord)}
                        className="cursor-pointer transition-colors hover:bg-slate-900/50"
                      >
                        <td className="max-w-[260px] px-4 py-3">
                          <div className="font-semibold text-slate-100">{proj.namaProyek}</div>
                          <div className="font-mono-tabular mt-0.5 text-[11px] text-slate-400">
                            {proj.nomorKontrak}
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <div className="text-slate-200">{proj.penanggungJawab}</div>
                          <div className="text-[11px] text-slate-400">{proj.konsultanPengawas}</div>
                        </td>
                        <td className="font-mono-tabular px-3 py-3 text-right whitespace-nowrap text-amber-300">
                          {formatRupiah(proj.nilaiKontrak)}
                        </td>
                        <td className="font-mono-tabular px-3 py-3 whitespace-nowrap text-slate-300">
                          {formatDateID(proj.tanggalAwalKontrak)} – {formatDateID(proj.tanggalSelesaiKontrak)}
                        </td>
                        <td className="font-mono-tabular px-3 py-3 text-center text-slate-200">
                          {proj.records.length} minggu (M-{proj.latestRecord.mingguKe})
                        </td>
                        <td className="font-mono-tabular px-3 py-3 text-right text-emerald-300">
                          {proj.latestRecord.realisasiKinerja.toFixed(2)}%
                        </td>
                        <td className="px-3 py-3 text-right whitespace-nowrap">
                          <div className={`font-mono-tabular font-semibold ${devColor.text}`}>
                            {proj.latestRecord.deviasi > 0 ? '+' : ''}
                            {proj.latestRecord.deviasi.toFixed(2)}%
                          </div>
                          <div className="text-[11px] text-slate-400">{devCls.statusLabel}</div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`font-medium ${
                              proj.latestStatus === 'Selesai' ? 'text-teal-400' : 'text-sky-400'
                            }`}
                          >
                            {proj.latestStatus}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Summary Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 pb-1 text-xs text-slate-500">
        <span>
          Menampilkan <strong className="font-mono-tabular text-slate-300">{filteredRecords.length}</strong> dari{' '}
          <strong className="font-mono-tabular text-slate-300">{records.length}</strong> total entri tersimpan.
        </span>
      </div>

      {/* Detail Modal */}
      {detailRecord && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          onClick={() => setDetailRecord(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-700 bg-[#0D1422] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <div className="font-mono-tabular text-xs text-emerald-400">
                  {detailRecord.nomorKontrak} · Minggu ke-{detailRecord.mingguKe}
                </div>
                <h3 className="mt-1 text-lg font-semibold text-slate-100">
                  {detailRecord.namaProyek}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailRecord(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
              <div>
                <span className="text-slate-400">Penanggung Jawab Proyek</span>
                <div className="mt-0.5 font-medium text-slate-100">{detailRecord.penanggungJawab}</div>
              </div>
              <div>
                <span className="text-slate-400">Konsultan Pengawas</span>
                <div className="mt-0.5 font-medium text-slate-100">{detailRecord.konsultanPengawas}</div>
              </div>
              <div>
                <span className="text-slate-400">Nilai Kontrak</span>
                <div className="font-mono-tabular mt-0.5 font-semibold text-amber-300">
                  {formatRupiah(detailRecord.nilaiKontrak)}
                </div>
              </div>
              <div>
                <span className="text-slate-400">Masa Kontrak</span>
                <div className="font-mono-tabular mt-0.5 text-slate-200">
                  {formatDateID(detailRecord.tanggalAwalKontrak)} – {formatDateID(detailRecord.tanggalSelesaiKontrak)}
                </div>
              </div>
              <div>
                <span className="text-slate-400">Tanggal Pekerjaan Per Progres</span>
                <div className="font-mono-tabular mt-0.5 text-slate-200">
                  {formatDateID(detailRecord.tanggalMulaiProgres)} – {formatDateID(detailRecord.tanggalSelesaiProgres)}
                </div>
              </div>
              <div>
                <span className="text-slate-400">Status Pekerjaan</span>
                <div className="mt-0.5 font-semibold text-sky-300">{detailRecord.statusPekerjaan}</div>
              </div>
            </div>

            {/* Metrics Bar */}
            {(() => {
              const cls = classifyDeviation(detailRecord.deviasi);
              const col = getSeverityColorClasses(cls.severity);
              return (
                <div className="mt-5 grid grid-cols-3 gap-3 rounded-lg border border-slate-800 bg-[#080D16] p-4">
                  <div>
                    <div className="text-[11px] text-slate-400">Rencana Kerja</div>
                    <div className="font-mono-tabular mt-0.5 text-lg font-bold text-sky-300">
                      {detailRecord.rencanaKerja.toFixed(2)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Realisasi Kinerja</div>
                    <div className="font-mono-tabular mt-0.5 text-lg font-bold text-emerald-300">
                      {detailRecord.realisasiKinerja.toFixed(2)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Deviasi ({cls.statusLabel})</div>
                    <div className={`font-mono-tabular mt-0.5 text-lg font-bold ${col.text}`}>
                      {detailRecord.deviasi > 0 ? '+' : ''}
                      {detailRecord.deviasi.toFixed(2)}%
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="mt-5 space-y-4 text-xs">
              <div>
                <div className="font-medium text-slate-400">Uraian Pekerjaan</div>
                <p className="mt-1 leading-relaxed text-slate-200">{detailRecord.uraianPekerjaan}</p>
              </div>

              <div>
                <div className="font-medium text-slate-400">
                  Kendala: <span className="text-amber-300">{detailRecord.kendalaKategori}</span>
                </div>
                <ul className="mt-1.5 list-disc space-y-1 pl-5 text-slate-200">
                  {detailRecord.kendalaUraian.map((pt, idx) => (
                    <li key={idx}>{pt}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2 border-t border-slate-800 pt-4">
              <button
                type="button"
                onClick={() => {
                  const rec = detailRecord;
                  setDetailRecord(null);
                  onEditRecord(rec);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Edit Laporan Ini</span>
              </button>
              <button
                type="button"
                onClick={() => setDetailRecord(null)}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
