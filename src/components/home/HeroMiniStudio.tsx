import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { buildVerificationUrl, computeCertificateHash } from '../../lib/crypto';
import { computeAutoShrinkFontSize } from '../../lib/layoutMath';
import { ShieldCheckIcon } from '../ui/Icons';

const PRESET_NAMES = [
  'Rina Kusuma',
  'Bagus Prasetyo',
  'Prof. Dr. Ir. Hendrawan Kusumawardhana, M.Sc.',
];

const DEMO_SALT = '7a4e91c2b8f04d65a3198e7c204f6b1d';

export function HeroMiniStudio() {
  const [nameInput, setNameInput] = useState(
    'Prof. Dr. Ir. Hendrawan Kusumawardhana, M.Sc.'
  );
  const [liveHash, setLiveHash] = useState('3dbbfea8c95dc09a85a9dabf9c254359');

  const displayName = nameInput.trim() || 'Nama Peserta Sertifikat';

  const shrinkState = useMemo(() => {
    const basePt = 28;
    const minPt = 13;
    const maxWidth = 240;
    const res = computeAutoShrinkFontSize({
      text: displayName,
      baseFontSize: basePt,
      minFontSize: minPt,
      maxWidth,
      measureWidth: (t, size) => t.length * size * 0.52,
    });
    return {
      fontPx: Math.max(11, res.fontSize * 0.72),
      wasShrunk: res.wasShrunk,
    };
  }, [displayName]);

  useEffect(() => {
    let cancelled = false;
    computeCertificateHash({
      certId: 'DEMO-001',
      name: displayName,
      role: 'Peserta',
      salt: DEMO_SALT,
    }).then((hash) => {
      if (!cancelled) setLiveHash(hash);
    });
    return () => {
      cancelled = true;
    };
  }, [displayName]);

  const qrMatrix = useMemo(() => {
    const url = buildVerificationUrl({
      baseUrl: 'https://serta.pages.dev',
      eventSlug: 'demo-2026',
      certId: 'DEMO-001',
      name: displayName,
      role: 'Peserta',
      hash: liveHash.padEnd(64, '0').slice(0, 64),
    });
    const qr = QRCode.create(url, { errorCorrectionLevel: 'L' });
    const size = qr.modules.size;
    const rects: Array<{ x: number; y: number }> = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (qr.modules.get(r, c)) rects.push({ x: c, y: r });
      }
    }
    return { size, rects };
  }, [displayName, liveHash]);

  return (
    <div className="rounded-md border border-hairline bg-canvas shadow-elevated overflow-hidden">
      {/* Mini-Studio Window Chrome */}
      <div className="px-md py-sm bg-canvas border-b border-hairline flex items-center justify-between gap-sm">
        <div className="flex items-center gap-sm">
          <div className="flex items-center gap-[5px]" aria-hidden="true">
            <span className="w-2 h-2 rounded-full bg-hairline" />
            <span className="w-2 h-2 rounded-full bg-hairline" />
            <span className="w-2 h-2 rounded-full bg-hairline" />
          </div>
          <span className="font-mono text-[11px] uppercase tracking-[0.6px] text-body-mid">
            PRATINJAU LANGSUNG
          </span>
        </div>

        <div className="flex items-center gap-xs">
          <span className="text-[11px] px-sm py-[2px] rounded-xs bg-surface-subtle border border-hairline text-accent-blue-info font-medium">
            Geser &amp; Atur Bebas
          </span>
          <span className="hidden sm:inline-block text-[11px] px-sm py-[2px] rounded-xs bg-surface-subtle border border-hairline text-body-mid">
            Siap Cetak
          </span>
        </div>
      </div>

      {/* Dot-Grid Stage */}
      <div
        className="p-lg sm:p-2xl bg-canvas-stage flex items-center justify-center"
        style={{
          backgroundImage: 'radial-gradient(#c8c8c8 1px, transparent 1px)',
          backgroundSize: '16px 16px',
        }}
      >
        {/* Miniature A4 Landscape Certificate Artboard */}
        <div className="relative w-full aspect-[842/595] bg-canvas border border-[rgba(8,8,8,0.14)] shadow-elevated p-md sm:p-lg flex flex-col justify-between overflow-hidden">
          <div className="border border-hairline h-full w-full p-md sm:p-lg flex flex-col justify-between relative">
            <div className="absolute top-0 left-0 right-0 h-[3px] bg-primary" />

            {/* Certificate Header */}
            <div className="text-center space-y-[2px] pt-xs">
              <div className="font-mono text-[8px] sm:text-[9px] tracking-[0.8px] uppercase text-mute">
                SERTIFIKAT ELEKTRONIK RESMI
              </div>
              <div className="font-primary font-semibold text-[11px] sm:text-[13px] tracking-tight text-ink">
                SERTIFIKAT PENGHARGAAN
              </div>
              <div className="text-[9px] sm:text-[10px] text-body-mid">
                Diberikan dengan hormat kepada:
              </div>
            </div>

            {/* Interactive Name Overlay with #146ef5 Selection Frame */}
            <div className="relative flex flex-col items-center justify-center my-xs">
              {shrinkState.wasShrunk && (
                <div className="mb-xs rounded-sm border border-hairline bg-canvas px-sm py-[2px] text-[10px] font-medium text-accent-orange whitespace-nowrap">
                  Ukuran teks otomatis menyesuaikan
                </div>
              )}

              <div className="relative w-[84%] border-x border-dashed border-accent-blue-info/70 flex justify-center py-[3px]">
                <div className="relative inline-flex items-center justify-center border-[1.5px] border-accent-blue-info px-sm py-[2px] max-w-full">
                  <span className="absolute -left-[4px] -top-[4px] w-[7px] h-[7px] bg-canvas border-[1.5px] border-accent-blue-info" />
                  <span className="absolute -right-[4px] -top-[4px] w-[7px] h-[7px] bg-canvas border-[1.5px] border-accent-blue-info" />
                  <span className="absolute -left-[4px] -bottom-[4px] w-[7px] h-[7px] bg-canvas border-[1.5px] border-accent-blue-info" />
                  <span className="absolute -right-[4px] -bottom-[4px] w-[7px] h-[7px] bg-canvas border-[1.5px] border-accent-blue-info" />

                  <span
                    style={{ fontSize: `${shrinkState.fontPx}px`, lineHeight: 1.15 }}
                    className="font-semibold text-ink text-center truncate"
                  >
                    {displayName}
                  </span>
                </div>
              </div>

              <div className="w-[62%] h-[1px] bg-hairline mt-xs" />
              <div className="font-mono text-[8px] sm:text-[9px] tracking-[0.6px] uppercase text-body mt-xs">
                PESERTA WORKSHOP KOMUNITAS
              </div>
            </div>

            {/* Bottom Signature + Mini QR + Verified Chip */}
            <div className="flex items-end justify-between gap-sm pt-xs">
              <div className="space-y-[2px]">
                <div className="w-[72px] sm:w-[96px] h-[1px] bg-ink" />
                <div className="text-[8px] sm:text-[9px] font-semibold text-ink">
                  Ketua Penyelenggara
                </div>
                <div className="font-mono text-[7px] sm:text-[8px] text-mute">
                  NO. 001/2026
                </div>
              </div>

              <div className="flex items-end gap-xs">
                <span className="inline-flex items-center gap-[3px] rounded-sm bg-accent-green px-xs py-[2px] text-[9px] font-semibold text-primary whitespace-nowrap">
                  <ShieldCheckIcon className="w-3 h-3" />
                  <span>TERVERIFIKASI ASLI</span>
                </span>

                <div className="w-[38px] h-[38px] sm:w-[46px] sm:h-[46px] border border-hairline bg-canvas p-[2px] shrink-0">
                  <svg
                    viewBox={`0 0 ${qrMatrix.size + 2} ${qrMatrix.size + 2}`}
                    className="w-full h-full block"
                    shapeRendering="crispEdges"
                  >
                    <rect
                      x={0}
                      y={0}
                      width={qrMatrix.size + 2}
                      height={qrMatrix.size + 2}
                      fill="#ffffff"
                    />
                    {qrMatrix.rects.map((cell, i) => (
                      <rect
                        key={i}
                        x={cell.x + 1}
                        y={cell.y + 1}
                        width={1.04}
                        height={1.04}
                        fill="#080808"
                      />
                    ))}
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Live Control Bar */}
      <div className="bg-canvas border-t border-hairline p-md space-y-sm">
        <div className="flex flex-wrap items-center gap-xs">
          <span className="text-caption text-body-mid mr-xxs">Coba contoh nama:</span>
          {PRESET_NAMES.map((preset) => {
            const active = nameInput === preset;
            const shortLabel =
              preset.length > 22 ? `${preset.slice(0, 18)}…` : preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => setNameInput(preset)}
                className={`h-[26px] px-sm rounded-sm border text-[11px] font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'border-primary bg-primary text-on-primary'
                    : 'border-hairline bg-surface-subtle text-body hover:border-ink hover:text-ink'
                }`}
              >
                {shortLabel}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-sm">
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="Ketik nama peserta di sini"
            aria-label="Uji nama peserta langsung"
            className="flex-1 h-[34px] rounded-sm border border-hairline bg-canvas px-md text-body-sm text-ink placeholder:text-mute focus:outline-none focus:ring-2 focus:ring-accent-blue-info"
          />
          <div className="h-[34px] inline-flex items-center gap-xs rounded-sm border border-hairline bg-surface-subtle px-md text-caption text-ink shrink-0">
            <ShieldCheckIcon className="w-3.5 h-3.5 text-accent-green-text shrink-0" />
            <span className="whitespace-nowrap">QR Unik Siap Dipindai</span>
          </div>
        </div>
      </div>
    </div>
  );
}
