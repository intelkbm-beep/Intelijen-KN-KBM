import { DeviationClassification, ProgressRecord, ProjectSummary } from '../types/pps';

export const KENDALA_OPTIONS = [
  'Tidak Ada Kendala',
  'Kendala Administratif',
  'Kendala Teknis',
  'Kendala Non Teknis',
  'Kendala Manajerial',
  'Kendala Hukum',
] as const;

export const STATUS_OPTIONS = ['Dalam Progres', 'Selesai'] as const;

export const POSITIVE_DEVIATION_TIERS = [
  { id: 'pos-0', range: '0%', status: 'Sesuai target', severity: 'optimal' as const },
  { id: 'pos-1', range: '0–5%', status: 'Deviasi rendah', severity: 'low' as const },
  { id: 'pos-2', range: '5–10%', status: 'Deviasi sedang', severity: 'moderate' as const },
  { id: 'pos-3', range: '10–20%', status: 'Deviasi tinggi', severity: 'high' as const },
  { id: 'pos-4', range: 'Di atas 20%', status: 'Deviasi sangat tinggi', severity: 'critical' as const },
];

export const NEGATIVE_DEVIATION_TIERS = [
  { id: 'neg-1', range: '0% sampai -5%', status: 'Terkendali', severity: 'optimal' as const },
  { id: 'neg-2', range: '-5% sampai -10%', status: 'Rendah', severity: 'low' as const },
  { id: 'neg-3', range: '-10% sampai -20%', status: 'Sedang', severity: 'moderate' as const },
  { id: 'neg-4', range: '-20% sampai -30%', status: 'Tinggi', severity: 'high' as const },
  { id: 'neg-5', range: 'Di bawah -30%', status: 'Sangat Tinggi', severity: 'critical' as const },
];

export function calculateDeviation(realisasi: number, rencana: number): number {
  const diff = realisasi - rencana;
  return Math.round(diff * 100) / 100;
}

export function classifyDeviation(deviasi: number): DeviationClassification {
  const val = Math.round(deviasi * 100) / 100;

  if (val === 0) {
    return {
      direction: 'target',
      tierId: 'pos-0',
      statusLabel: 'Sesuai target',
      rangeLabel: '0%',
      severity: 'optimal',
      description: 'Realisasi kinerja fisik tepat sejajar dengan kurva rencana kerja mingguan.',
    };
  }

  if (val > 0) {
    if (val <= 5) {
      return {
        direction: 'positif',
        tierId: 'pos-1',
        statusLabel: 'Deviasi rendah',
        rangeLabel: '0–5%',
        severity: 'low',
        description: 'Realisasi melampaui target rencana dalam rentang wajar (surplus progres ringan).',
      };
    }
    if (val <= 10) {
      return {
        direction: 'positif',
        tierId: 'pos-2',
        statusLabel: 'Deviasi sedang',
        rangeLabel: '5–10%',
        severity: 'moderate',
        description: 'Percepatan realisasi cukup signifikan di atas jadwal rencana; perlu verifikasi mutu lapangan.',
      };
    }
    if (val <= 20) {
      return {
        direction: 'positif',
        tierId: 'pos-3',
        statusLabel: 'Deviasi tinggi',
        rangeLabel: '10–20%',
        severity: 'high',
        description: 'Surplus progres tinggi melampaui kurva S; pastikan kesesuaian spesifikasi teknis & administrasi.',
      };
    }
    return {
      direction: 'positif',
      tierId: 'pos-4',
      statusLabel: 'Deviasi sangat tinggi',
      rangeLabel: 'Di atas 20%',
      severity: 'critical',
      description: 'Anomali percepatan di atas 20%; disarankan audit kesesuaian bobot rencana dan mutu fisik.',
    };
  }

  // Negative deviation (< 0)
  if (val >= -5) {
    return {
      direction: 'negatif',
      tierId: 'neg-1',
      statusLabel: 'Terkendali',
      rangeLabel: '0% sampai -5%',
      severity: 'optimal',
      description: 'Keterlambatan masih dalam batas toleransi terkendali; pengawasan rutin tetap dijalankan.',
    };
  }
  if (val >= -10) {
    return {
      direction: 'negatif',
      tierId: 'neg-2',
      statusLabel: 'Rendah',
      rangeLabel: '-5% sampai -10%',
      severity: 'low',
      description: 'Terjadi keterlambatan ringan; koordinasikan percepatan jadwal kerja dengan konsultan pengawas.',
    };
  }
  if (val >= -20) {
    return {
      direction: 'negatif',
      tierId: 'neg-3',
      statusLabel: 'Sedang',
      rangeLabel: '-10% sampai -20%',
      severity: 'moderate',
      description: 'Deviasi negatif kategori sedang; perlu rapat pembuktian (Show Cause Meeting) dan mitigasi kendala.',
    };
  }
  if (val >= -30) {
    return {
      direction: 'negatif',
      tierId: 'neg-4',
      statusLabel: 'Tinggi',
      rangeLabel: '-20% sampai -30%',
      severity: 'high',
      description: 'Risiko keterlambatan tinggi; lakukan pendampingan pengamanan strategis intensif dan evaluasi kontrak.',
    };
  }
  return {
    direction: 'negatif',
    tierId: 'neg-5',
    statusLabel: 'Sangat Tinggi',
    rangeLabel: 'Di bawah -30%',
    severity: 'critical',
    description: 'Deviasi kritis di bawah -30% (kritis/terlambat berat); potensi wanprestasi memerlukan atensi khusus intelijen PPS.',
  };
}

