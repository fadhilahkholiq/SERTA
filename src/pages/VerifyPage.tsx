import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { NavBar } from '../components/layout/NavBar';
import { CameraIcon, FileTextIcon, ShieldCheckIcon } from '../components/ui/Icons';
import { ManualManifestDropzone } from '../components/verify/ManualManifestDropzone';
import { QrCameraScanner } from '../components/verify/QrCameraScanner';
import { VerificationCard } from '../components/verify/VerificationCard';
import { parseVerificationUrl } from '../lib/crypto';
import {
  parseManifestJson,
  verifyQrAgainstManifest,
} from '../lib/manifestManager';
import { usePageSeo } from '../lib/usePageSeo';
import type {
  DecodedQrUrl,
  VerificationManifest,
  VerificationResult,
} from '../types/manifest';

export function VerifyPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<'camera' | 'offline'>('camera');
  const [isLoading, setIsLoading] = useState(false);
  const [manualManifest, setManualManifest] = useState<VerificationManifest | null>(null);
  const [result, setResult] = useState<VerificationResult | null>(null);

  const hasQuery = location.search.trim().length > 1;

  usePageSeo({
    title: 'Verifikasi Keaslian Sertifikat — SERTA',
    description:
      'Pindai kode QR atau unggah file verifikasi untuk mengecek keaslian sertifikat secara cepat dan aman.',
    path: '/verify',
    noindex: hasQuery,
  });

  // Auto-verify whenever URL query parameters change
  useEffect(() => {
    if (!hasQuery) {
      setResult(null);
      return;
    }

    let cancelled = false;
    const decoded = parseVerificationUrl(location.search);

    if (!decoded) {
      setResult({
        status: 'invalid_qr',
        reason:
          'Format tautan QR tidak valid atau tidak lengkap. Pastikan kode QR berasal dari SERTA.',
      });
      return;
    }

    const runVerification = async (
      qr: DecodedQrUrl,
      overrideManual: VerificationManifest | null
    ) => {
      if (overrideManual) {
        const res = await verifyQrAgainstManifest({
          decoded: qr,
          manifest: overrideManual,
          manifestSource: 'manual',
        });
        if (!cancelled) setResult(res);
        return;
      }

      setIsLoading(true);
      try {
        const targetUrl = qr.externalManifestUrl
          ? qr.externalManifestUrl
          : `/registry/${encodeURIComponent(qr.eventSlug)}.json`;

        const response = await fetch(targetUrl, {
          mode: qr.externalManifestUrl ? 'cors' : 'same-origin',
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const text = await response.text();
        const manifest = parseManifestJson(text);
        const verified = await verifyQrAgainstManifest({
          decoded: qr,
          manifest,
          manifestSource: qr.externalManifestUrl ? 'external' : 'registry',
        });
        if (!cancelled) {
          setResult(verified);
        }
      } catch {
        if (!cancelled) {
          setResult({
            status: 'manifest_unavailable',
            reason: qr.externalManifestUrl
              ? `Manifest eksternal tidak dapat diakses atau diblokir CORS. Anda tetap dapat mengunggah file manifest.json secara manual di bawah.`
              : `Manifest acara "${qr.eventSlug}" tidak ditemukan di registri statis (/registry/${qr.eventSlug}.json). Unggah file manifest.json lokal di tab Verifikasi Offline.`,
            decoded: qr,
            manifestSource: qr.externalManifestUrl ? 'external' : 'registry',
          });
          setActiveTab('offline');
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void runVerification(decoded, manualManifest);

    return () => {
      cancelled = true;
    };
  }, [location.search, hasQuery, manualManifest]);

  const handleQrOrUrlInput = (rawText: string) => {
    const trimmed = rawText.trim();
    const parsed = parseVerificationUrl(trimmed);
    if (parsed) {
      const idx = trimmed.indexOf('?');
      if (idx >= 0) {
        navigate(`/verify${trimmed.slice(idx)}`);
        return;
      }
    }
    if (trimmed.startsWith('?')) {
      navigate(`/verify${trimmed}`);
      return;
    }
    setResult({
      status: 'invalid_qr',
      reason: 'Tautan atau QR yang dipindai bukan format verifikasi SERTA yang valid.',
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <NavBar />

      <main className="flex-1 w-full max-w-[680px] mx-auto px-lg py-[48px] space-y-2xl">
        {/* Top Heading when opened directly without QR query */}
        {!hasQuery && !result && (
          <div className="space-y-sm">
            <div className="inline-flex items-center gap-xs rounded-sm border border-hairline bg-surface-subtle px-md py-xs">
              <ShieldCheckIcon className="w-3.5 h-3.5 text-accent-green-text" />
              <span className="font-mono text-caption-mono uppercase text-ink">
                VERIFIKASI KEASLIAN SERTIFIKAT
              </span>
            </div>
            <h1 className="text-display-md text-ink">
              Periksa Keabsahan QR Tanpa Menyimpan Data Pribadi
            </h1>
            <p className="text-body-md text-body">
              Pindai kode QR pada sertifikat menggunakan kamera atau verifikasi secara
              offline dengan mengunggah <code className="font-mono">manifest.json</code>{' '}
              resmi dari penyelenggara.
            </p>
          </div>
        )}

        {/* Loading indicator during manifest fetch */}
        {isLoading && (
          <div className="rounded-md border border-hairline bg-surface-subtle p-2xl text-center space-y-xs">
            <div className="text-body-sm-strong text-ink">
              Memeriksa manifest verifikasi...
            </div>
            <div className="font-mono text-caption-mono text-body-mid">
              Menghitung ulang SHA-256 di browser
            </div>
          </div>
        )}

        {/* Verification Result Card */}
        {!isLoading && result && <VerificationCard result={result} />}

        {/* Secondary Verification Tools: Camera Scanner & Offline Manifest Dropzone */}
        <section className="rounded-md border border-hairline bg-canvas overflow-hidden">
          <div className="grid grid-cols-2 border-b border-hairline bg-surface-subtle">
            <button
              type="button"
              onClick={() => setActiveTab('camera')}
              className={`relative h-[44px] flex items-center justify-center gap-xs whitespace-nowrap px-md text-body-sm-strong transition-colors ${
                activeTab === 'camera'
                  ? 'bg-canvas text-ink'
                  : 'text-body-mid hover:text-ink'
              }`}
            >
              <CameraIcon className="w-4 h-4" />
              <span>Pindai QR Kamera</span>
              {activeTab === 'camera' && (
                <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-primary" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('offline')}
              className={`relative h-[44px] flex items-center justify-center gap-xs whitespace-nowrap px-md text-body-sm-strong border-l border-hairline transition-colors ${
                activeTab === 'offline'
                  ? 'bg-canvas text-ink'
                  : 'text-body-mid hover:text-ink'
              }`}
            >
              <FileTextIcon className="w-4 h-4" />
              <span>Verifikasi Offline</span>
              {activeTab === 'offline' && (
                <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-primary" />
              )}
            </button>
          </div>

          <div className="p-2xl">
            {activeTab === 'camera' ? (
              <QrCameraScanner onQrDetected={handleQrOrUrlInput} />
            ) : (
              <ManualManifestDropzone
                loadedManifest={manualManifest}
                onManifestLoaded={(manifest) => setManualManifest(manifest)}
                onVerifyUrlInput={handleQrOrUrlInput}
                hasUrlPayload={hasQuery}
              />
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
