import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Database,
  FilePlus2,
  LayoutDashboard,
  Menu,
  Shield,
  X,
} from 'lucide-react';
import { DashboardView } from './components/DashboardView';
import { DatabaseView } from './components/DatabaseView';
import { InputDataView } from './components/InputDataView';
import { ProgressRecord } from './types/pps';

type ActiveTab = 'dashboard' | 'input' | 'database';

const STORAGE_KEY = 'kejari_kebumen_pps_records_prod_v1';
const LOGO_SRC = '/assets/aistudio/LOGO_INTEL_KEJAKSAAN__1__b65216b2.png';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const [records, setRecords] = useState<ProgressRecord[]>(() => {
    try {
      localStorage.removeItem('kejari_kebumen_pps_records_v1');
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch {
      // fallback to empty database
    }
    return [];
  });

  const [editingRecord, setEditingRecord] = useState<ProgressRecord | null>(null);
  const [prefillProjectKey, setPrefillProjectKey] = useState<string | undefined>(undefined);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch {
      // ignore quota error
    }
  }, [records]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const handleSaveRecord = (record: ProgressRecord, isEdit: boolean) => {
    setRecords((prev) => {
      if (isEdit) {
        return prev.map((r) => (r.id === record.id ? record : r));
      }
      return [...prev, record];
    });
    setEditingRecord(null);
    setPrefillProjectKey(undefined);
    setToastMessage(
      isEdit
        ? `Perubahan progres Minggu ke-${record.mingguKe} (${record.namaProyek}) berhasil disimpan.`
        : `Laporan progres Minggu ke-${record.mingguKe} (${record.namaProyek}) berhasil ditambahkan ke basis data.`
    );
    setActiveTab('dashboard');
  };

  const handleDeleteRecord = (id: string) => {
    setRecords((prev) => prev.filter((r) => r.id !== id));
    setToastMessage('Entri progres berhasil dihapus dari basis data.');
  };

  const handleEditRecord = (record: ProgressRecord) => {
    setEditingRecord(record);
    setPrefillProjectKey(undefined);
    setActiveTab('input');
  };

  const handleNavigateToInput = (projectKey?: string) => {
    setEditingRecord(null);
    setPrefillProjectKey(projectKey);
    setActiveTab('input');
    setMobileNavOpen(false);
  };

  const navItems: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'input',
      label: 'Input Data',
      icon: <FilePlus2 className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'database',
      label: 'Database',
      icon: <Database className="h-4 w-4 shrink-0" />,
    },
  ];

  return (
    <div className="intel-grid-bg flex bg-[#070B12] text-slate-100">
      {/* Desktop Left Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-800/80 bg-[#0A0F1A] lg:flex">
        <div className="flex items-center gap-3 border-b border-slate-800/80 px-5 py-5">
          {!logoError ? (
            <img
              src={LOGO_SRC}
              alt="Logo Intelijen Kejaksaan - Indera Sakti Adhyaksa"
              referrerPolicy="no-referrer"
              onError={() => setLogoError(true)}
              className="h-11 w-11 shrink-0 object-contain"
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-amber-500/40 bg-emerald-900/50 text-amber-400">
              <Shield className="h-6 w-6" />
            </div>
          )}
          <div className="min-w-0">
            <div className="truncate text-xs font-bold tracking-wide text-amber-300">
              INDERA SAKTI ADHYAKSA
            </div>
            <div className="truncate text-[11px] text-slate-400">
              Seksi Intelijen · Kejari Kebumen
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5 px-3 py-5" aria-label="Menu Utama Portal">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'input') {
                    setEditingRecord(null);
                    setPrefillProjectKey(undefined);
                  }
                  setActiveTab(item.id);
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border border-transparent text-slate-400 hover:bg-slate-800/50 hover:text-slate-100'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800/80 p-4 text-[11px] leading-relaxed text-slate-500">
          <div className="font-medium text-slate-300">Pengamanan Proyek Strategis</div>
          <p className="mt-1">
            Pemantauan terpadu kurva rencana, realisasi kinerja, dan mitigasi deviasi di wilayah hukum Kabupaten Kebumen.
          </p>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            className="flex h-full w-64 flex-col border-r border-slate-800 bg-[#0A0F1A]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-4">
              <div className="flex items-center gap-2.5">
                {!logoError ? (
                  <img
                    src={LOGO_SRC}
                    alt="Logo Intelijen Kejaksaan"
                    referrerPolicy="no-referrer"
                    onError={() => setLogoError(true)}
                    className="h-9 w-9 object-contain"
                  />
                ) : (
                  <Shield className="h-7 w-7 text-amber-400" />
                )}
                <span className="text-xs font-bold text-amber-300">KEJARI KEBUMEN</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1.5 px-3 py-4">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id === 'input') {
                        setEditingRecord(null);
                        setPrefillProjectKey(undefined);
                      }
                      setActiveTab(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-100'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Institutional Header */}
        <header className="border-b border-slate-800/80 bg-[#0A0F1A]/95 backdrop-blur-md lg:sticky lg:top-0 lg:z-30">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Buka menu navigasi"
                className="rounded-lg border border-slate-800 p-2 text-slate-300 hover:bg-slate-800 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>

              {!logoError ? (
                <img
                  src={LOGO_SRC}
                  alt="Logo Kejaksaan Negeri Kebumen - Indera Sakti Adhyaksa"
                  referrerPolicy="no-referrer"
                  onError={() => setLogoError(true)}
                  className="h-9 w-9 shrink-0 object-contain sm:h-10 sm:w-10 lg:hidden"
                />
              ) : (
                <Shield className="h-8 w-8 shrink-0 text-amber-400 lg:hidden" />
              )}

              <div className="min-w-0">
                <div className="text-[11px] font-bold tracking-wide text-amber-300 sm:text-xs">
                  KEJAKSAAN NEGERI KEBUMEN
                </div>
                <h1 className="text-sm font-bold leading-tight tracking-tight text-slate-100 sm:text-base lg:text-lg">
                  Portal Monitoring Intelijen
                </h1>
                <div className="text-[11px] font-medium text-emerald-300 sm:text-xs">
                  Pengamanan Proyek Strategis
                </div>
              </div>
            </div>

            <div className="hidden items-center gap-3 shrink-0 sm:flex">
              {activeTab !== 'input' && (
                <button
                  type="button"
                  onClick={() => handleNavigateToInput()}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 whitespace-nowrap shrink-0"
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  <span>Input Progres</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Toast Notification */}
        {toastMessage && (
          <div className="mx-auto mt-4 w-full max-w-[1440px] px-4 sm:px-6">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-300">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{toastMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setToastMessage(null)}
                className="rounded p-1 text-emerald-300/80 hover:bg-emerald-500/20"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Active View Viewport */}
        <main className="mx-auto w-full max-w-[1440px] px-4 pt-5 pb-4 sm:px-6 lg:pt-6 lg:pb-4">
          {activeTab === 'dashboard' && (
            <DashboardView
              records={records}
              logoUrl={LOGO_SRC}
              onNavigateToInput={handleNavigateToInput}
              onNavigateToDatabase={() => setActiveTab('database')}
            />
          )}

          {activeTab === 'input' && (
            <InputDataView
              records={records}
              editingRecord={editingRecord}
              prefillProjectKey={prefillProjectKey}
              onSaveRecord={handleSaveRecord}
              onCancelEdit={() => {
                setEditingRecord(null);
                setActiveTab('database');
              }}
            />
          )}

          {activeTab === 'database' && (
            <DatabaseView
              records={records}
              onEditRecord={handleEditRecord}
              onDeleteRecord={handleDeleteRecord}
              onNavigateToInput={() => handleNavigateToInput()}
            />
          )}
        </main>

        {/* Clean Minimal Institutional Footer */}
        <footer className="border-t border-slate-800/60 bg-[#080C15] px-4 pt-4 pb-20 sm:px-6 lg:py-4">
          <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-2 text-xs text-slate-500 sm:flex-row sm:items-center">
            <span>
              Kejaksaan Negeri Kebumen · Bidang Intelijen — Monitoring Pengamanan Proyek Strategis (PPS)
            </span>
            <span className="font-mono-tabular text-slate-400">
              Total Entri Tersimpan: {records.length}
            </span>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi Cepat Seluler"
        className="fixed inset-x-0 bottom-0 z-40 flex h-14 items-center justify-around border-t border-slate-800 bg-[#0A0F1A]/95 backdrop-blur-md lg:hidden"
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === 'input') {
                  setEditingRecord(null);
                  setPrefillProjectKey(undefined);
                }
                setActiveTab(item.id);
              }}
              className={`flex h-full flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                isActive ? 'text-emerald-400' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
