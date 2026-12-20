import type { ParticipantRecord } from '../types/certificate';

const ILLEGAL_FILENAME_CHARS = /[<>:"/\\|?*\x00-\x1f]/g;

/**
 * Sanitizes an arbitrary participant name or slug into a safe cross-platform filename stem.
 */
export function sanitizeFilename(input: string, fallback = 'sertifikat'): string {
  const normalized = input
    .trim()
    .normalize('NFC')
    .replace(ILLEGAL_FILENAME_CHARS, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[.\-]+|[.\-]+$/g, '');

  const truncated = normalized.slice(0, 80).replace(/[.\-]+$/g, '');
  return truncated || fallback;
}

/**
 * Builds a direct single-file download filename (no ZIP wrapper).
 */
export function buildSingleFilename(
  participant: ParticipantRecord,
  nameColumn: string,
  extension: 'pdf' | 'png'
): string {
  const rawName = participant.fields[nameColumn] ?? participant.certId;
  const safeName = sanitizeFilename(rawName, `peserta-${participant.rowIndex + 1}`);
  const safeId = sanitizeFilename(participant.certId, '');
  const stem = safeId ? `${safeName}-${safeId}` : safeName;
  return `${stem}.${extension}`;
}

/**
 * Generates deduplicated export filenames keyed by `participant.rowIndex`
 * so ZIP archives never overwrite entries for participants with identical names.
 */
export function buildUniqueParticipantFilenames(
  participants: ParticipantRecord[],
  nameColumn: string,
  extension: 'pdf' | 'png'
): Map<number, string> {
  const result = new Map<number, string>();
  const usedLowerNames = new Set<string>();

  const nameCounts = new Map<string, number>();
  for (const participant of participants) {
    const rawName = participant.fields[nameColumn] ?? '';
    const stem = sanitizeFilename(rawName, `peserta-${participant.rowIndex + 1}`).toLowerCase();
    nameCounts.set(stem, (nameCounts.get(stem) ?? 0) + 1);
  }

  for (const participant of participants) {
    const rawName = participant.fields[nameColumn] ?? '';
    const baseStem = sanitizeFilename(rawName, `peserta-${participant.rowIndex + 1}`);
    const hasDuplicateName = (nameCounts.get(baseStem.toLowerCase()) ?? 0) > 1;
    const safeCertId = sanitizeFilename(participant.certId, '');

    let candidateStem =
      hasDuplicateName && safeCertId ? `${baseStem}-${safeCertId}` : baseStem;

    let finalName = `${candidateStem}.${extension}`;
    let counter = 2;
    while (usedLowerNames.has(finalName.toLowerCase())) {
      finalName = `${candidateStem}-${counter}.${extension}`;
      counter += 1;
    }

    usedLowerNames.add(finalName.toLowerCase());
    result.set(participant.rowIndex, finalName);
  }

  return result;
}
