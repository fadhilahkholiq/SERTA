import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { NavBar } from '../components/layout/NavBar';
import { parseParticipantsCsv } from '../lib/csvParser';
import { parseManifestJson } from '../lib/manifestManager';
import { parseProjectConfig } from '../lib/projectSerializer';
import { loadTemplateFromBytes } from '../lib/templateLoader';
import { usePageSeo } from '../lib/usePageSeo';
import { useStudioStore } from '../store/useStudioStore';
import { StudioPage } from './StudioPage';

export function DemoPage() {
  usePageSeo({
    title: 'Demo Instan — SERTA Studio Sertifikat',
    description:
      'Coba langsung membuat sertifikat dengan 20 peserta contoh dan verifikasi QR resmi di SERTA.',
    path: '/demo',
  });
  const hydrateDemoWorkspace = useStudioStore((s) => s.hydrateDemoWorkspace);
  const isDemoMode = useStudioStore((s) => s.isDemoMode);
  const template = useStudioStore((s) => s.template);

  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(() => isDemoMode && Boolean(template));

  useEffect(() => {
    let cancelled = false;

    const bootstrapDemo = async () => {
      try {
        const [pdfRes, csvRes, projectRes, manifestRes] = await Promise.all([
          fetch('/samples/sample-template.pdf'),
          fetch('/samples/sample-participants.csv'),
          fetch('/samples/sample-project.serta.json'),
          fetch('/registry/demo-2026.json'),
        ]);

        if (!pdfRes.ok || !csvRes.ok || !projectRes.ok || !manifestRes.ok) {
          throw new Error('Gagal memuat aset contoh demo dari server statis.');
        }

        const [pdfBytes, csvText, projectText, manifestText] = await Promise.all([
          pdfRes.arrayBuffer(),
          csvRes.text(),
          projectRes.text(),
          manifestRes.text(),
        ]);

        const [{ asset }, csvParsed, projectConfig, manifest] = await Promise.all([
          loadTemplateFromBytes({
            fileName: 'sample-template.pdf',
            mimeType: 'application/pdf',
            bytes: pdfBytes,
          }),
          Promise.resolve(parseParticipantsCsv(csvText)),
          Promise.resolve(parseProjectConfig(projectText)),
          Promise.resolve(parseManifestJson(manifestText)),
        ]);

        if (cancelled) return;

        hydrateDemoWorkspace({
          template: asset,
          csvFileName: 'sample-participants.csv',
          headers: csvParsed.headers,
          participants: csvParsed.participants,
          projectConfig: {
            ...projectConfig,
            verificationBaseUrl: window.location.origin,
          },
          manifest,
        });

        setReady(true);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Terjadi kesalahan saat menyiapkan Mode Demo.'
          );
        }
      }
    };

    if (!ready) {
      void bootstrapDemo();
    }

    return () => {
      cancelled = true;
    };
  }, [hydrateDemoWorkspace, ready]);

  if (error) {
    return (
      <div className="min-h-screen flex flex-col bg-canvas text-ink">
        <NavBar />
        <main className="flex-1 flex items-center justify-center p-lg">
          <div className="max-w-[520px] w-full rounded-md border border-hairline bg-canvas p-2xl space-y-md">
            <p className="text-eyebrow-uppercase-sm uppercase text-accent-red">
              GAGAL MEMUAT DEMO
            </p>
            <h1 className="text-display-sm text-ink">Mode Demo Tidak Tersedia</h1>
            <p className="text-body-sm text-body">{error}</p>
            <Link
              to="/studio"
              className="inline-flex items-center justify-center rounded-sm bg-primary text-on-primary px-xl py-md text-button-md"
            >
              Buka Studio Kosong
            </Link>
          </div>
        </main>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="min-h-screen flex flex-col bg-canvas text-ink">
        <NavBar compact />
        <main className="flex-1 flex items-center justify-center p-lg bg-surface-subtle">
          <div className="rounded-md border border-hairline bg-canvas p-2xl text-center space-y-xs">
            <div className="text-body-md-strong text-ink">
              Menyiapkan Sandbox Demo...
            </div>
            <div className="font-mono text-caption-mono text-body-mid">
              Memuat template PDF vektor, 20 peserta, dan manifest demo-2026
            </div>
          </div>
        </main>
      </div>
    );
  }

  return <StudioPage />;
}
