import { useNavigate } from 'react-router-dom';
import { NavBar } from '../components/layout/NavBar';
import { CenterStage } from '../components/studio/CenterStage';
import { ExportProgressModal } from '../components/studio/ExportProgressModal';
import { LeftRail } from '../components/studio/LeftRail';
import { RightInspector } from '../components/studio/RightInspector';
import { ToastContainer } from '../components/ui/ToastContainer';
import { usePageSeo } from '../lib/usePageSeo';
import { useStudioStore } from '../store/useStudioStore';

export function StudioPage() {
  const navigate = useNavigate();
  const isDemoMode = useStudioStore((s) => s.isDemoMode);
  const mobileTab = useStudioStore((s) => s.mobileTab);
  const setMobileTab = useStudioStore((s) => s.setMobileTab);
  const resetEmptyWorkspace = useStudioStore((s) => s.resetEmptyWorkspace);

  usePageSeo({
    title: isDemoMode
      ? 'Demo Instan — SERTA Studio Sertifikat'
      : 'Studio Sertifikat — SERTA',
    description: isDemoMode
      ? 'Coba langsung membuat sertifikat dengan 20 peserta contoh dan verifikasi QR resmi di SERTA.'
      : 'Unggah desain sertifikat PDF atau gambar, atur nama peserta dari CSV, dan unduh massal langsung di browser.',
    path: isDemoMode ? '/demo' : '/studio',
  });

  return (
    <div className="w-full h-[100dvh] flex flex-col bg-canvas text-ink overflow-hidden">
      <NavBar compact />

      {/* Demo Sandbox Banner (only shown when hydrated via /demo) */}
      {isDemoMode && (
        <div className="min-h-[34px] w-full bg-accent-yellow text-primary px-lg sm:px-xl py-xs flex flex-wrap items-center justify-between gap-sm border-b border-hairline shrink-0">
          <span className="text-caption sm:text-body-sm-strong">
            Mode Demo Aktif — Menggunakan template PDF &amp; 20 peserta contoh yang
            terhubung ke manifest verifikasi publik.
          </span>
          <button
            type="button"
            onClick={() => {
              resetEmptyWorkspace();
              navigate('/studio');
            }}
            className="h-[26px] inline-flex items-center whitespace-nowrap rounded-sm border border-primary bg-canvas px-md text-caption font-semibold text-primary hover:bg-surface-subtle transition-colors shrink-0"
          >
            Mulai Proyek Kosong
          </button>
        </div>
      )}

      {/* Mobile / Tablet Pane Switcher (< 1024px) */}
      <div className="grid grid-cols-3 border-b border-hairline bg-canvas lg:hidden shrink-0">
        {(
          [
            { id: 'data', label: 'Data' },
            { id: 'kanvas', label: 'Kanvas' },
            { id: 'properti', label: 'Properti' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMobileTab(tab.id)}
            className={`relative h-[40px] flex items-center justify-center text-body-sm-strong border-r last:border-r-0 border-hairline ${
              mobileTab === tab.id ? 'text-ink' : 'text-body-mid'
            }`}
          >
            {tab.label}
            {mobileTab === tab.id && (
              <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-primary" />
            )}
          </button>
        ))}
      </div>

      {/* Desktop 3-Pane Split Grid / Mobile Active Tab */}
      <main className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        <div
          className={`${
            mobileTab === 'data' ? 'flex' : 'hidden'
          } lg:flex flex-col min-h-0 h-full shrink-0`}
        >
          <LeftRail />
        </div>

        <div
          className={`${
            mobileTab === 'kanvas' ? 'flex' : 'hidden'
          } lg:flex flex-1 min-w-0 min-h-0 h-full`}
        >
          <CenterStage />
        </div>

        <div
          className={`${
            mobileTab === 'properti' ? 'flex' : 'hidden'
          } lg:flex flex-col min-h-0 h-full shrink-0`}
        >
          <RightInspector />
        </div>
      </main>

      <ExportProgressModal />
      <ToastContainer />
    </div>
  );
}
