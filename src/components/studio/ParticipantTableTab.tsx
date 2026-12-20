import { useMemo } from 'react';
import { useStudioStore } from '../../store/useStudioStore';
import { DownloadIcon, EyeIcon, SearchIcon, UsersIcon } from '../ui/Icons';
import { Select } from '../ui/Select';

export function ParticipantTableTab() {
  const participants = useStudioStore((s) => s.participants);
  const projectConfig = useStudioStore((s) => s.projectConfig);
  const activeRowIndex = useStudioStore((s) => s.activeRowIndex);
  const searchQuery = useStudioStore((s) => s.searchQuery);
  const roleFilter = useStudioStore((s) => s.roleFilter);

  const setSearchQuery = useStudioStore((s) => s.setSearchQuery);
  const setRoleFilter = useStudioStore((s) => s.setRoleFilter);
  const toggleParticipantSelected = useStudioStore((s) => s.toggleParticipantSelected);
  const setParticipantsSelected = useStudioStore((s) => s.setParticipantsSelected);
  const setActiveRowIndex = useStudioStore((s) => s.setActiveRowIndex);
  const setMobileTab = useStudioStore((s) => s.setMobileTab);
  const runExport = useStudioStore((s) => s.runExport);

  const nameColumn = projectConfig.columnMapping.nameColumn;
  const roleColumn = projectConfig.columnMapping.roleColumn;

  const uniqueRoles = useMemo(() => {
    if (!roleColumn) return [];
    const set = new Set<string>();
    for (const p of participants) {
      const role = (p.fields[roleColumn] ?? '').trim();
      if (role) set.add(role);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [participants, roleColumn]);

  const filteredParticipants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return participants.filter((p) => {
      if (roleFilter !== 'ALL' && roleColumn) {
        const r = (p.fields[roleColumn] ?? '').trim();
        if (r !== roleFilter) return false;
      }
      if (!q) return true;
      const name = (p.fields[nameColumn] ?? '').toLowerCase();
      const id = p.certId.toLowerCase();
      return name.includes(q) || id.includes(q);
    });
  }, [participants, searchQuery, roleFilter, roleColumn, nameColumn]);

  const filteredIndices = filteredParticipants.map((p) => p.rowIndex);
  const allFilteredSelected =
    filteredParticipants.length > 0 &&
    filteredParticipants.every((p) => p.selected);
  const totalSelected = participants.filter((p) => p.selected).length;

  if (participants.length === 0) {
    return (
      <div className="p-2xl text-center space-y-md flex flex-col items-center">
        <div className="w-10 h-10 rounded-sm bg-surface-subtle border border-hairline flex items-center justify-center text-body-mid">
          <UsersIcon className="w-5 h-5" />
        </div>
        <div className="space-y-xs">
          <p className="text-body-sm-strong text-ink">Belum Ada Data Peserta</p>
          <p className="text-caption text-body-mid">
            Unggah file CSV di tab <strong>Aset &amp; Data</strong> untuk menampilkan daftar
            peserta.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Search & Filter Controls */}
      <div className="p-md space-y-sm border-b border-hairline bg-canvas shrink-0">
        <div className="relative">
          <SearchIcon className="w-4 h-4 text-mute absolute left-md top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama atau ID"
            className="w-full h-[34px] rounded-sm border border-hairline bg-canvas pl-3xl pr-md text-body-sm text-ink placeholder:text-mute focus:outline-none focus:ring-2 focus:ring-accent-blue-info"
          />
        </div>

        <div className="flex items-center justify-between gap-sm">
          {uniqueRoles.length > 0 ? (
            <div className="flex-1 min-w-0">
              <Select
                compact
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                aria-label="Filter peran peserta"
              >
                <option value="ALL">Semua Peran ({participants.length})</option>
                {uniqueRoles.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </Select>
            </div>
          ) : (
            <span className="text-caption text-body-mid whitespace-nowrap">
              {filteredParticipants.length} ditampilkan
            </span>
          )}

          <span className="font-mono text-[11px] text-body-mid shrink-0 whitespace-nowrap">
            {totalSelected}/{participants.length} dipilih
          </span>
        </div>
      </div>

      {/* Table Header */}
      <div className="flex items-center gap-sm px-md py-sm bg-surface-subtle border-b border-hairline text-eyebrow-uppercase-sm uppercase text-body-mid shrink-0">
        <input
          type="checkbox"
          checked={allFilteredSelected}
          onChange={(e) => setParticipantsSelected(filteredIndices, e.target.checked)}
          aria-label="Pilih semua peserta"
          className="w-4 h-4 rounded-xs border-hairline accent-primary cursor-pointer"
        />
        <span className="flex-1">Peserta</span>
        <span>Aksi</span>
      </div>

      {/* Scrollable Rows */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {filteredParticipants.length === 0 ? (
          <div className="p-xl text-center text-caption text-body-mid">
            Tidak ada peserta yang cocok dengan filter.
          </div>
        ) : (
          filteredParticipants.map((participant) => {
            const name =
              (participant.fields[nameColumn] ?? '').trim() || participant.certId;
            const role = roleColumn ? (participant.fields[roleColumn] ?? '').trim() : '';
            const isActive = participant.rowIndex === activeRowIndex;

            return (
              <div
                key={participant.rowIndex}
                className={`flex items-center gap-sm px-md py-sm border-b border-hairline text-body-sm transition-colors ${
                  isActive
                    ? 'bg-surface-subtle border-l-[3px] border-l-primary pl-[9px]'
                    : 'bg-canvas hover:bg-surface-subtle'
                }`}
              >
                <input
                  type="checkbox"
                  checked={participant.selected}
                  onChange={() => toggleParticipantSelected(participant.rowIndex)}
                  aria-label={`Pilih ${name}`}
                  className="w-4 h-4 rounded-xs border-hairline accent-primary shrink-0 cursor-pointer"
                />

                <button
                  type="button"
                  onClick={() => {
                    setActiveRowIndex(participant.rowIndex);
                    setMobileTab('kanvas');
                  }}
                  className="flex-1 min-w-0 text-left"
                >
                  <div className="text-ink-strong font-medium truncate">{name}</div>
                  <div className="flex items-center gap-xs mt-xxs">
                    <span className="font-mono text-[11px] text-body-mid">
                      {participant.certId}
                    </span>
                    {role && (
                      <span className="inline-block rounded-xs bg-surface-subtle border border-hairline px-xs py-[1px] text-[11px] text-body-mid truncate max-w-[100px]">
                        {role}
                      </span>
                    )}
                  </div>
                </button>

                <div className="flex items-center gap-xs shrink-0">
                  <button
                    type="button"
                    title="Pratinjau peserta ini"
                    aria-label={`Pratinjau ${name}`}
                    onClick={() => {
                      setActiveRowIndex(participant.rowIndex);
                      setMobileTab('kanvas');
                    }}
                    className="w-[28px] h-[28px] inline-flex items-center justify-center rounded-sm border border-hairline bg-canvas text-body-mid hover:text-ink hover:border-ink transition-colors"
                  >
                    <EyeIcon className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Unduh 1 file"
                    aria-label={`Unduh sertifikat ${name}`}
                    onClick={() => runExport('single', [participant])}
                    className="w-[28px] h-[28px] inline-flex items-center justify-center rounded-sm border border-hairline bg-canvas text-body-mid hover:text-ink hover:border-ink transition-colors"
                  >
                    <DownloadIcon className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
