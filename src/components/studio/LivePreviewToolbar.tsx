import { useMemo, useState } from 'react';
import { ensureFontReadyForPreview } from '../../lib/fontRegistry';
import { useStudioStore } from '../../store/useStudioStore';
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  QrIcon,
  SearchIcon,
  SlidersIcon,
} from '../ui/Icons';

export function LivePreviewToolbar() {
  const participants = useStudioStore((s) => s.participants);
  const projectConfig = useStudioStore((s) => s.projectConfig);
  const activeRowIndex = useStudioStore((s) => s.activeRowIndex);
  const realQrPreview = useStudioStore((s) => s.realQrPreview);
  const zoomMode = useStudioStore((s) => s.zoomMode);
  const template = useStudioStore((s) => s.template);

  const setActiveRowIndex = useStudioStore((s) => s.setActiveRowIndex);
  const setRealQrPreview = useStudioStore((s) => s.setRealQrPreview);
  const setZoomMode = useStudioStore((s) => s.setZoomMode);
  const pushToast = useStudioStore((s) => s.pushToast);

  const [quickFilter, setQuickFilter] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const nameColumn = projectConfig.columnMapping.nameColumn;
  const activePos = participants.findIndex((p) => p.rowIndex === activeRowIndex);
  const currentParticipant = activePos >= 0 ? participants[activePos] : participants[0];

  const matchingParticipants = useMemo(() => {
    const q = quickFilter.trim().toLowerCase();
    if (!q) return participants.slice(0, 50);
    return participants
      .filter((p) => {
        const name = (p.fields[nameColumn] ?? '').toLowerCase();
        return name.includes(q) || p.certId.toLowerCase().includes(q);
      })
      .slice(0, 50);
  }, [participants, quickFilter, nameColumn]);

  const handlePrev = () => {
    if (participants.length === 0) return;
    const prevIdx = activePos <= 0 ? participants.length - 1 : activePos - 1;
    const target = participants[prevIdx];
    if (target) setActiveRowIndex(target.rowIndex);
  };

  const handleNext = () => {
    if (participants.length === 0) return;
    const nextIdx = activePos >= participants.length - 1 ? 0 : activePos + 1;
    const target = participants[nextIdx];
    if (target) setActiveRowIndex(target.rowIndex);
  };

  const handleCheckLongestName = async () => {
    if (participants.length === 0) {
      pushToast('info', 'Unggah data peserta CSV terlebih dahulu.');
      return;
    }

    const nameLayer =
      projectConfig.textLayers.find((l) => l.columnKey === nameColumn && l.visible) ??
      projectConfig.textLayers[0];

    let measureFn: (text: string) => number = (t) => t.length;

    if (nameLayer && typeof document !== 'undefined') {
      const descriptor = await ensureFontReadyForPreview(nameLayer.fontId);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.font = `32px "${descriptor.family}", sans-serif`;
        measureFn = (t) => ctx.measureText(t).width;
      }
    }

    let longestParticipant = participants[0]!;
    let maxMeasured = -1;

    for (const p of participants) {
      const raw = (p.fields[nameColumn] ?? '').trim();
      const text = nameLayer?.uppercase ? raw.toUpperCase() : raw;
      const width = measureFn(text);
      if (width > maxMeasured) {
        maxMeasured = width;
        longestParticipant = p;
      }
    }

    setActiveRowIndex(longestParticipant.rowIndex);
    const displayName =
      (longestParticipant.fields[nameColumn] ?? '').trim() ||
      longestParticipant.certId;
    pushToast('info', `Fokus ke nama terpanjang: ${displayName}`);
  };

  const currentLabel = currentParticipant
    ? (currentParticipant.fields[nameColumn] ?? '').trim() || currentParticipant.certId
    : 'Pratinjau Contoh';

  return (
    <div className="bg-canvas border-b border-hairline px-md py-xs flex flex-wrap items-center justify-between gap-sm shrink-0">
      {/* Left: Prev/Next + Searchable Participant Selector */}
      <div className="flex items-center gap-xs min-w-0">
        <div className="flex items-center gap-xs shrink-0">
          <button
            type="button"
            onClick={handlePrev}
            disabled={participants.length <= 1}
            title="Peserta sebelumnya"
            aria-label="Peserta sebelumnya"
            className="w-[32px] h-[32px] rounded-full border border-hairline bg-canvas hover:bg-surface-subtle hover:border-ink disabled:opacity-40 inline-flex items-center justify-center text-ink transition-colors"
          >
            <ChevronLeftIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            disabled={participants.length <= 1}
            title="Peserta berikutnya"
            aria-label="Peserta berikutnya"
            className="w-[32px] h-[32px] rounded-full border border-hairline bg-canvas hover:bg-surface-subtle hover:border-ink disabled:opacity-40 inline-flex items-center justify-center text-ink transition-colors"
          >
            <ChevronRightIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Instant searchable selector */}
        <div className="relative min-w-0">
          <button
            type="button"
            disabled={participants.length === 0}
            onClick={() => setDropdownOpen((o) => !o)}
            className="h-[32px] flex items-center gap-sm rounded-sm border border-hairline bg-canvas px-md text-caption text-ink hover:border-ink disabled:opacity-60 max-w-[190px] xl:max-w-[260px] transition-colors"
          >
            <span className="truncate font-medium">{currentLabel}</span>
            {participants.length > 0 && (
              <span className="font-mono text-[11px] text-body-mid shrink-0 whitespace-nowrap">
                {activePos + 1}/{participants.length}
              </span>
            )}
            <ChevronDownIcon className="w-3.5 h-3.5 text-body-mid shrink-0" />
          </button>

          {dropdownOpen && participants.length > 0 && (
            <div className="absolute left-0 top-full mt-xs w-[280px] rounded-md border border-hairline bg-canvas shadow-elevated z-30 overflow-hidden">
              <div className="p-sm border-b border-hairline bg-surface-subtle">
                <div className="relative">
                  <SearchIcon className="w-3.5 h-3.5 text-mute absolute left-sm top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    autoFocus
                    value={quickFilter}
                    onChange={(e) => setQuickFilter(e.target.value)}
                    placeholder="Cari cepat nama peserta"
                    className="w-full h-[30px] rounded-sm border border-hairline bg-canvas pl-2xl pr-sm text-caption text-ink focus:outline-none focus:ring-2 focus:ring-accent-blue-info"
                  />
                </div>
              </div>
              <div className="max-h-[240px] overflow-y-auto">
                {matchingParticipants.map((p) => {
                  const name = (p.fields[nameColumn] ?? '').trim() || p.certId;
                  const selected = p.rowIndex === activeRowIndex;
                  return (
                    <button
                      key={p.rowIndex}
                      type="button"
                      onClick={() => {
                        setActiveRowIndex(p.rowIndex);
                        setDropdownOpen(false);
                        setQuickFilter('');
                      }}
                      className={`w-full text-left px-md py-sm text-caption border-b border-hairline last:border-b-0 flex items-center justify-between gap-sm ${
                        selected
                          ? 'bg-surface-subtle font-semibold text-ink'
                          : 'bg-canvas text-body hover:bg-surface-subtle'
                      }`}
                    >
                      <span className="truncate">{name}</span>
                      <span className="font-mono text-[11px] text-body-mid shrink-0">
                        {p.certId}
                      </span>
                    </button>
                  );
                })}
                {matchingParticipants.length === 0 && (
                  <div className="p-md text-center text-caption text-body-mid">
                    Tidak ada hasil.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right: Longest Name Shortcut, Real QR Toggle, Zoom */}
      <div className="flex flex-wrap items-center gap-xs max-w-full">
        <button
          type="button"
          onClick={handleCheckLongestName}
          disabled={participants.length === 0}
          className="h-[32px] inline-flex items-center justify-center gap-xs whitespace-nowrap rounded-sm border border-hairline bg-canvas px-sm text-caption font-medium text-ink hover:bg-surface-subtle hover:border-ink disabled:opacity-40 transition-colors"
        >
          <SlidersIcon className="w-3.5 h-3.5 shrink-0 text-body-mid" />
          <span>Cek Nama Terpanjang</span>
        </button>

        <button
          type="button"
          onClick={() => setRealQrPreview(!realQrPreview)}
          aria-pressed={realQrPreview}
          className={`h-[32px] inline-flex items-center justify-center gap-xs whitespace-nowrap rounded-sm border px-sm text-caption font-medium transition-colors ${
            realQrPreview
              ? 'border-accent-blue-info bg-accent-blue-info text-on-primary'
              : 'border-hairline bg-canvas text-ink hover:bg-surface-subtle hover:border-ink'
          }`}
        >
          <QrIcon className="w-3.5 h-3.5 shrink-0" />
          <span>Pratinjau QR Asli</span>
        </button>

        {template && (
          <div className="h-[32px] inline-flex rounded-sm border border-hairline overflow-hidden shrink-0">
            <button
              type="button"
              onClick={() => setZoomMode('fit')}
              className={`h-full px-sm text-caption font-mono whitespace-nowrap transition-colors ${
                zoomMode === 'fit'
                  ? 'bg-primary text-on-primary'
                  : 'bg-canvas text-body-mid hover:text-ink'
              }`}
            >
              Fit
            </button>
            <button
              type="button"
              onClick={() => setZoomMode('100')}
              className={`h-full px-sm text-caption font-mono whitespace-nowrap border-l border-hairline transition-colors ${
                zoomMode === '100'
                  ? 'bg-primary text-on-primary'
                  : 'bg-canvas text-body-mid hover:text-ink'
              }`}
            >
              100%
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
