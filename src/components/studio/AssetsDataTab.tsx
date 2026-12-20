import { useRef, useState } from 'react';
import { parseParticipantsCsvFile } from '../../lib/csvParser';
import { triggerBlobDownload } from '../../lib/downloadHelper';
import { sanitizeFilename } from '../../lib/filename';
import { computeRevocationHash, parseManifestJson } from '../../lib/manifestManager';
import { parseProjectConfig, serializeProjectConfig } from '../../lib/projectSerializer';
import { loadTemplateFile } from '../../lib/templateLoader';
import { useStudioStore } from '../../store/useStudioStore';
import { LockIcon, TrashIcon } from '../ui/Icons';
import { Select } from '../ui/Select';
import { FileDropzone } from './FileDropzone';

export function AssetsDataTab() {
  const template = useStudioStore((s) => s.template);
  const templateWarning = useStudioStore((s) => s.templateWarning);
  const csvFileName = useStudioStore((s) => s.csvFileName);
  const csvHeaders = useStudioStore((s) => s.csvHeaders);
  const participants = useStudioStore((s) => s.participants);
  const projectConfig = useStudioStore((s) => s.projectConfig);
  const importedManifest = useStudioStore((s) => s.importedManifest);
  const revokedEntries = useStudioStore((s) => s.revokedEntries);

  const setTemplate = useStudioStore((s) => s.setTemplate);
  const setCsvData = useStudioStore((s) => s.setCsvData);
  const updateColumnMapping = useStudioStore((s) => s.updateColumnMapping);
  const loadProjectConfig = useStudioStore((s) => s.loadProjectConfig);
  const importManifest = useStudioStore((s) => s.importManifest);
  const exitRevisionMode = useStudioStore((s) => s.exitRevisionMode);
  const addRevokedEntry = useStudioStore((s) => s.addRevokedEntry);
  const removeRevokedEntry = useStudioStore((s) => s.removeRevokedEntry);
  const pushToast = useStudioStore((s) => s.pushToast);

  const projectInputRef = useRef<HTMLInputElement>(null);
  const manifestInputRef = useRef<HTMLInputElement>(null);

  const [typoCertId, setTypoCertId] = useState('');
  const [typoName, setTypoName] = useState('');
  const [typoRole, setTypoRole] = useState('');

  const handleTemplateUpload = async (file: File) => {
    try {
      const { asset, warning } = await loadTemplateFile(file);
      setTemplate(asset, warning);
      pushToast('success', `Template "${asset.fileName}" berhasil dimuat.`);
    } catch (err) {
      pushToast(
        'error',
        err instanceof Error ? err.message : 'Gagal memuat file template.'
      );
    }
  };

  const handleCsvUpload = async (file: File) => {
    try {
      const parsed = await parseParticipantsCsvFile(file);
      setCsvData({
        fileName: file.name,
        headers: parsed.headers,
        participants: parsed.participants,
        suggestedMapping: parsed.suggestedMapping,
      });
      if (parsed.warnings.length > 0) {
        pushToast('info', parsed.warnings[0]!);
      } else {
        pushToast(
          'success',
          `${parsed.participants.length} peserta berhasil dimuat dari "${file.name}".`
        );
      }
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Gagal membaca file CSV.');
    }
  };

  const handleProjectImport = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = parseProjectConfig(text);
      loadProjectConfig(parsed);
      pushToast('success', `Konfigurasi proyek "${file.name}" dimuat.`);
    } catch (err) {
      pushToast(
        'error',
        err instanceof Error ? err.message : 'Gagal membaca file .serta.json.'
      );
    }
  };

  const handleProjectExport = () => {
    const json = serializeProjectConfig(projectConfig);
    const slug = sanitizeFilename(projectConfig.eventSlug, 'proyek');
    triggerBlobDownload(json, 'application/json', `${slug}.serta.json`);
    pushToast('success', `File proyek ${slug}.serta.json diunduh.`);
  };

  const handleManifestImport = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = parseManifestJson(text);
      importManifest(parsed);
      pushToast(
        'success',
        `Mode Revisi aktif: salt & metadata dikunci dari "${file.name}".`
      );
    } catch (err) {
      pushToast(
        'error',
        err instanceof Error ? err.message : 'Gagal membaca file manifest.json.'
      );
    }
  };

  const handleAddRevocation = async () => {
    if (!importedManifest) return;
    if (!typoCertId.trim() || !typoName.trim()) {
      pushToast('error', 'Isi ID Sertifikat dan Nama Lama untuk mencabut hash typo.');
      return;
    }

    const hash = await computeRevocationHash({
      certId: typoCertId,
      name: typoName,
      role: typoRole,
      lockedSalt: importedManifest.salt,
    });

    addRevokedEntry({
      certId: typoCertId.trim(),
      name: typoName.trim(),
      role: typoRole.trim(),
      hash,
    });

    setTypoCertId('');
    setTypoName('');
    setTypoRole('');
    pushToast('info', 'Hash typo lama ditambahkan ke daftar pencabutan saat ekspor.');
  };

  return (
    <div className="p-md space-y-lg overflow-y-auto h-full">
      {/* 1. Template Sertifikat */}
      <section className="space-y-sm">
        <div className="flex items-center justify-between gap-sm">
          <h2 className="text-eyebrow-uppercase-sm uppercase text-body-mid">
            1. Template Sertifikat
          </h2>
          {template && (
            <span className="font-mono text-caption-mono text-body-mid whitespace-nowrap">
              {template.kind === 'pdf' ? 'PDF Vektor' : 'Gambar'}
            </span>
          )}
        </div>

        <FileDropzone
          compact
          label="Unggah PDF, PNG, atau JPG"
          helperText="Klik atau seret file template ke sini"
          dragOverLabel="Lepas file PDF/PNG di sini"
          accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
          onFileSelected={handleTemplateUpload}
        />

        {template && (
          <div className="rounded-sm border border-hairline bg-surface-subtle p-sm text-caption space-y-xxs">
            <div className="font-medium text-ink truncate">{template.fileName}</div>
            <div className="font-mono text-[11px] text-body-mid">
              {Math.round(template.naturalWidth)} × {Math.round(template.naturalHeight)}{' '}
              {template.kind === 'pdf' ? 'pt' : 'px'} • {template.pageCount} hal
            </div>
          </div>
        )}

        {templateWarning && (
          <div className="rounded-sm border border-hairline bg-surface-subtle p-sm text-caption text-body">
            {templateWarning}
          </div>
        )}
      </section>

      {/* 2. Data Peserta CSV */}
      <section className="space-y-sm pt-md border-t border-hairline">
        <div className="flex items-center justify-between gap-sm">
          <h2 className="text-eyebrow-uppercase-sm uppercase text-body-mid">
            2. Data Peserta (CSV)
          </h2>
          {participants.length > 0 && (
            <span className="font-mono text-caption-mono text-ink-strong whitespace-nowrap">
              {participants.length} baris
            </span>
          )}
        </div>

        <FileDropzone
          compact
          label="Unggah Daftar Peserta (.csv)"
          helperText="Pemisah koma (,) atau titik koma (;)"
          dragOverLabel="Lepas file CSV di sini"
          accept=".csv,text/csv"
          onFileSelected={handleCsvUpload}
        />

        {csvFileName && (
          <div className="rounded-sm border border-hairline bg-surface-subtle p-sm text-caption text-body-mid truncate">
            Aktif: <span className="text-ink font-medium">{csvFileName}</span>
          </div>
        )}

        {csvHeaders.length > 0 && (
          <div className="space-y-sm pt-xs">
            <div className="text-caption text-body-mid font-medium">
              Pemetaan Kolom Verifikasi
            </div>
            <div className="grid grid-cols-1 gap-sm">
              <label className="block">
                <span className="block text-caption text-body-mid mb-xxs">
                  Kolom Nama Utama
                </span>
                <Select
                  compact
                  value={projectConfig.columnMapping.nameColumn}
                  onChange={(e) => updateColumnMapping({ nameColumn: e.target.value })}
                >
                  {csvHeaders.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </Select>
              </label>

              <label className="block">
                <span className="block text-caption text-body-mid mb-xxs">
                  Kolom Peran (Opsional)
                </span>
                <Select
                  compact
                  value={projectConfig.columnMapping.roleColumn ?? ''}
                  onChange={(e) =>
                    updateColumnMapping({
                      roleColumn: e.target.value || undefined,
                    })
                  }
                >
                  <option value="">— Tidak ada —</option>
                  {csvHeaders.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </Select>
              </label>

              <label className="block">
                <span className="block text-caption text-body-mid mb-xxs">
                  Kolom ID Sertifikat (Opsional)
                </span>
                <Select
                  compact
                  value={projectConfig.columnMapping.certIdColumn ?? ''}
                  onChange={(e) =>
                    updateColumnMapping({
                      certIdColumn: e.target.value || undefined,
                    })
                  }
                >
                  <option value="">— Buat Otomatis (CERT-001) —</option>
                  {csvHeaders.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </Select>
              </label>
            </div>
          </div>
        )}
      </section>

      {/* 3. Simpan / Muat Proyek (.serta.json) */}
      <section className="space-y-sm pt-md border-t border-hairline">
        <h2 className="text-eyebrow-uppercase-sm uppercase text-body-mid">
          3. Proyek (.serta.json)
        </h2>
        <input
          ref={projectInputRef}
          type="file"
          accept=".json,.serta.json,application/json"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) await handleProjectImport(f);
          }}
        />
        <div className="grid grid-cols-2 gap-sm">
          <button
            type="button"
            onClick={() => projectInputRef.current?.click()}
            className="h-[34px] inline-flex items-center justify-center whitespace-nowrap rounded-sm border border-hairline bg-canvas px-sm text-caption font-medium text-ink hover:bg-surface-subtle hover:border-ink transition-colors"
          >
            Muat Proyek
          </button>
          <button
            type="button"
            onClick={handleProjectExport}
            className="h-[34px] inline-flex items-center justify-center whitespace-nowrap rounded-sm border border-hairline bg-canvas px-sm text-caption font-medium text-ink hover:bg-surface-subtle hover:border-ink transition-colors"
          >
            Simpan Proyek
          </button>
        </div>
      </section>

      {/* 4. Mode Revisi (manifest.json) */}
      <section className="space-y-sm pt-md border-t border-hairline pb-md">
        <div className="flex items-center justify-between gap-sm">
          <h2 className="text-eyebrow-uppercase-sm uppercase text-body-mid">
            4. Mode Revisi
          </h2>
          {importedManifest && (
            <span className="inline-flex items-center gap-xs rounded-sm bg-accent-yellow px-sm py-xxs text-[11px] font-semibold text-primary whitespace-nowrap">
              <LockIcon className="w-3 h-3" />
              Salt Terkunci
            </span>
          )}
        </div>

        <input
          ref={manifestInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) await handleManifestImport(f);
          }}
        />

        {!importedManifest ? (
          <div className="space-y-sm">
            <p className="text-caption text-body-mid">
              Impor <code className="font-mono">manifest.json</code> lama untuk revisi
              typo atau peserta susulan.
            </p>
            <button
              type="button"
              onClick={() => manifestInputRef.current?.click()}
              className="w-full h-[34px] inline-flex items-center justify-center whitespace-nowrap rounded-sm border border-hairline bg-canvas px-md text-caption font-medium text-ink hover:bg-surface-subtle hover:border-ink transition-colors"
            >
              Impor manifest.json Lama
            </button>
          </div>
        ) : (
          <div className="space-y-sm rounded-md border border-hairline bg-surface-subtle p-md">
            <div className="space-y-xxs text-caption">
              <div className="font-semibold text-ink truncate">
                {importedManifest.eventName}
              </div>
              <div className="font-mono text-[11px] text-body-mid">
                Salt: {importedManifest.salt.slice(0, 12)}… •{' '}
                {importedManifest.hashes.length} hash
              </div>
            </div>

            <div className="space-y-xs pt-sm border-t border-hairline">
              <div className="text-caption font-medium text-ink">
                Cabut Hash Typo Lama (Opsional)
              </div>
              <input
                type="text"
                placeholder="ID Sertifikat (mis. CERT-002)"
                value={typoCertId}
                onChange={(e) => setTypoCertId(e.target.value)}
                className="w-full h-[32px] rounded-sm border border-hairline bg-canvas px-sm text-caption text-ink placeholder:text-mute focus:outline-none focus:ring-2 focus:ring-accent-blue-info"
              />
              <input
                type="text"
                placeholder="Nama salah sebelumnya"
                value={typoName}
                onChange={(e) => setTypoName(e.target.value)}
                className="w-full h-[32px] rounded-sm border border-hairline bg-canvas px-sm text-caption text-ink placeholder:text-mute focus:outline-none focus:ring-2 focus:ring-accent-blue-info"
              />
              <input
                type="text"
                placeholder="Peran lama (opsional)"
                value={typoRole}
                onChange={(e) => setTypoRole(e.target.value)}
                className="w-full h-[32px] rounded-sm border border-hairline bg-canvas px-sm text-caption text-ink placeholder:text-mute focus:outline-none focus:ring-2 focus:ring-accent-blue-info"
              />
              <button
                type="button"
                onClick={handleAddRevocation}
                className="w-full h-[32px] inline-flex items-center justify-center whitespace-nowrap rounded-sm border border-accent-red bg-canvas px-sm text-caption font-medium text-accent-red hover:bg-surface-subtle transition-colors"
              >
                Tambah ke Pencabutan
              </button>
            </div>

            {revokedEntries.length > 0 && (
              <div className="space-y-xs">
                <div className="text-caption text-accent-red font-medium">
                  Dicabut saat ekspor ({revokedEntries.length}):
                </div>
                <ul className="space-y-xs">
                  {revokedEntries.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex items-center justify-between gap-sm rounded-sm border border-hairline bg-canvas px-sm py-xs text-caption"
                    >
                      <span className="truncate text-ink">
                        {entry.certId} — {entry.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeRevokedEntry(entry.id)}
                        aria-label="Hapus dari daftar pencabutan"
                        className="text-accent-red hover:text-ink shrink-0"
                      >
                        <TrashIcon className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <button
              type="button"
              onClick={exitRevisionMode}
              className="w-full h-[32px] inline-flex items-center justify-center whitespace-nowrap rounded-sm border border-hairline bg-canvas px-sm text-caption text-body-mid hover:text-ink hover:border-ink transition-colors"
            >
              Keluar Mode Revisi
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
