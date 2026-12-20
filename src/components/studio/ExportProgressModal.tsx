import { triggerBlobDownload } from '../../lib/downloadHelper';
import { serializeManifestJson } from '../../lib/manifestManager';
import { useStudioStore } from '../../store/useStudioStore';
import { CheckIcon, CloseIcon, DownloadIcon } from '../ui/Icons';

export function ExportProgressModal() {
  const exportJob = useStudioStore((s) => s.exportJob);
  const importedManifest = useStudioStore((s) => s.importedManifest);
  const revokedEntries = useStudioStore((s) => s.revokedEntries);
  const cancelExportJob = useStudioStore((s) => s.cancelExportJob);
  const closeExportModal = useStudioStore((s) => s.closeExportModal);
  const pushToast = useStudioStore((s) => s.pushToast);

  if (!exportJob.isOpen) return null;

  const pct =
    exportJob.total > 0
      ? Math.min(100, Math.round((exportJob.completed / exportJob.total) * 100))
      : 0;

  const handleDownloadArtifact = () => {
    if (!exportJob.result) return;
    triggerBlobDownload(
      exportJob.result.artifactBytes,
      exportJob.result.artifactMime,
      exportJob.result.artifactFileName
    );
    pushToast('success', `Mengunduh ${exportJob.result.artifactFileName}`);
  };

  const handleDownloadManifest = () => {
    if (!exportJob.result) return;
    const json = serializeManifestJson(exportJob.result.manifest);
    triggerBlobDownload(
      json,
      'application/json',
      `${exportJob.result.manifest.eventSlug}.json`
    );
    pushToast('success', `Manifest ${exportJob.result.manifest.eventSlug}.json diunduh.`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Proses Ekspor Sertifikat"
      className="fixed inset-0 z-50 flex items-center justify-center p-lg bg-[rgba(8,8,8,0.45)]"
    >
      <div className="w-full max-w-[480px] rounded-md border border-hairline bg-canvas p-2xl shadow-elevated space-y-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-md">
          <div>
            <p className="text-eyebrow-uppercase-sm uppercase text-body-mid">
              {exportJob.isRunning
                ? 'MEMPROSES DI WEB WORKER'
                : exportJob.error
                  ? 'PROSES DIHENTIKAN'
                  : 'EKSPOR SELESAI'}
            </p>
            <h2 className="text-display-sm text-ink mt-xxs">
              {exportJob.isRunning
                ? 'Membuat Sertifikat...'
                : exportJob.error
                  ? 'Gagal Memproses Batch'
                  : 'Sertifikat Siap Diunduh'}
            </h2>
          </div>

          {!exportJob.isRunning && (
            <button
              type="button"
              onClick={closeExportModal}
              aria-label="Tutup jendela ekspor"
              className="text-mute hover:text-ink p-xs"
            >
              <CloseIcon className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Running State */}
        {exportJob.isRunning && (
          <div className="space-y-md">
            <div className="h-[8px] w-full rounded-xs bg-surface-subtle overflow-hidden">
              <div
                style={{ width: `${pct}%` }}
                className="h-full bg-primary transition-[width] duration-150"
              />
            </div>

            <div className="flex items-center justify-between font-mono text-caption-mono text-body-mid">
              <span>
                {exportJob.completed} / {exportJob.total} sertifikat
              </span>
              <span>
                {exportJob.itemsPerSec > 0
                  ? `~${exportJob.itemsPerSec} file/dtk`
                  : 'Menghitung...'}
              </span>
            </div>

            {exportJob.currentName && (
              <div className="rounded-sm border border-hairline bg-surface-subtle px-md py-sm text-caption text-ink truncate">
                Sedang merender: <strong>{exportJob.currentName}</strong>
              </div>
            )}

            <div className="flex justify-end pt-sm">
              <button
                type="button"
                onClick={cancelExportJob}
                className="rounded-sm border border-accent-red bg-canvas px-lg py-sm text-body-sm-strong text-accent-red hover:bg-surface-subtle transition-colors"
              >
                Batalkan
              </button>
            </div>
          </div>
        )}

        {/* Error / Cancelled State */}
        {!exportJob.isRunning && exportJob.error && (
          <div className="space-y-lg">
            <div className="rounded-sm border border-accent-red bg-surface-subtle p-md text-body-sm text-accent-red">
              {exportJob.error}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={closeExportModal}
                className="rounded-sm border border-hairline bg-canvas px-lg py-sm text-body-sm-strong text-ink hover:bg-surface-subtle"
              >
                Tutup
              </button>
            </div>
          </div>
        )}

        {/* Completed State */}
        {!exportJob.isRunning && exportJob.result && (
          <div className="space-y-lg">
            <div className="rounded-sm border border-hairline bg-surface-subtle p-md space-y-xs">
              <div className="flex items-center gap-xs text-accent-green-text text-body-sm-strong">
                <CheckIcon className="w-4 h-4" />
                <span>
                  {exportJob.result.generatedHashes.length} sertifikat dibuat dalam{' '}
                  {(exportJob.result.durationMs / 1000).toFixed(2)} detik
                </span>
              </div>
              <div className="font-mono text-caption-mono text-body-mid">
                File: {exportJob.result.artifactFileName}
              </div>

              {importedManifest && (
                <div className="pt-xs mt-xs border-t border-hairline font-mono text-caption-mono text-ink">
                  Mode Revisi: {exportJob.result.generatedHashes.length} hash
                  digabungkan
                  {revokedEntries.length > 0
                    ? `, ${revokedEntries.length} hash lama dicabut`
                    : ''}
                  .
                </div>
              )}
            </div>

            <div className="rounded-sm border border-hairline bg-canvas p-md text-caption text-body">
              <strong>Cara mengaktifkan verifikasi QR:</strong> Unggah file{' '}
              <code className="font-mono">{exportJob.result.manifest.eventSlug}.json</code>{' '}
              ke folder statis <code className="font-mono">/registry/</code> atau
              hosting HTTPS eksternal Anda. File ini hanya berisi hash SHA-256 (0 data
              pribadi).
            </div>

            <div className="flex flex-col sm:flex-row gap-sm">
              <button
                type="button"
                onClick={handleDownloadArtifact}
                className="flex-1 h-[40px] inline-flex items-center justify-center gap-sm whitespace-nowrap rounded-sm bg-primary text-on-primary hover:bg-ink-strong px-lg text-body-sm-strong transition-colors"
              >
                <DownloadIcon className="w-4 h-4 shrink-0" />
                <span>Unduh Sertifikat</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadManifest}
                className="flex-1 h-[40px] inline-flex items-center justify-center gap-sm whitespace-nowrap rounded-sm border border-hairline bg-canvas text-ink hover:bg-surface-subtle hover:border-ink px-lg text-body-sm-strong transition-colors"
              >
                <span>Unduh manifest.json</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
