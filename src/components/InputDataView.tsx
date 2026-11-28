import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react';
import { KendalaCategory, ProgressRecord, WorkStatus } from '../types/pps';
import {
  calculateDeviation,
  classifyDeviation,
  formatRupiah,
  getSeverityColorClasses,
  groupRecordsByProject,
  KENDALA_OPTIONS,
  STATUS_OPTIONS,
} from '../utils/deviation';

interface InputDataViewProps {
  records: ProgressRecord[];
  editingRecord: ProgressRecord | null;
  prefillProjectKey?: string;
  onSaveRecord: (record: ProgressRecord, isEdit: boolean) => void;
  onCancelEdit: () => void;
}

const emptyFormState = () => ({
  namaProyek: '',
  penanggungJawab: '',
  nilaiKontrak: '',
  nomorKontrak: '',
  tanggalAwalKontrak: '',
  tanggalSelesaiKontrak: '',
  konsultanPengawas: '',
  mingguKe: '1',
  tanggalMulaiProgres: '',
  tanggalSelesaiProgres: '',
  uraianPekerjaan: '',
  rencanaKerja: '',
  realisasiKinerja: '',
  kendalaKategori: 'Kendala Teknis' as KendalaCategory,
  kendalaPoints: [''],
  statusPekerjaan: 'Dalam Progres' as WorkStatus,
});