export function getSeverityColorClasses(severity: DeviationClassification['severity']) {
  switch (severity) {
    case 'optimal':
      return {
        text: 'text-emerald-400',
        bg: 'bg-emerald-500/10',
        border: 'border-emerald-500/30',
        accent: '#10B981',
      };
    case 'low':
      return {
        text: 'text-teal-400',
        bg: 'bg-teal-500/10',
        border: 'border-teal-500/30',
        accent: '#14B8A6',
      };
    case 'moderate':
      return {
        text: 'text-amber-400',
        bg: 'bg-amber-500/10',
        border: 'border-amber-500/30',
        accent: '#F59E0B',
      };
    case 'high':
      return {
        text: 'text-orange-400',
        bg: 'bg-orange-500/10',
        border: 'border-orange-500/30',
        accent: '#F97316',
      };
    case 'critical':
      return {
        text: 'text-rose-400',
        bg: 'bg-rose-500/10',
        border: 'border-rose-500/30',
        accent: '#F43F5E',
      };
  }
}

export function formatRupiah(amount: number): string {
  const hasDecimals = Math.abs(amount % 1) > 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  }).format(amount);
}

export function formatShortRupiah(amount: number): string {
  if (amount >= 1_000_000_000_000) {
    return `Rp ${(amount / 1_000_000_000_000).toFixed(2).replace('.', ',')} Triliun`;
  }
  if (amount >= 1_000_000_000) {
    return `Rp ${(amount / 1_000_000_000).toFixed(2).replace('.', ',')} Miliar`;
  }
  if (amount >= 1_000_000) {
    return `Rp ${(amount / 1_000_000).toFixed(1).replace('.', ',')} Juta`;
  }
  return formatRupiah(amount);
}

export function formatDateID(isoDate: string): string {
  if (!isoDate) return '-';
  const date = new Date(isoDate + 'T00:00:00');
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatMonthLabel(ym: string): string {
  if (!ym || ym === 'all') return 'Semua Bulan';
  const [year, month] = ym.split('-').map(Number);
  if (!year || !month) return ym;
  const date = new Date(year, month - 1, 1);
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function getMonthKey(isoDate: string): string {
  if (!isoDate || isoDate.length < 7) return '';
  return isoDate.slice(0, 7);
}

export function groupRecordsByProject(records: ProgressRecord[]): ProjectSummary[] {
  const map = new Map<string, ProgressRecord[]>();
  for (const rec of records) {
    const key = `${rec.nomorKontrak.trim().toLowerCase()}::${rec.namaProyek.trim().toLowerCase()}`;
    const existing = map.get(key) || [];
    existing.push(rec);
    map.set(key, existing);
  }

  const summaries: ProjectSummary[] = [];
  for (const [projectKey, recs] of map.entries()) {
    const sorted = [...recs].sort((a, b) => a.mingguKe - b.mingguKe);
    const latest = sorted[sorted.length - 1];
    const hasCompleted = sorted.some((r) => r.statusPekerjaan === 'Selesai');
    summaries.push({
      projectKey,
      namaProyek: latest.namaProyek,
      nomorKontrak: latest.nomorKontrak,
      penanggungJawab: latest.penanggungJawab,
      nilaiKontrak: latest.nilaiKontrak,
      tanggalAwalKontrak: latest.tanggalAwalKontrak,
      tanggalSelesaiKontrak: latest.tanggalSelesaiKontrak,
      konsultanPengawas: latest.konsultanPengawas,
      latestRecord: latest,
      records: sorted,
      latestStatus: hasCompleted && latest.statusPekerjaan === 'Selesai' ? 'Selesai' : latest.statusPekerjaan,
    });
  }

  return summaries.sort((a, b) => a.namaProyek.localeCompare(b.namaProyek));
}

export function exportRecordsToCSV(records: ProgressRecord[]): void {
  const headers = [
    'Nama Proyek',
    'Penanggung Jawab Proyek',
    'Nomor Kontrak',
    'Nilai Kontrak (Rp)',
    'Tanggal Awal Kontrak',
    'Tanggal Selesai Kontrak',
    'Konsultan Pengawas',
    'Minggu Ke',
    'Tanggal Mulai Progres',
    'Tanggal Selesai Progres',
    'Uraian Pekerjaan',
    'Rencana Kerja (%)',
    'Realisasi Kinerja (%)',
    'Deviasi (%)',
    'Status Deviasi',
    'Kategori Kendala',
    'Uraian Kendala',
    'Status Pekerjaan',
  ];

  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = records.map((r) => {
    const cls = classifyDeviation(r.deviasi);
    return [
      r.namaProyek,
      r.penanggungJawab,
      r.nomorKontrak,
      r.nilaiKontrak,
      r.tanggalAwalKontrak,
      r.tanggalSelesaiKontrak,
      r.konsultanPengawas,
      r.mingguKe,
      r.tanggalMulaiProgres,
      r.tanggalSelesaiProgres,
      r.uraianPekerjaan,
      r.rencanaKerja.toFixed(2),
      r.realisasiKinerja.toFixed(2),
      r.deviasi.toFixed(2),
      cls.statusLabel,
      r.kendalaKategori,
      r.kendalaUraian.join(' | '),
      r.statusPekerjaan,
    ]
      .map(escapeCsv)
      .join(',');
  });

  const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `monitoring-pps-kejari-kebumen-${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
