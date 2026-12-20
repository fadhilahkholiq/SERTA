import { useRef, useState } from 'react';
import {
  getAllAvailableFonts,
  registerCustomFontFile,
} from '../../lib/fontRegistry';
import { loadSignatureImageLayer } from '../../lib/imageLayerLoader';
import { useStudioStore } from '../../store/useStudioStore';
import type { TextAlignment } from '../../types/certificate';
import {
  DownloadIcon,
  FileTextIcon,
  LayersIcon,
  LockIcon,
  PenToolIcon,
  PlusIcon,
  QrIcon,
  TrashIcon,
  UploadIcon,
} from '../ui/Icons';
import { Select } from '../ui/Select';

export function RightInspector() {
  const template = useStudioStore((s) => s.template);
  const csvHeaders = useStudioStore((s) => s.csvHeaders);
  const participants = useStudioStore((s) => s.participants);
  const projectConfig = useStudioStore((s) => s.projectConfig);
  const selectedLayerId = useStudioStore((s) => s.selectedLayerId);
  const importedManifest = useStudioStore((s) => s.importedManifest);
  const outputFormat = useStudioStore((s) => s.outputFormat);
  const batchPackaging = useStudioStore((s) => s.batchPackaging);

  const setSelectedLayerId = useStudioStore((s) => s.setSelectedLayerId);
  const updateTextLayer = useStudioStore((s) => s.updateTextLayer);
  const addTextLayer = useStudioStore((s) => s.addTextLayer);
  const removeTextLayer = useStudioStore((s) => s.removeTextLayer);
  const addImageLayer = useStudioStore((s) => s.addImageLayer);
  const updateImageLayer = useStudioStore((s) => s.updateImageLayer);
  const removeImageLayer = useStudioStore((s) => s.removeImageLayer);
  const updateQrLayer = useStudioStore((s) => s.updateQrLayer);
  const updateProjectMeta = useStudioStore((s) => s.updateProjectMeta);
  const setOutputFormat = useStudioStore((s) => s.setOutputFormat);
  const setBatchPackaging = useStudioStore((s) => s.setBatchPackaging);
  const runExport = useStudioStore((s) => s.runExport);
  const pushToast = useStudioStore((s) => s.pushToast);

  const fontInputRef = useRef<HTMLInputElement>(null);
  const signatureInputRef = useRef<HTMLInputElement>(null);
  const [, setFontListVersion] = useState(0);

  const availableFonts = getAllAvailableFonts();
  const activeTextLayer = projectConfig.textLayers.find(
    (l) => l.id === selectedLayerId
  );
  const imageLayers = projectConfig.imageLayers ?? [];
  const activeImageLayer = imageLayers.find((l) => l.id === selectedLayerId);
  const columnOptions = Array.from(
    new Set([
      ...csvHeaders,
      projectConfig.columnMapping.nameColumn,
      ...(projectConfig.columnMapping.roleColumn
        ? [projectConfig.columnMapping.roleColumn]
        : []),
      'certId',
    ])
  ).filter(Boolean);

  const totalCount = participants.length;
  const selectedCount = participants.filter((p) => p.selected).length;
  const isPartialSelection = selectedCount > 0 && selectedCount < totalCount;
  const nativeHeight = template?.naturalHeight ?? 595;

  const handleCustomFontUpload = async (file: File) => {
    try {
      const descriptor = await registerCustomFontFile(file);
      setFontListVersion((v) => v + 1);
      if (activeTextLayer) {
        updateTextLayer(activeTextLayer.id, { fontId: descriptor.id });
      }
      pushToast('success', `Font "${descriptor.name}" berhasil ditambahkan.`);
    } catch (err) {
      pushToast(
        'error',
        err instanceof Error ? err.message : 'Gagal memuat file font kustom.'
      );
    }
  };

  const handlePrimaryExport = () => {
    if (batchPackaging === 'merged_pdf') {
      const target = isPartialSelection
        ? participants.filter((p) => p.selected)
        : participants;
      runExport('merged_pdf', target);
      return;
    }

    if (isPartialSelection) {
      runExport('partial_zip');
    } else {
      runExport('full_zip');
    }
  };

  return (
    <aside className="w-full lg:w-[290px] xl:w-[312px] 2xl:w-[328px] bg-canvas border-l border-hairline flex flex-col h-full min-h-0 shrink-0">
      {/* Scrollable Property Sections */}
      <div className="flex-1 overflow-y-auto min-h-0 divide-y divide-hairline">
        {/* Section 1: Daftar & Properti Layer Teks */}
        <section className="p-md space-y-sm">
          <div className="flex items-center justify-between gap-sm">
            <h2 className="inline-flex items-center gap-xs text-eyebrow-uppercase-sm uppercase text-body-mid">
              <LayersIcon className="w-3.5 h-3.5 text-ink" />
              <span>Layer Teks</span>
            </h2>
            <button
              type="button"
              onClick={() => addTextLayer(columnOptions[0] ?? 'nama')}
              className="h-[28px] inline-flex items-center gap-xs whitespace-nowrap rounded-sm border border-hairline bg-canvas px-sm text-caption font-medium text-ink hover:bg-surface-subtle hover:border-ink transition-colors"
            >
              <PlusIcon className="w-3.5 h-3.5" />
              <span>Tambah</span>
            </button>
          </div>

          {/* Layer Selector List */}
          <div className="space-y-xs">
            {projectConfig.textLayers.map((layer) => {
              const isSelected = selectedLayerId === layer.id;
              return (
                <div
                  key={layer.id}
                  className={`h-[32px] flex items-center justify-between gap-sm rounded-sm border px-sm text-caption ${
                    isSelected
                      ? 'border-accent-blue-info bg-surface-subtle text-ink font-semibold'
                      : 'border-hairline bg-canvas text-body hover:bg-surface-subtle'
                  }`}
                >
                  <label className="flex items-center gap-xs min-w-0 flex-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={layer.visible}
                      onChange={(e) =>
                        updateTextLayer(layer.id, { visible: e.target.checked })
                      }
                      aria-label={`Tampilkan layer ${layer.label}`}
                      className="w-3.5 h-3.5 accent-primary rounded-xs shrink-0"
                    />
                    <button
                      type="button"
                      onClick={() => setSelectedLayerId(layer.id)}
                      className="truncate text-left flex-1"
                    >
                      {layer.label}
                    </button>
                  </label>

                  {projectConfig.textLayers.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeTextLayer(layer.id)}
                      aria-label={`Hapus layer ${layer.label}`}
                      className="text-mute hover:text-accent-red shrink-0"
                    >
                      <TrashIcon className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Active Text Layer Inspector */}
          {activeTextLayer && (
            <div className="space-y-sm pt-sm border-t border-hairline">
              <div className="grid grid-cols-2 gap-sm">
                <label className="block min-w-0">
                  <span className="block text-caption text-body-mid mb-xxs truncate">
                    Label Layer
                  </span>
                  <input
                    type="text"
                    value={activeTextLayer.label}
                    onChange={(e) =>
                      updateTextLayer(activeTextLayer.id, { label: e.target.value })
                    }
                    className="w-full h-[32px] rounded-sm border border-hairline bg-canvas px-sm text-caption text-ink focus:outline-none focus:ring-2 focus:ring-accent-blue-info"
                  />
                </label>

                <label className="block min-w-0">
                  <span className="block text-caption text-body-mid mb-xxs truncate">
                    Kolom CSV
                  </span>
                  <Select
                    compact
                    value={activeTextLayer.columnKey}
                    onChange={(e) =>
                      updateTextLayer(activeTextLayer.id, { columnKey: e.target.value })
                    }
                  >
                    {columnOptions.map((col) => (
                      <option key={col} value={col}>
                        {col}
                      </option>
                    ))}
                  </Select>
                </label>
              </div>

              {/* Font Selector + Custom Upload */}
              <div className="space-y-xxs">
                <div className="flex items-center justify-between gap-sm">
                  <span className="text-caption text-body-mid">Jenis Font</span>
                  <input
                    ref={fontInputRef}
                    type="file"
                    accept=".ttf,.otf"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (f) await handleCustomFontUpload(f);
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => fontInputRef.current?.click()}
                    className="inline-flex items-center gap-xxs whitespace-nowrap text-caption text-accent-blue-info hover:text-accent-blue-deep font-medium"
                  >
                    <UploadIcon className="w-3 h-3" />
                    <span>Unggah .ttf/.otf</span>
                  </button>
                </div>

                <Select
                  compact
                  value={activeTextLayer.fontId}
                  onChange={(e) =>
                    updateTextLayer(activeTextLayer.id, { fontId: e.target.value })
                  }
                >
                  {availableFonts.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </Select>
              </div>

              {/* Base & Min Font Size */}
              <div className="grid grid-cols-2 gap-sm">
                <label className="block min-w-0">
                  <span className="block text-caption text-body-mid mb-xxs whitespace-nowrap truncate">
                    Dasar ({Math.round(activeTextLayer.fontSizeRatio * nativeHeight)}pt)
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={25}
                    step={0.2}
                    value={Number((activeTextLayer.fontSizeRatio * 100).toFixed(1))}
                    onChange={(e) => {
                      const pct = Math.max(0.8, Math.min(25, Number(e.target.value) || 4));
                      updateTextLayer(activeTextLayer.id, {
                        fontSizeRatio: Number((pct / 100).toFixed(4)),
                      });
                    }}
                    className="w-full h-[32px] rounded-sm border border-hairline bg-canvas px-sm font-mono text-caption-mono text-ink focus:outline-none focus:ring-2 focus:ring-accent-blue-info"
                  />
                </label>

                <label className="block min-w-0">
                  <span className="block text-caption text-body-mid mb-xxs whitespace-nowrap truncate">
                    Min ({Math.round(activeTextLayer.minFontSizeRatio * nativeHeight)}pt)
                  </span>
                  <input
                    type="number"
                    min={0.5}
                    max={15}
                    step={0.2}
                    value={Number((activeTextLayer.minFontSizeRatio * 100).toFixed(1))}
                    onChange={(e) => {
                      const pct = Math.max(
                        0.5,
                        Math.min(15, Number(e.target.value) || 2)
                      );
                      updateTextLayer(activeTextLayer.id, {
                        minFontSizeRatio: Number((pct / 100).toFixed(4)),
                      });
                    }}
                    className="w-full h-[32px] rounded-sm border border-hairline bg-canvas px-sm font-mono text-caption-mono text-ink focus:outline-none focus:ring-2 focus:ring-accent-blue-info"
                  />
                </label>
              </div>

              {/* Max Width */}
              <label className="block">
                <div className="flex items-center justify-between text-caption text-body-mid mb-xxs">
                  <span>Batas Lebar Maksimal</span>
                  <span className="font-mono text-caption-mono text-ink">
                    {Math.round(activeTextLayer.maxWidth * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={96}
                  value={Math.round(activeTextLayer.maxWidth * 100)}
                  onChange={(e) =>
                    updateTextLayer(activeTextLayer.id, {
                      maxWidth: Number(e.target.value) / 100,
                    })
                  }
                  className="w-full accent-primary cursor-pointer"
                />
              </label>

              {/* Alignment (full-width 3-button control for generous padding) */}
              <div>
                <span className="block text-caption text-body-mid mb-xs">
                  Perataan Teks
                </span>
                <div className="grid grid-cols-3 gap-xs">
                  {(
                    [
                      { val: 'left', label: 'Kiri' },
                      { val: 'center', label: 'Tengah' },
                      { val: 'right', label: 'Kanan' },
                    ] as Array<{ val: TextAlignment; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() =>
                        updateTextLayer(activeTextLayer.id, { align: opt.val })
                      }
                      className={`h-[32px] inline-flex items-center justify-center rounded-sm border px-md text-caption font-medium whitespace-nowrap transition-colors ${
                        activeTextLayer.align === opt.val
                          ? 'border-primary bg-primary text-on-primary'
                          : 'border-hairline bg-canvas text-body-mid hover:text-ink hover:border-ink'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Color + Uppercase */}
              <div className="grid grid-cols-2 gap-sm items-end">
                <label className="block min-w-0">
                  <span className="block text-caption text-body-mid mb-xxs">
                    Warna Teks
                  </span>
                  <div className="h-[32px] flex items-center gap-xs rounded-sm border border-hairline bg-canvas px-xs">
                    <input
                      type="color"
                      value={activeTextLayer.color}
                      onChange={(e) =>
                        updateTextLayer(activeTextLayer.id, { color: e.target.value })
                      }
                      className="w-5 h-5 border-0 bg-transparent p-0 cursor-pointer shrink-0"
                    />
                    <input
                      type="text"
                      value={activeTextLayer.color}
                      onChange={(e) =>
                        updateTextLayer(activeTextLayer.id, { color: e.target.value })
                      }
                      className="w-full min-w-0 font-mono text-[11px] text-ink bg-transparent focus:outline-none"
                    />
                  </div>
                </label>

                <label className="h-[32px] inline-flex items-center gap-xs rounded-sm border border-hairline bg-canvas px-sm text-caption text-ink cursor-pointer hover:border-ink">
                  <input
                    type="checkbox"
                    checked={Boolean(activeTextLayer.uppercase)}
                    onChange={(e) =>
                      updateTextLayer(activeTextLayer.id, {
                        uppercase: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-primary rounded-xs shrink-0"
                  />
                  <span className="truncate">Kapital</span>
                </label>
              </div>

              <div className="rounded-sm bg-surface-subtle border border-hairline px-sm py-xs font-mono text-[11px] text-body-mid flex items-center justify-between">
                <span>X: {activeTextLayer.x.toFixed(3)}</span>
                <span>Y: {activeTextLayer.y.toFixed(3)}</span>
                <span>W: {activeTextLayer.maxWidth.toFixed(2)}</span>
              </div>
            </div>
          )}
        </section>

        {/* Section 2: Layer Gambar Tanda Tangan / Stempel */}
        <section className="p-md space-y-sm">
          <div className="flex items-center justify-between gap-sm">
            <h2 className="inline-flex items-center gap-xs text-eyebrow-uppercase-sm uppercase text-body-mid">
              <PenToolIcon className="w-3.5 h-3.5 text-ink" />
              <span>Tanda Tangan (PNG)</span>
            </h2>
            <input
              ref={signatureInputRef}
              type="file"
              accept=".png,.jpg,.jpeg,image/png,image/jpeg"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (!f) return;
                try {
                  const layer = await loadSignatureImageLayer(f);
                  addImageLayer(layer);
                  pushToast(
                    'success',
                    `Tanda tangan "${layer.label}" ditambahkan ke kanvas.`
                  );
                } catch (err) {
                  pushToast(
                    'error',
                    err instanceof Error
                      ? err.message
                      : 'Gagal memuat gambar tanda tangan.'
                  );
                }
              }}
            />
            <button
              type="button"
              onClick={() => signatureInputRef.current?.click()}
              className="h-[28px] inline-flex items-center gap-xs whitespace-nowrap rounded-sm border border-hairline bg-canvas px-sm text-caption font-medium text-ink hover:bg-surface-subtle hover:border-ink transition-colors"
            >
              <UploadIcon className="w-3.5 h-3.5" />
              <span>Unggah PNG</span>
            </button>
          </div>

          {imageLayers.length === 0 ? (
            <p className="text-caption text-body-mid">
              Opsional: unggah tanda tangan atau stempel PNG transparan untuk ditaruh di
              atas kanvas.
            </p>
          ) : (
            <div className="space-y-xs">
              {imageLayers.map((imgLayer) => {
                const isSelected = selectedLayerId === imgLayer.id;
                return (
                  <div
                    key={imgLayer.id}
                    className={`h-[32px] flex items-center justify-between gap-sm rounded-sm border px-sm text-caption ${
                      isSelected
                        ? 'border-accent-blue-info bg-surface-subtle text-ink font-semibold'
                        : 'border-hairline bg-canvas text-body hover:bg-surface-subtle'
                    }`}
                  >
                    <label className="flex items-center gap-xs min-w-0 flex-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={imgLayer.visible}
                        onChange={(e) =>
                          updateImageLayer(imgLayer.id, { visible: e.target.checked })
                        }
                        aria-label={`Tampilkan gambar ${imgLayer.label}`}
                        className="w-3.5 h-3.5 accent-primary rounded-xs shrink-0"
                      />
                      <button
                        type="button"
                        onClick={() => setSelectedLayerId(imgLayer.id)}
                        className="truncate text-left flex-1"
                      >
                        {imgLayer.label}
                      </button>
                    </label>
                    <button
                      type="button"
                      onClick={() => removeImageLayer(imgLayer.id)}
                      aria-label={`Hapus gambar ${imgLayer.label}`}
                      className="text-mute hover:text-accent-red shrink-0"
                    >
                      <TrashIcon className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {activeImageLayer && (
            <div className="space-y-sm pt-sm border-t border-hairline">
              <label className="block">
                <span className="block text-caption text-body-mid mb-xxs">
                  Label Gambar
                </span>
                <input
                  type="text"
                  value={activeImageLayer.label}
                  onChange={(e) =>
                    updateImageLayer(activeImageLayer.id, { label: e.target.value })
                  }
                  className="w-full h-[32px] rounded-sm border border-hairline bg-canvas px-sm text-caption text-ink focus:outline-none focus:ring-2 focus:ring-accent-blue-info"
                />
              </label>

              <label className="block">
                <div className="flex items-center justify-between text-caption text-body-mid mb-xxs">
                  <span>Lebar Tanda Tangan</span>
                  <span className="font-mono text-caption-mono text-ink">
                    {Math.round(activeImageLayer.widthRatio * 100)}% lebar
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={50}
                  value={Math.round(activeImageLayer.widthRatio * 100)}
                  onChange={(e) =>
                    updateImageLayer(activeImageLayer.id, {
                      widthRatio: Number(e.target.value) / 100,
                    })
                  }
                  className="w-full accent-primary cursor-pointer"
                />
              </label>

              <div className="rounded-sm bg-surface-subtle border border-hairline px-sm py-xs font-mono text-[11px] text-body-mid flex items-center justify-between">
                <span>X: {activeImageLayer.x.toFixed(3)}</span>
                <span>Y: {activeImageLayer.y.toFixed(3)}</span>
                <span>W: {activeImageLayer.widthRatio.toFixed(2)}</span>
              </div>
            </div>
          )}
        </section>

        {/* Section 3: Pengaturan QR & Metadata Acara */}
        <section className="p-md space-y-sm">
          <div className="flex items-center justify-between gap-sm">
            <h2 className="inline-flex items-center gap-xs text-eyebrow-uppercase-sm uppercase text-body-mid">
              <QrIcon className="w-3.5 h-3.5 text-ink" />
              <span>QR &amp; Verifikasi</span>
            </h2>
            <label className="inline-flex items-center gap-xs text-caption font-medium text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={projectConfig.qrLayer.enabled}
                onChange={(e) => updateQrLayer({ enabled: e.target.checked })}
                className="w-4 h-4 accent-primary rounded-xs"
              />
              <span>Aktif</span>
            </label>
          </div>

          {projectConfig.qrLayer.enabled && (
            <div className="space-y-sm">
              <label className="block">
                <div className="flex items-center justify-between text-caption text-body-mid mb-xxs">
                  <span>Ukuran QR</span>
                  <span className="font-mono text-caption-mono text-ink">
                    {Math.round(projectConfig.qrLayer.sizeRatio * 100)}% lebar
                  </span>
                </div>
                <input
                  type="range"
                  min={6}
                  max={28}
                  value={Math.round(projectConfig.qrLayer.sizeRatio * 100)}
                  onChange={(e) =>
                    updateQrLayer({ sizeRatio: Number(e.target.value) / 100 })
                  }
                  className="w-full accent-primary cursor-pointer"
                />
              </label>

              <div className="grid grid-cols-2 gap-sm">
                <label className="block min-w-0">
                  <span className="block text-caption text-body-mid mb-xxs">
                    Warna Modul
                  </span>
                  <div className="h-[32px] flex items-center gap-xs rounded-sm border border-hairline bg-canvas px-xs">
                    <input
                      type="color"
                      value={projectConfig.qrLayer.foregroundColor}
                      onChange={(e) =>
                        updateQrLayer({ foregroundColor: e.target.value })
                      }
                      className="w-5 h-5 border-0 bg-transparent p-0 cursor-pointer shrink-0"
                    />
                    <span className="font-mono text-[11px] text-ink truncate">
                      {projectConfig.qrLayer.foregroundColor}
                    </span>
                  </div>
                </label>

                <label className="block min-w-0">
                  <span className="block text-caption text-body-mid mb-xxs">
                    Latar QR
                  </span>
                  <div className="h-[32px] flex items-center gap-xs rounded-sm border border-hairline bg-canvas px-xs">
                    <input
                      type="color"
                      value={projectConfig.qrLayer.backgroundColor}
                      onChange={(e) =>
                        updateQrLayer({ backgroundColor: e.target.value })
                      }
                      className="w-5 h-5 border-0 bg-transparent p-0 cursor-pointer shrink-0"
                    />
                    <span className="font-mono text-[11px] text-ink truncate">
                      {projectConfig.qrLayer.backgroundColor}
                    </span>
                  </div>
                </label>
              </div>
            </div>
          )}

          {/* Event Metadata */}
          <div className="space-y-sm pt-sm border-t border-hairline">
            <div className="flex items-center justify-between gap-sm">
              <span className="text-caption font-medium text-ink">Metadata Acara</span>
              {importedManifest && (
                <span className="inline-flex items-center gap-xxs rounded-xs bg-accent-yellow px-xs py-[2px] font-mono text-[10px] font-semibold text-primary whitespace-nowrap">
                  <LockIcon className="w-3 h-3" />
                  Terkunci
                </span>
              )}
            </div>

            <label className="block">
              <span className="block text-caption text-body-mid mb-xxs">
                Nama Acara
              </span>
              <input
                type="text"
                disabled={Boolean(importedManifest)}
                value={projectConfig.eventName}
                onChange={(e) => updateProjectMeta({ eventName: e.target.value })}
                className="w-full h-[32px] rounded-sm border border-hairline bg-canvas px-sm text-caption text-ink disabled:bg-surface-subtle disabled:text-body-mid focus:outline-none focus:ring-2 focus:ring-accent-blue-info"
              />
            </label>

            <label className="block">
              <span className="block text-caption text-body-mid mb-xxs">
                Penyelenggara
              </span>
              <input
                type="text"
                disabled={Boolean(importedManifest)}
                value={projectConfig.organizer}
                onChange={(e) => updateProjectMeta({ organizer: e.target.value })}
                className="w-full h-[32px] rounded-sm border border-hairline bg-canvas px-sm text-caption text-ink disabled:bg-surface-subtle disabled:text-body-mid focus:outline-none focus:ring-2 focus:ring-accent-blue-info"
              />
            </label>

            <div className="grid grid-cols-2 gap-sm">
              <label className="block min-w-0">
                <span className="block text-caption text-body-mid mb-xxs">
                  Slug Acara
                </span>
                <input
                  type="text"
                  disabled={Boolean(importedManifest)}
                  value={projectConfig.eventSlug}
                  onChange={(e) => updateProjectMeta({ eventSlug: e.target.value })}
                  className="w-full h-[32px] rounded-sm border border-hairline bg-canvas px-sm font-mono text-[11px] text-ink disabled:bg-surface-subtle disabled:text-body-mid focus:outline-none focus:ring-2 focus:ring-accent-blue-info"
                />
              </label>

              <label className="block min-w-0">
                <span className="block text-caption text-body-mid mb-xxs">
                  Tanggal Terbit
                </span>
                <input
                  type="date"
                  disabled={Boolean(importedManifest)}
                  value={projectConfig.issuedAt}
                  onChange={(e) => updateProjectMeta({ issuedAt: e.target.value })}
                  className="w-full h-[32px] rounded-sm border border-hairline bg-canvas px-xs font-mono text-[11px] text-ink disabled:bg-surface-subtle disabled:text-body-mid focus:outline-none focus:ring-2 focus:ring-accent-blue-info"
                />
              </label>
            </div>

            <label className="block">
              <span className="block text-caption text-body-mid mb-xxs">
                URL Manifest Eksternal (Opsional, HTTPS)
              </span>
              <input
                type="url"
                placeholder="https://contoh.com/manifest.json"
                value={projectConfig.externalManifestUrl ?? ''}
                onChange={(e) =>
                  updateProjectMeta({
                    externalManifestUrl: e.target.value.trim() || undefined,
                  })
                }
                className="w-full h-[32px] rounded-sm border border-hairline bg-canvas px-sm font-mono text-[11px] text-ink placeholder:text-mute focus:outline-none focus:ring-2 focus:ring-accent-blue-info"
              />
            </label>
          </div>
        </section>
      </div>

      {/* Pinned Bottom Export Footer */}
      <div className="border-t border-hairline bg-canvas p-md space-y-sm shrink-0">
        {/* Format & Packaging Toggles */}
        <div className="grid grid-cols-2 gap-sm">
          <div className="h-[30px] grid grid-cols-2 rounded-sm border border-hairline overflow-hidden">
            <button
              type="button"
              onClick={() => setOutputFormat('pdf')}
              className={`h-full text-caption font-medium whitespace-nowrap transition-colors ${
                outputFormat === 'pdf'
                  ? 'bg-primary text-on-primary'
                  : 'bg-canvas text-body-mid hover:text-ink'
              }`}
            >
              PDF
            </button>
            <button
              type="button"
              onClick={() => {
                setOutputFormat('png');
                if (batchPackaging === 'merged_pdf') {
                  setBatchPackaging('zip');
                }
              }}
              className={`h-full text-caption font-medium whitespace-nowrap border-l border-hairline transition-colors ${
                outputFormat === 'png'
                  ? 'bg-primary text-on-primary'
                  : 'bg-canvas text-body-mid hover:text-ink'
              }`}
            >
              PNG
            </button>
          </div>

          <div className="h-[30px] grid grid-cols-2 rounded-sm border border-hairline overflow-hidden">
            <button
              type="button"
              onClick={() => setBatchPackaging('zip')}
              className={`h-full text-[11px] font-medium whitespace-nowrap transition-colors ${
                batchPackaging === 'zip'
                  ? 'bg-primary text-on-primary'
                  : 'bg-canvas text-body-mid hover:text-ink'
              }`}
            >
              ZIP
            </button>
            <button
              type="button"
              onClick={() => {
                setBatchPackaging('merged_pdf');
                setOutputFormat('pdf');
              }}
              className={`h-full px-xs text-[11px] font-medium whitespace-nowrap border-l border-hairline transition-colors ${
                batchPackaging === 'merged_pdf'
                  ? 'bg-primary text-on-primary'
                  : 'bg-canvas text-body-mid hover:text-ink'
              }`}
            >
              Gabung
            </button>
          </div>
        </div>

        {/* Dynamic Primary Export CTA */}
        <button
          type="button"
          onClick={handlePrimaryExport}
          disabled={!template || totalCount === 0}
          className="w-full h-[38px] inline-flex items-center justify-center gap-xs whitespace-nowrap rounded-sm bg-primary text-on-primary hover:bg-ink-strong disabled:opacity-40 px-md text-body-sm-strong transition-colors"
        >
          <DownloadIcon className="w-4 h-4 shrink-0" />
          <span>
            {isPartialSelection
              ? `Unduh Terpilih (${selectedCount})`
              : `Generate Semua (${totalCount})`}
          </span>
        </button>

        {/* Secondary Single-File Quick Action */}
        <button
          type="button"
          onClick={() => runExport('single')}
          disabled={!template || totalCount === 0}
          className="w-full h-[32px] inline-flex items-center justify-center gap-xs whitespace-nowrap rounded-sm border border-hairline bg-canvas text-ink hover:bg-surface-subtle hover:border-ink disabled:opacity-40 px-md text-caption font-semibold transition-colors"
        >
          <FileTextIcon className="w-3.5 h-3.5 shrink-0" />
          <span>Unduh 1 File Ini (.{outputFormat})</span>
        </button>
      </div>
    </aside>
  );
}