export const InputDataView: React.FC<InputDataViewProps> = ({
  records,
  editingRecord,
  prefillProjectKey,
  onSaveRecord,
  onCancelEdit,
}) => {
  const existingProjects = useMemo(() => groupRecordsByProject(records), [records]);
  const [selectedExistingKey, setSelectedExistingKey] = useState<string>('');
  const [form, setForm] = useState(emptyFormState);
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Populate form when editing or prefilling an existing project
  useEffect(() => {
    if (editingRecord) {
      setSelectedExistingKey('');
      setForm({
        namaProyek: editingRecord.namaProyek,
        penanggungJawab: editingRecord.penanggungJawab,
        nilaiKontrak: String(editingRecord.nilaiKontrak),
        nomorKontrak: editingRecord.nomorKontrak,
        tanggalAwalKontrak: editingRecord.tanggalAwalKontrak,
        tanggalSelesaiKontrak: editingRecord.tanggalSelesaiKontrak,
        konsultanPengawas: editingRecord.konsultanPengawas,
        mingguKe: String(editingRecord.mingguKe),
        tanggalMulaiProgres: editingRecord.tanggalMulaiProgres,
        tanggalSelesaiProgres: editingRecord.tanggalSelesaiProgres,
        uraianPekerjaan: editingRecord.uraianPekerjaan,
        rencanaKerja: String(editingRecord.rencanaKerja),
        realisasiKinerja: String(editingRecord.realisasiKinerja),
        kendalaKategori: editingRecord.kendalaKategori,
        kendalaPoints:
          editingRecord.kendalaUraian.length > 0 ? editingRecord.kendalaUraian : [''],
        statusPekerjaan: editingRecord.statusPekerjaan,
      });
      setErrorMsg('');
      return;
    }

    if (prefillProjectKey) {
      handleSelectExistingProject(prefillProjectKey);
    }
  }, [editingRecord, prefillProjectKey]);

  const handleSelectExistingProject = (key: string) => {
    setSelectedExistingKey(key);
    if (!key) {
      setForm(emptyFormState());
      return;
    }
    const found = existingProjects.find((p) => p.projectKey === key);
    if (found) {
      setForm((prev) => ({
        ...prev,
        namaProyek: found.namaProyek,
        penanggungJawab: found.penanggungJawab,
        nilaiKontrak: String(found.nilaiKontrak),
        nomorKontrak: found.nomorKontrak,
        tanggalAwalKontrak: found.tanggalAwalKontrak,
        tanggalSelesaiKontrak: found.tanggalSelesaiKontrak,
        konsultanPengawas: found.konsultanPengawas,
        mingguKe: String(found.latestRecord.mingguKe + 1),
        rencanaKerja: '',
        realisasiKinerja: '',
        uraianPekerjaan: '',
        kendalaPoints: [''],
        statusPekerjaan: found.latestStatus,
      }));
      setErrorMsg('');
    }
  };

  // Auto-calculate Deviasi = Realisasi Kinerja - Rencana Kerja
  const rencanaNum = parseFloat(form.rencanaKerja);
  const realisasiNum = parseFloat(form.realisasiKinerja);
  const hasValidPercentages = !Number.isNaN(rencanaNum) && !Number.isNaN(realisasiNum);
  const computedDeviation = hasValidPercentages
    ? calculateDeviation(realisasiNum, rencanaNum)
    : 0;
  const deviationClass = classifyDeviation(computedDeviation);
  const deviationColor = getSeverityColorClasses(deviationClass.severity);

  const nilaiKontrakNum = parseFloat(form.nilaiKontrak.replace(/[^0-9.]/g, '')) || 0;

  const handlePointChange = (index: number, value: string) => {
    setForm((prev) => {
      const next = [...prev.kendalaPoints];
      next[index] = value;
      return { ...prev, kendalaPoints: next };
    });
  };

  const handleAddPoint = () => {
    setForm((prev) => ({ ...prev, kendalaPoints: [...prev.kendalaPoints, ''] }));
  };

  const handleRemovePoint = (index: number) => {
    setForm((prev) => {
      if (prev.kendalaPoints.length <= 1) return { ...prev, kendalaPoints: [''] };
      return { ...prev, kendalaPoints: prev.kendalaPoints.filter((_, i) => i !== index) };
    });
  };

  const handleReset = () => {
    setSelectedExistingKey('');
    setForm(emptyFormState());
    setErrorMsg('');
    if (editingRecord) {
      onCancelEdit();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (
      !form.namaProyek.trim() ||
      !form.penanggungJawab.trim() ||
      !form.nomorKontrak.trim() ||
      !form.konsultanPengawas.trim() ||
      !form.tanggalAwalKontrak ||
      !form.tanggalSelesaiKontrak ||
      !form.tanggalMulaiProgres ||
      !form.tanggalSelesaiProgres ||
      !form.uraianPekerjaan.trim()
    ) {
      setErrorMsg('Mohon lengkapi seluruh kolom wajib identitas kontrak dan uraian progres.');
      return;
    }

    if (nilaiKontrakNum <= 0) {
      setErrorMsg('Nilai kontrak harus lebih besar dari Rp 0.');
      return;
    }

    const mingguNum = parseInt(form.mingguKe, 10);
    if (Number.isNaN(mingguNum) || mingguNum < 1) {
      setErrorMsg('Progres minggu ke harus berupa angka minimal 1.');
      return;
    }

    if (!hasValidPercentages || rencanaNum < 0 || rencanaNum > 100 || realisasiNum < 0 || realisasiNum > 100) {
      setErrorMsg('Rencana kerja dan Realisasi kinerja harus berada pada rentang 0% hingga 100%.');
      return;
    }

    if (form.tanggalSelesaiProgres < form.tanggalMulaiProgres) {
      setErrorMsg('Tanggal selesai progres tidak boleh lebih awal dari tanggal mulai progres.');
      return;
    }

    const cleanedPoints = form.kendalaPoints
      .map((p) => p.trim())
      .filter((p) => p.length > 0);

    const finalPoints =
      cleanedPoints.length > 0
        ? cleanedPoints
        : form.kendalaKategori === 'Tidak Ada Kendala'
          ? ['Tidak ada kendala di lapangan']
          : [];

    if (finalPoints.length === 0) {
      setErrorMsg('Isi minimal satu poin uraian kendala (atau pilih Tidak Ada Kendala).');
      return;
    }

    const record: ProgressRecord = {
      id: editingRecord ? editingRecord.id : `pps-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      namaProyek: form.namaProyek.trim(),
      penanggungJawab: form.penanggungJawab.trim(),
      nilaiKontrak: nilaiKontrakNum,
      nomorKontrak: form.nomorKontrak.trim(),
      tanggalAwalKontrak: form.tanggalAwalKontrak,
      tanggalSelesaiKontrak: form.tanggalSelesaiKontrak,
      konsultanPengawas: form.konsultanPengawas.trim(),
      mingguKe: mingguNum,
      tanggalMulaiProgres: form.tanggalMulaiProgres,
      tanggalSelesaiProgres: form.tanggalSelesaiProgres,
      uraianPekerjaan: form.uraianPekerjaan.trim(),
      rencanaKerja: Math.round(rencanaNum * 100) / 100,
      realisasiKinerja: Math.round(realisasiNum * 100) / 100,
      deviasi: computedDeviation,
      kendalaKategori: form.kendalaKategori,
      kendalaUraian: finalPoints,
      statusPekerjaan: form.statusPekerjaan,
      createdAt: editingRecord ? editingRecord.createdAt : new Date().toISOString(),
    };

    onSaveRecord(record, Boolean(editingRecord));
    if (!editingRecord) {
      setForm(emptyFormState());
      setSelectedExistingKey('');
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header Strip */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-800/90 bg-[#0D1422] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            {editingRecord ? 'Perbarui Data Laporan Progres PPS' : 'Formulir Input Data Progres Pekerjaan Strategis'}
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Seluruh data yang tersimpan akan otomatis memperbarui metrik Dashboard, Grafik Chartline Mingguan, dan Basis Data.
          </p>
        </div>

        {editingRecord ? (
          <button
            type="button"
            onClick={onCancelEdit}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <X className="h-3.5 w-3.5" />
            <span>Batal Edit</span>
          </button>
        ) : (
          <div className="w-full sm:w-80">
            <label className="mb-1 block text-[11px] font-medium text-slate-400">
              Isi Otomatis dari Proyek Terdaftar (Opsional)
            </label>
            <select
              value={selectedExistingKey}
              onChange={(e) => handleSelectExistingProject(e.target.value)}
              className="w-full rounded-lg border border-slate-700/80 bg-[#070B12] px-3 py-2 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
            >
              <option value="">+ Proyek Strategis Baru (Input Manual)</option>
              {existingProjects.map((p) => (
                <option key={p.projectKey} value={p.projectKey}>
                  {p.namaProyek} (M-{p.latestRecord.mingguKe})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Main Form */}
      <form onSubmit={handleSubmit} className="space-y-6 rounded-xl border border-slate-800/90 bg-[#0D1422] p-5 sm:p-6">
        {errorMsg && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-300">
            {errorMsg}
          </div>
        )}

        {/* Section 1: Data Identitas & Kontrak Proyek */}
        <div className="space-y-4">
          <div className="border-b border-slate-800/80 pb-2">
            <h3 className="text-sm font-semibold text-emerald-400">
              01. Identitas & Administrasi Kontrak Proyek
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Nama Proyek <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: Pembangunan Gedung Layanan Terpadu RSUD Dr. Soedirman"
                value={form.namaProyek}
                onChange={(e) => setForm({ ...form, namaProyek: e.target.value })}
                className="w-full rounded-lg border border-slate-700/80 bg-[#070B12] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Penanggung Jawab Proyek <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="Nama lengkap & gelar pejabat/PPK"
                value={form.penanggungJawab}
                onChange={(e) => setForm({ ...form, penanggungJawab: e.target.value })}
                className="w-full rounded-lg border border-slate-700/80 bg-[#070B12] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Nomor Kontrak <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: 602/PPS-KBM/2026/014"
                value={form.nomorKontrak}
                onChange={(e) => setForm({ ...form, nomorKontrak: e.target.value })}
                className="font-mono-tabular w-full rounded-lg border border-slate-700/80 bg-[#070B12] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Nilai Kontrak (Dalam Rp.) <span className="text-rose-400">*</span>
              </label>
              <input
                type="number"
                min={0}
                step="any"
                required
                placeholder="Contoh: 18450000000"
                value={form.nilaiKontrak}
                onChange={(e) => setForm({ ...form, nilaiKontrak: e.target.value })}
                className="font-mono-tabular w-full rounded-lg border border-slate-700/80 bg-[#070B12] px-3.5 py-2.5 text-sm text-amber-300 placeholder:text-slate-600 focus:border-emerald-500 focus:outline-none"
              />
              {nilaiKontrakNum > 0 && (
                <p className="font-mono-tabular mt-1 text-[11px] text-amber-400/90">
                  Terbaca: {formatRupiah(nilaiKontrakNum)}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Konsultan Pengawas <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="Nama badan usaha konsultan pengawas"
                value={form.konsultanPengawas}
                onChange={(e) => setForm({ ...form, konsultanPengawas: e.target.value })}
                className="w-full rounded-lg border border-slate-700/80 bg-[#070B12] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Tanggal Awal Kontrak <span className="text-rose-400">*</span>
              </label>
              <input
                type="date"
                required
                value={form.tanggalAwalKontrak}
                onChange={(e) => setForm({ ...form, tanggalAwalKontrak: e.target.value })}
                className="font-mono-tabular w-full rounded-lg border border-slate-700/80 bg-[#070B12] px-3.5 py-2.5 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Tanggal Selesai Kontrak <span className="text-rose-400">*</span>
              </label>
              <input
                type="date"
                required
                value={form.tanggalSelesaiKontrak}
                onChange={(e) => setForm({ ...form, tanggalSelesaiKontrak: e.target.value })}
                className="font-mono-tabular w-full rounded-lg border border-slate-700/80 bg-[#070B12] px-3.5 py-2.5 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Parameter Progres Mingguan */}
        <div className="space-y-4 pt-2">
          <div className="border-b border-slate-800/80 pb-2">
            <h3 className="text-sm font-semibold text-sky-400">
              02. Parameter Progres Mingguan & Kalkulasi Deviasi
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Progres Minggu ke- <span className="text-rose-400">*</span>
              </label>
              <input
                type="number"
                min={1}
                step={1}
                required
                value={form.mingguKe}
                onChange={(e) => setForm({ ...form, mingguKe: e.target.value })}
                className="font-mono-tabular w-full rounded-lg border border-slate-700/80 bg-[#070B12] px-3.5 py-2.5 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Tanggal Pekerjaan Per Progres (Mulai) <span className="text-rose-400">*</span>
              </label>
              <input
                type="date"
                required
                value={form.tanggalMulaiProgres}
                onChange={(e) => setForm({ ...form, tanggalMulaiProgres: e.target.value })}
                className="font-mono-tabular w-full rounded-lg border border-slate-700/80 bg-[#070B12] px-3.5 py-2.5 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Tanggal Pekerjaan Per Progres (Sampai) <span className="text-rose-400">*</span>
              </label>
              <input
                type="date"
                required
                value={form.tanggalSelesaiProgres}
                onChange={(e) => setForm({ ...form, tanggalSelesaiProgres: e.target.value })}
                className="font-mono-tabular w-full rounded-lg border border-slate-700/80 bg-[#070B12] px-3.5 py-2.5 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Uraian Pekerjaan <span className="text-rose-400">*</span>
            </label>
            <textarea
              rows={3}
              required
              placeholder="Jabarkan item pekerjaan fisik utama yang dilaksanakan pada periode minggu ini..."
              value={form.uraianPekerjaan}
              onChange={(e) => setForm({ ...form, uraianPekerjaan: e.target.value })}
              className="w-full rounded-lg border border-slate-700/80 bg-[#070B12] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-sky-300">
                Rencana Kerja (%) <span className="text-rose-400">*</span>
              </label>
              <input
                type="number"
                min={0}
                max={100}
                step="0.01"
                required
                placeholder="0.00"
                value={form.rencanaKerja}
                onChange={(e) => setForm({ ...form, rencanaKerja: e.target.value })}
                className="font-mono-tabular w-full rounded-lg border border-slate-700/80 bg-[#070B12] px-3.5 py-2.5 text-sm text-sky-300 placeholder:text-slate-600 focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-emerald-300">
                Realisasi Kinerja (%) <span className="text-rose-400">*</span>
              </label>
              <input
                type="number"
                min={0}
                max={100}
                step="0.01"
                required
                placeholder="0.00"
                value={form.realisasiKinerja}
                onChange={(e) => setForm({ ...form, realisasiKinerja: e.target.value })}
                className="font-mono-tabular w-full rounded-lg border border-slate-700/80 bg-[#070B12] px-3.5 py-2.5 text-sm text-emerald-300 placeholder:text-slate-600 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-amber-300">
                Deviasi (%) — Otomatis (Realisasi - Rencana)
              </label>
              <div
                className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 ${
                  hasValidPercentages
                    ? `${deviationColor.border} ${deviationColor.bg}`
                    : 'border-slate-800 bg-[#070B12]'
                }`}
              >
                <span
                  className={`font-mono-tabular text-sm font-bold ${
                    hasValidPercentages ? deviationColor.text : 'text-slate-500'
                  }`}
                >
                  {hasValidPercentages
                    ? `${computedDeviation > 0 ? '+' : ''}${computedDeviation.toFixed(2)}%`
                    : '0.00%'}
                </span>
                <span className={`text-xs font-medium ${hasValidPercentages ? deviationColor.text : 'text-slate-500'}`}>
                  {hasValidPercentages ? deviationClass.statusLabel : 'Menunggu input'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: Kendala & Status Pekerjaan */}
        <div className="space-y-4 pt-2">
          <div className="border-b border-slate-800/80 pb-2">
            <h3 className="text-sm font-semibold text-amber-400">
              03. Identifikasi Kendala & Status Pekerjaan
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Kategori Kendala <span className="text-rose-400">*</span>
              </label>
              <select
                value={form.kendalaKategori}
                onChange={(e) => {
                  const val = e.target.value as KendalaCategory;
                  setForm((prev) => {
                    const isEmpty = prev.kendalaPoints.every((p) => !p.trim());
                    let nextPoints = prev.kendalaPoints;
                    if (val === 'Tidak Ada Kendala' && isEmpty) {
                      nextPoints = ['Tidak ada kendala di lapangan'];
                    } else if (
                      val !== 'Tidak Ada Kendala' &&
                      prev.kendalaPoints.length === 1 &&
                      prev.kendalaPoints[0] === 'Tidak ada kendala di lapangan'
                    ) {
                      nextPoints = [''];
                    }
                    return { ...prev, kendalaKategori: val, kendalaPoints: nextPoints };
                  });
                }}
                className="min-h-[44px] w-full rounded-lg border border-slate-700/80 bg-[#070B12] px-3.5 py-2.5 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
              >
                {KENDALA_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Status Pekerjaan <span className="text-rose-400">*</span>
              </label>
              <select
                value={form.statusPekerjaan}
                onChange={(e) =>
                  setForm({ ...form, statusPekerjaan: e.target.value as WorkStatus })
                }
                className="min-h-[44px] w-full rounded-lg border border-slate-700/80 bg-[#070B12] px-3.5 py-2.5 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Dynamic Poin Uraian Kendala */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-300">
                Poin Uraian Kendala ({form.kendalaKategori}){' '}
                {form.kendalaKategori !== 'Tidak Ada Kendala' && (
                  <span className="text-rose-400">*</span>
                )}
              </label>
              <button
                type="button"
                onClick={handleAddPoint}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-slate-700 bg-slate-800/70 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah Poin</span>
              </button>
            </div>

            <div className="space-y-2">
              {form.kendalaPoints.map((pt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="font-mono-tabular w-6 text-right text-xs text-slate-500">
                    {idx + 1}.
                  </span>
                  <input
                    type="text"
                    required={idx === 0 && form.kendalaKategori !== 'Tidak Ada Kendala'}
                    placeholder={
                      form.kendalaKategori === 'Tidak Ada Kendala'
                        ? 'Opsional: catatan tambahan kondisi lapangan...'
                        : `Poin uraian kendala ke-${idx + 1}...`
                    }
                    value={pt}
                    onChange={(e) => handlePointChange(idx, e.target.value)}
                    className="min-h-[42px] w-full rounded-lg border border-slate-700/80 bg-[#070B12] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-emerald-500 focus:outline-none"
                  />
                  {form.kendalaPoints.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemovePoint(idx)}
                      aria-label={`Hapus poin ${idx + 1}`}
                      className="rounded-lg border border-slate-800 p-2 text-slate-400 hover:border-rose-500/40 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Form Actions */}
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-800/80 pt-5">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-transparent px-4 py-2.5 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{editingRecord ? 'Batal' : 'Reset Formulir'}</span>
          </button>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-500"
          >
            {editingRecord ? <CheckCircle2 className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            <span>{editingRecord ? 'Simpan Perubahan Data' : 'Simpan Laporan Progres'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
