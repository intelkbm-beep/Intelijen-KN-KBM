export type KendalaCategory =
  | 'Tidak Ada Kendala'
  | 'Kendala Administratif'
  | 'Kendala Teknis'
  | 'Kendala Non Teknis'
  | 'Kendala Manajerial'
  | 'Kendala Hukum';

export type WorkStatus = 'Dalam Progres' | 'Selesai';

export interface ProgressRecord {
  id: string;
  namaProyek: string;
  penanggungJawab: string;
  nilaiKontrak: number;
  nomorKontrak: string;
  tanggalAwalKontrak: string;
  tanggalSelesaiKontrak: string;
  konsultanPengawas: string;
  mingguKe: number;
  tanggalMulaiProgres: string;
  tanggalSelesaiProgres: string;
  uraianPekerjaan: string;
  rencanaKerja: number;
  realisasiKinerja: number;
  deviasi: number;
  kendalaKategori: KendalaCategory;
  kendalaUraian: string[];
  statusPekerjaan: WorkStatus;
  createdAt: string;
}

export interface ProjectSummary {
  projectKey: string;
  namaProyek: string;
  nomorKontrak: string;
  penanggungJawab: string;
  nilaiKontrak: number;
  tanggalAwalKontrak: string;
  tanggalSelesaiKontrak: string;
  konsultanPengawas: string;
  latestRecord: ProgressRecord;
  records: ProgressRecord[];
  latestStatus: WorkStatus;
}

export interface DeviationClassification {
  direction: 'target' | 'positif' | 'negatif';
  tierId: string;
  statusLabel: string;
  rangeLabel: string;
  severity: 'optimal' | 'low' | 'moderate' | 'high' | 'critical';
  description: string;
}
