import { useState } from 'react';
import { parseManifestJson } from '../../lib/manifestManager';
import type { VerificationManifest } from '../../types/manifest';
import { FileDropzone } from '../studio/FileDropzone';

interface ManualManifestDropzoneProps {
  loadedManifest: VerificationManifest | null;
  onManifestLoaded: (manifest: VerificationManifest) => void;
  onVerifyUrlInput: (rawUrl: string) => void;
  hasUrlPayload: boolean;
}

export function ManualManifestDropzone({
  loadedManifest,
  onManifestLoaded,
  onVerifyUrlInput,
  hasUrlPayload,
}: ManualManifestDropzoneProps) {
  const [error, setError] = useState<string | null>(null);
  const [manualUrl, setManualUrl] = useState('');

  const handleFile = async (file: File) => {
    setError(null);
    try {
      const text = await file.text();
      const parsed = parseManifestJson(text);
      onManifestLoaded(parsed);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'File manifest.json tidak dapat dibaca.'
      );
    }
  };

  return (
    <div className="space-y-lg">
      <p className="text-body-sm text-body-mid">
        Unggah file <code className="font-mono">manifest.json</code> langsung dari
        perangkat Anda untuk memverifikasi sertifikat secara offline tanpa akses
        jaringan.
      </p>

      <FileDropzone
        label="Unggah manifest.json Lokal"
        helperText="Klik atau seret file manifest (.json) ke sini"
        dragOverLabel="Lepas file manifest.json di sini"
        accept=".json,application/json"
        onFileSelected={handleFile}
      />

      {loadedManifest && (
        <div className="rounded-sm border border-hairline bg-surface-subtle p-md text-caption space-y-xxs">
          <div className="font-semibold text-ink">
            Manifest aktif: {loadedManifest.eventName}
          </div>
          <div className="font-mono text-caption-mono text-body-mid">
            Slug: {loadedManifest.eventSlug} • {loadedManifest.hashes.length} hash
            terdaftar
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-sm border border-accent-red bg-surface-subtle p-md text-body-sm text-accent-red">
          {error}
        </div>
      )}

      {!hasUrlPayload && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (manualUrl.trim()) {
              onVerifyUrlInput(manualUrl.trim());
            }
          }}
          className="pt-md border-t border-hairline space-y-sm"
        >
          <label className="block">
            <span className="block text-caption font-medium text-ink mb-xs">
              Atau tempel tautan verifikasi QR secara manual
            </span>
            <div className="flex flex-col sm:flex-row gap-sm">
              <input
                type="text"
                value={manualUrl}
                onChange={(e) => setManualUrl(e.target.value)}
                placeholder="Tempel tautan verifikasi QR di sini"
                className="flex-1 h-[38px] rounded-sm border border-hairline bg-canvas px-md font-mono text-caption-mono text-ink placeholder:text-mute focus:outline-none focus:ring-2 focus:ring-accent-blue-info"
              />
              <button
                type="submit"
                className="h-[38px] inline-flex items-center justify-center whitespace-nowrap rounded-sm bg-primary text-on-primary hover:bg-ink-strong px-lg text-body-sm-strong transition-colors shrink-0"
              >
                Periksa
              </button>
            </div>
          </label>
        </form>
      )}
    </div>
  );
}
