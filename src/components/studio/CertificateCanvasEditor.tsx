import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import QRCode from 'qrcode';
import { buildVerificationUrl, computeCertificateHash } from '../../lib/crypto';
import { ensureFontReadyForPreview, getFontDescriptor } from '../../lib/fontRegistry';
import {
  clampNormalized,
  resolveLayerText,
  resolveLayerTypography,
} from '../../lib/layoutMath';
import { loadTemplateFile } from '../../lib/templateLoader';
import { useStudioStore } from '../../store/useStudioStore';
import type { ParticipantRecord, TextLayer } from '../../types/certificate';
import { FileTextIcon } from '../ui/Icons';
import { FileDropzone } from './FileDropzone';

type DragMode =
  | { kind: 'move-text'; layerId: string; startClientX: number; startClientY: number; origX: number; origY: number }
  | { kind: 'resize-text-width'; layerId: string; side: 'left' | 'right'; startClientX: number; origMaxWidth: number; align: TextLayer['align'] }
  | { kind: 'resize-text-font'; layerId: string; startClientY: number; origFontRatio: number; minFontRatio: number }
  | { kind: 'move-image'; layerId: string; startClientX: number; startClientY: number; origX: number; origY: number }
  | { kind: 'resize-image'; layerId: string; startClientX: number; origWidthRatio: number }
  | { kind: 'move-qr'; startClientX: number; startClientY: number; origX: number; origY: number }
  | { kind: 'resize-qr'; startClientX: number; origSizeRatio: number };

const FALLBACK_PARTICIPANT: ParticipantRecord = {
  rowIndex: 0,
  certId: 'CERT-001',
  fields: {
    nama: 'Rina Kusuma Wardhani',
    peran: 'Peserta Workshop',
    cert_id: 'CERT-001',
  },
  selected: true,
};

function QrSvgPreview({
  value,
  fgColor,
  bgColor,
  quietZone,
}: {
  value: string;
  fgColor: string;
  bgColor: string;
  quietZone: number;
}) {
  const matrix = useMemo(() => {
    const qr = QRCode.create(value || 'https://serta.pages.dev/verify', {
      errorCorrectionLevel: 'M',
    });
    const size = qr.modules.size;
    const rects: Array<{ x: number; y: number }> = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (qr.modules.get(r, c)) {
          rects.push({ x: c, y: r });
        }
      }
    }
    return { size, rects };
  }, [value]);

  const quiet = Math.max(0, Math.round(quietZone));
  const total = matrix.size + quiet * 2;

  return (
    <svg
      viewBox={`0 0 ${total} ${total}`}
      className="w-full h-full block select-none pointer-events-none"
      shapeRendering="crispEdges"
    >
      <rect x={0} y={0} width={total} height={total} fill={bgColor} />
      {matrix.rects.map((cell, i) => (
        <rect
          key={i}
          x={cell.x + quiet}
          y={cell.y + quiet}
          width={1.02}
          height={1.02}
          fill={fgColor}
        />
      ))}
    </svg>
  );
}

export function CertificateCanvasEditor() {
  const template = useStudioStore((s) => s.template);
  const participants = useStudioStore((s) => s.participants);
  const projectConfig = useStudioStore((s) => s.projectConfig);
  const activeRowIndex = useStudioStore((s) => s.activeRowIndex);
  const selectedLayerId = useStudioStore((s) => s.selectedLayerId);
  const realQrPreview = useStudioStore((s) => s.realQrPreview);
  const zoomMode = useStudioStore((s) => s.zoomMode);
  const importedManifest = useStudioStore((s) => s.importedManifest);

  const setTemplate = useStudioStore((s) => s.setTemplate);
  const setSelectedLayerId = useStudioStore((s) => s.setSelectedLayerId);
  const updateTextLayer = useStudioStore((s) => s.updateTextLayer);
  const updateImageLayer = useStudioStore((s) => s.updateImageLayer);
  const updateQrLayer = useStudioStore((s) => s.updateQrLayer);
  const pushToast = useStudioStore((s) => s.pushToast);

  const stageRef = useRef<HTMLDivElement>(null);
  const artboardRef = useRef<HTMLDivElement>(null);
  const measureCtxRef = useRef<CanvasRenderingContext2D | null>(null);

  const [stageBox, setStageBox] = useState({ width: 800, height: 560 });
  const [fontLoadRevision, setFontLoadRevision] = useState(0);
  const [realQrUrl, setRealQrUrl] = useState<string>('');
  const [dragMode, setDragMode] = useState<DragMode | null>(null);

  const activeParticipant = useMemo(() => {
    if (participants.length === 0) return FALLBACK_PARTICIPANT;
    return (
      participants.find((p) => p.rowIndex === activeRowIndex) ??
      participants[0] ??
      FALLBACK_PARTICIPANT
    );
  }, [participants, activeRowIndex]);

  // Observe available stage dimensions for 'Fit' zoom mode
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect) {
        setStageBox({
          width: Math.max(240, rect.width - 48),
          height: Math.max(200, rect.height - 48),
        });
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Preload active layer fonts into document.fonts so preview matches PDF/PNG exports
  useEffect(() => {
    let cancelled = false;
    const fontIds = Array.from(
      new Set(projectConfig.textLayers.map((l) => l.fontId))
    );
    Promise.all(fontIds.map((id) => ensureFontReadyForPreview(id)))
      .then(() => {
        if (!cancelled) {
          setFontLoadRevision((n) => n + 1);
        }
      })
      .catch(() => {
        // Non-fatal
      });
    return () => {
      cancelled = true;
    };
  }, [projectConfig.textLayers]);

  // Compute real scannable QR URL for active participant when Pratinjau QR Asli is toggled
  useEffect(() => {
    if (!realQrPreview || !projectConfig.qrLayer.enabled) {
      setRealQrUrl('');
      return;
    }

    let cancelled = false;
    const activeSalt = importedManifest ? importedManifest.salt : projectConfig.salt;
    const nameCol = projectConfig.columnMapping.nameColumn;
    const roleCol = projectConfig.columnMapping.roleColumn;
    const name =
      (activeParticipant.fields[nameCol] ?? '').trim() || activeParticipant.certId;
    const role = roleCol ? (activeParticipant.fields[roleCol] ?? '').trim() : '';

    computeCertificateHash({
      certId: activeParticipant.certId,
      name,
      role,
      salt: activeSalt,
    }).then((hash) => {
      if (cancelled) return;
      const url = buildVerificationUrl({
        baseUrl: projectConfig.verificationBaseUrl,
        eventSlug: projectConfig.eventSlug,
        certId: activeParticipant.certId,
        name,
        role,
        hash,
        externalManifestUrl: projectConfig.externalManifestUrl,
      });
      setRealQrUrl(url);
    });

    return () => {
      cancelled = true;
    };
  }, [
    realQrPreview,
    activeParticipant,
    projectConfig.qrLayer.enabled,
    projectConfig.salt,
    projectConfig.eventSlug,
    projectConfig.verificationBaseUrl,
    projectConfig.externalManifestUrl,
    projectConfig.columnMapping,
    importedManifest,
  ]);

  // Handle pointer dragging & resizing in relative [0..1] coordinates
  useEffect(() => {
    if (!dragMode) return;

    const handlePointerMove = (e: PointerEvent) => {
      const board = artboardRef.current;
      if (!board) return;
      const rect = board.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      if (dragMode.kind === 'move-text') {
        const dxNorm = (e.clientX - dragMode.startClientX) / rect.width;
        const dyNorm = (e.clientY - dragMode.startClientY) / rect.height;
        updateTextLayer(dragMode.layerId, {
          x: clampNormalized(dragMode.origX + dxNorm, 0.02, 0.98),
          y: clampNormalized(dragMode.origY + dyNorm, 0.02, 0.96),
        });
      } else if (dragMode.kind === 'resize-text-width') {
        const dxNorm = (e.clientX - dragMode.startClientX) / rect.width;
        const multiplier = dragMode.align === 'center' ? 2 : 1;
        const delta =
          dragMode.side === 'right' ? dxNorm * multiplier : -dxNorm * multiplier;
        updateTextLayer(dragMode.layerId, {
          maxWidth: clampNormalized(dragMode.origMaxWidth + delta, 0.12, 0.98),
        });
      } else if (dragMode.kind === 'resize-text-font') {
        const dyNorm = (e.clientY - dragMode.startClientY) / rect.height;
        const nextRatio = clampNormalized(
          dragMode.origFontRatio + dyNorm,
          dragMode.minFontRatio,
          0.22
        );
        updateTextLayer(dragMode.layerId, {
          fontSizeRatio: Number(nextRatio.toFixed(4)),
        });
      } else if (dragMode.kind === 'move-image') {
        const dxNorm = (e.clientX - dragMode.startClientX) / rect.width;
        const dyNorm = (e.clientY - dragMode.startClientY) / rect.height;
        updateImageLayer(dragMode.layerId, {
          x: clampNormalized(dragMode.origX + dxNorm, 0.01, 0.95),
          y: clampNormalized(dragMode.origY + dyNorm, 0.01, 0.95),
        });
      } else if (dragMode.kind === 'resize-image') {
        const dxNorm = (e.clientX - dragMode.startClientX) / rect.width;
        updateImageLayer(dragMode.layerId, {
          widthRatio: clampNormalized(dragMode.origWidthRatio + dxNorm, 0.04, 0.65),
        });
      } else if (dragMode.kind === 'move-qr') {
        const dxNorm = (e.clientX - dragMode.startClientX) / rect.width;
        const dyNorm = (e.clientY - dragMode.startClientY) / rect.height;
        updateQrLayer({
          x: clampNormalized(dragMode.origX + dxNorm, 0.01, 0.95),
          y: clampNormalized(dragMode.origY + dyNorm, 0.01, 0.95),
        });
      } else if (dragMode.kind === 'resize-qr') {
        const dxNorm = (e.clientX - dragMode.startClientX) / rect.width;
        updateQrLayer({
          sizeRatio: clampNormalized(dragMode.origSizeRatio + dxNorm, 0.05, 0.35),
        });
      }
    };

    const handlePointerUp = () => {
      setDragMode(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [dragMode, updateTextLayer, updateImageLayer, updateQrLayer]);

  const getMeasureContext = () => {
    if (!measureCtxRef.current && typeof document !== 'undefined') {
      const c = document.createElement('canvas');
      measureCtxRef.current = c.getContext('2d');
    }
    return measureCtxRef.current;
  };

  if (!template) {
    return (
      <div
        ref={stageRef}
        className="flex-1 flex items-center justify-center p-2xl overflow-auto bg-canvas-stage"
        style={{
          backgroundImage: 'radial-gradient(#c8c8c8 1px, transparent 1px)',
          backgroundSize: '16px 16px',
        }}
      >
        <div className="max-w-[440px] w-full rounded-md border border-hairline bg-canvas p-2xl shadow-elevated space-y-lg">
          <div className="flex items-start gap-md">
            <div className="w-10 h-10 rounded-sm bg-surface-subtle border border-hairline flex items-center justify-center text-ink shrink-0">
              <FileTextIcon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-eyebrow-uppercase-sm uppercase text-body-mid mb-xxs">
                KANVAS SERTIFIKAT
              </p>
              <h2 className="text-display-sm text-ink">
                Belum Ada Template yang Dimuat
              </h2>
              <p className="text-body-sm text-body-mid mt-xs">
                Unggah file PDF vektor atau gambar PNG/JPG sertifikat Anda. Semua proses
                berjalan 100% di browser tanpa mengunggah ke server.
              </p>
            </div>
          </div>
          <FileDropzone
            label="Unggah Template Sertifikat"
            helperText="Mendukung PDF (.pdf), PNG (.png), atau JPG (.jpg/.jpeg)"
            dragOverLabel="Lepas file template di sini"
            accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
            onFileSelected={async (file) => {
              try {
                const { asset, warning } = await loadTemplateFile(file);
                setTemplate(asset, warning);
                pushToast('success', `Template "${asset.fileName}" siap digunakan.`);
              } catch (err) {
                pushToast(
                  'error',
                  err instanceof Error ? err.message : 'Gagal memuat template.'
                );
              }
            }}
          />
        </div>
      </div>
    );
  }

  // Compute displayed artboard size in pixels
  let boardWidth = template.naturalWidth;
  let boardHeight = template.naturalHeight;
  if (zoomMode === 'fit') {
    const scale = Math.min(
      stageBox.width / template.naturalWidth,
      stageBox.height / template.naturalHeight,
      1.6
    );
    boardWidth = Math.max(200, template.naturalWidth * scale);
    boardHeight = Math.max(140, template.naturalHeight * scale);
  }

  const artboardScale = boardWidth / template.naturalWidth;
  const measureCtx = getMeasureContext();
  const qrLayer = projectConfig.qrLayer;

  const startDrag = (e: ReactPointerEvent, mode: DragMode) => {
    e.stopPropagation();
    e.preventDefault();
    setDragMode(mode);
  };

  const qrPlaceholderUrl = realQrPreview
    ? realQrUrl || 'https://serta.pages.dev/verify?preview=loading'
    : 'https://serta.pages.dev/verify?v=1&e=preview';

  return (
    <div
      ref={stageRef}
      onClick={() => setSelectedLayerId(null)}
      className="flex-1 overflow-auto p-2xl flex items-center justify-center bg-canvas-stage"
      style={{
        backgroundImage: 'radial-gradient(#c8c8c8 1px, transparent 1px)',
        backgroundSize: '16px 16px',
      }}
    >
      <div
        ref={artboardRef}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: `${boardWidth}px`,
          height: `${boardHeight}px`,
        }}
        className="relative shrink-0 bg-canvas border border-hairline shadow-elevated select-none overflow-hidden"
      >
        {/* Background Template Artwork */}
        <img
          src={template.previewUrl}
          alt={template.fileName}
          draggable={false}
          className="w-full h-full object-fill pointer-events-none block"
        />

        {/* Interactive Text Layers */}
        {projectConfig.textLayers.map((layer) => {
          if (!layer.visible) return null;

          // Reference fontLoadRevision so memo/render refreshes once FontFace finishes loading
          void fontLoadRevision;

          const displayText =
            resolveLayerText(layer, activeParticipant) || `[${layer.columnKey}]`;
          const fontDesc = getFontDescriptor(layer.fontId);
          const fontFamily = fontDesc?.family ?? 'Inter';

          const typo = resolveLayerTypography({
            layer,
            text: displayText,
            naturalWidth: template.naturalWidth,
            naturalHeight: template.naturalHeight,
            measureWidth: (candidate, size) => {
              if (!measureCtx) return candidate.length * size * 0.55;
              measureCtx.font = `${size}px "${fontFamily}", sans-serif`;
              return measureCtx.measureText(candidate).width;
            },
          });

          const isSelected = selectedLayerId === layer.id;
          const displayFontSizePx = typo.fontSize * artboardScale;
          const basePt = Math.round(typo.baseFontSize);
          const activePt = Math.round(typo.fontSize);

          const alignTransform =
            layer.align === 'center'
              ? 'translateX(-50%)'
              : layer.align === 'right'
                ? 'translateX(-100%)'
                : 'translateX(0)';

          return (
            <div
              key={layer.id}
              style={{
                left: `${layer.x * 100}%`,
                top: `${layer.y * 100}%`,
                transform: alignTransform,
              }}
              onPointerDown={(e) => {
                setSelectedLayerId(layer.id);
                startDrag(e, {
                  kind: 'move-text',
                  layerId: layer.id,
                  startClientX: e.clientX,
                  startClientY: e.clientY,
                  origX: layer.x,
                  origY: layer.y,
                });
              }}
              className={`absolute cursor-move group ${
                isSelected ? 'z-20' : 'z-10 hover:outline hover:outline-1 hover:outline-accent-blue-info/60'
              }`}
            >
              {/* Auto-shrink indicator badge */}
              {typo.wasShrunk && (
                <div className="absolute -top-[26px] left-1/2 -translate-x-1/2 z-30 whitespace-nowrap rounded-sm border border-hairline bg-canvas px-sm py-[2px] font-mono text-caption-mono text-accent-orange pointer-events-none">
                  Auto-shrink: {basePt}pt → {activePt}pt
                </div>
              )}

              {/* MaxWidth dashed horizontal guide when selected */}
              {isSelected && (
                <div
                  style={{
                    width: `${layer.maxWidth * boardWidth}px`,
                    left:
                      layer.align === 'center'
                        ? '50%'
                        : layer.align === 'right'
                          ? 'auto'
                          : '0',
                    right: layer.align === 'right' ? '0' : 'auto',
                    transform:
                      layer.align === 'center' ? 'translateX(-50%)' : undefined,
                  }}
                  className="absolute inset-y-0 border-x border-dashed border-accent-blue-info/80 pointer-events-none"
                >
                  {/* Width resize handles */}
                  <div
                    onPointerDown={(e) =>
                      startDrag(e, {
                        kind: 'resize-text-width',
                        layerId: layer.id,
                        side: 'left',
                        startClientX: e.clientX,
                        origMaxWidth: layer.maxWidth,
                        align: layer.align,
                      })
                    }
                    className="pointer-events-auto absolute -left-[4px] top-1/2 -translate-y-1/2 w-[8px] h-[8px] bg-canvas border-[1.5px] border-accent-blue-info cursor-ew-resize"
                  />
                  <div
                    onPointerDown={(e) =>
                      startDrag(e, {
                        kind: 'resize-text-width',
                        layerId: layer.id,
                        side: 'right',
                        startClientX: e.clientX,
                        origMaxWidth: layer.maxWidth,
                        align: layer.align,
                      })
                    }
                    className="pointer-events-auto absolute -right-[4px] top-1/2 -translate-y-1/2 w-[8px] h-[8px] bg-canvas border-[1.5px] border-accent-blue-info cursor-ew-resize"
                  />
                </div>
              )}

              {/* Rendered text box */}
              <div
                style={{
                  fontFamily: `"${fontFamily}", sans-serif`,
                  fontSize: `${displayFontSizePx}px`,
                  lineHeight: 1.0,
                  color: layer.color,
                  whiteSpace: 'nowrap',
                }}
                className={`relative px-[2px] ${
                  isSelected ? 'ring-[1.5px] ring-accent-blue-info' : ''
                }`}
              >
                {displayText}

                {isSelected && (
                  <>
                    <div className="absolute -left-[4px] -top-[4px] w-[8px] h-[8px] bg-canvas border-[1.5px] border-accent-blue-info pointer-events-none" />
                    <div className="absolute -right-[4px] -top-[4px] w-[8px] h-[8px] bg-canvas border-[1.5px] border-accent-blue-info pointer-events-none" />
                    <div className="absolute -left-[4px] -bottom-[4px] w-[8px] h-[8px] bg-canvas border-[1.5px] border-accent-blue-info pointer-events-none" />
                    <div
                      onPointerDown={(e) =>
                        startDrag(e, {
                          kind: 'resize-text-font',
                          layerId: layer.id,
                          startClientY: e.clientY,
                          origFontRatio: layer.fontSizeRatio,
                          minFontRatio: layer.minFontSizeRatio,
                        })
                      }
                      title="Tarik untuk mengubah ukuran font"
                      className="absolute -right-[4px] -bottom-[4px] w-[8px] h-[8px] bg-canvas border-[1.5px] border-accent-blue-info cursor-nwse-resize"
                    />
                  </>
                )}
              </div>
            </div>
          );
        })}

        {/* Interactive Signature / Image Layers */}
        {(projectConfig.imageLayers ?? []).map((imgLayer) => {
          if (!imgLayer.visible) return null;
          const isSelected = selectedLayerId === imgLayer.id;
          return (
            <div
              key={imgLayer.id}
              style={{
                left: `${imgLayer.x * 100}%`,
                top: `${imgLayer.y * 100}%`,
                width: `${imgLayer.widthRatio * 100}%`,
                aspectRatio: `${1 / imgLayer.aspectRatio}`,
              }}
              onPointerDown={(e) => {
                setSelectedLayerId(imgLayer.id);
                startDrag(e, {
                  kind: 'move-image',
                  layerId: imgLayer.id,
                  startClientX: e.clientX,
                  startClientY: e.clientY,
                  origX: imgLayer.x,
                  origY: imgLayer.y,
                });
              }}
              className={`absolute cursor-move ${
                isSelected
                  ? 'z-20 ring-[1.5px] ring-accent-blue-info'
                  : 'z-10 hover:ring-1 hover:ring-accent-blue-info/60'
              }`}
            >
              <img
                src={imgLayer.dataUrl}
                alt={imgLayer.label}
                draggable={false}
                className="w-full h-full object-contain pointer-events-none block"
              />

              {isSelected && (
                <>
                  <div className="absolute -top-5 left-0 whitespace-nowrap rounded-sm border border-hairline bg-canvas px-xs py-[1px] font-mono text-[10px] text-ink pointer-events-none">
                    {imgLayer.label}
                  </div>
                  <div className="absolute -left-[4px] -top-[4px] w-[8px] h-[8px] bg-canvas border-[1.5px] border-accent-blue-info pointer-events-none" />
                  <div className="absolute -right-[4px] -top-[4px] w-[8px] h-[8px] bg-canvas border-[1.5px] border-accent-blue-info pointer-events-none" />
                  <div className="absolute -left-[4px] -bottom-[4px] w-[8px] h-[8px] bg-canvas border-[1.5px] border-accent-blue-info pointer-events-none" />
                  <div
                    onPointerDown={(e) =>
                      startDrag(e, {
                        kind: 'resize-image',
                        layerId: imgLayer.id,
                        startClientX: e.clientX,
                        origWidthRatio: imgLayer.widthRatio,
                      })
                    }
                    title="Tarik untuk mengubah ukuran gambar tanda tangan"
                    className="absolute -right-[4px] -bottom-[4px] w-[8px] h-[8px] bg-canvas border-[1.5px] border-accent-blue-info cursor-nwse-resize"
                  />
                </>
              )}
            </div>
          );
        })}

        {/* Interactive QR Layer */}
        {qrLayer.enabled && (
          <div
            style={{
              left: `${qrLayer.x * 100}%`,
              top: `${qrLayer.y * 100}%`,
              width: `${qrLayer.sizeRatio * 100}%`,
              aspectRatio: '1 / 1',
            }}
            onPointerDown={(e) => {
              setSelectedLayerId('qr');
              startDrag(e, {
                kind: 'move-qr',
                startClientX: e.clientX,
                startClientY: e.clientY,
                origX: qrLayer.x,
                origY: qrLayer.y,
              });
            }}
            className={`absolute cursor-move ${
              selectedLayerId === 'qr'
                ? 'z-20 ring-[1.5px] ring-accent-blue-info'
                : 'z-10 hover:ring-1 hover:ring-accent-blue-info/60'
            }`}
          >
            <QrSvgPreview
              value={qrPlaceholderUrl}
              fgColor={qrLayer.foregroundColor}
              bgColor={qrLayer.backgroundColor}
              quietZone={qrLayer.quietZone}
            />

            {selectedLayerId === 'qr' && (
              <>
                <div className="absolute -top-5 left-0 whitespace-nowrap rounded-sm border border-hairline bg-canvas px-xs py-[1px] font-mono text-[10px] text-ink pointer-events-none">
                  {realQrPreview ? 'QR Asli' : 'QR Verifikasi'}
                </div>
                <div className="absolute -left-[4px] -top-[4px] w-[8px] h-[8px] bg-canvas border-[1.5px] border-accent-blue-info pointer-events-none" />
                <div className="absolute -right-[4px] -top-[4px] w-[8px] h-[8px] bg-canvas border-[1.5px] border-accent-blue-info pointer-events-none" />
                <div className="absolute -left-[4px] -bottom-[4px] w-[8px] h-[8px] bg-canvas border-[1.5px] border-accent-blue-info pointer-events-none" />
                <div
                  onPointerDown={(e) =>
                    startDrag(e, {
                      kind: 'resize-qr',
                      startClientX: e.clientX,
                      origSizeRatio: qrLayer.sizeRatio,
                    })
                  }
                  title="Tarik untuk mengubah ukuran QR"
                  className="absolute -right-[4px] -bottom-[4px] w-[8px] h-[8px] bg-canvas border-[1.5px] border-accent-blue-info cursor-nwse-resize"
                />
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
