import { describe, expect, it } from 'vitest';
import type { ParticipantRecord } from '../../types/certificate';
import { buildSingleFilename, buildUniqueParticipantFilenames, sanitizeFilename } from '../filename';
import { createDefaultProjectConfig, parseProjectConfig, serializeProjectConfig } from '../projectSerializer';

describe('filename & projectSerializer', () => {
  it('sanitizes illegal characters and deduplicates duplicate participant names', () => {
    expect(sanitizeFilename('Rina/Kusuma: *Test*?')).toBe('RinaKusuma-Test');

    const participants: ParticipantRecord[] = [
      { rowIndex: 0, certId: 'CERT-001', fields: { nama: 'Rina Kusuma' }, selected: true },
      { rowIndex: 1, certId: 'CERT-002', fields: { nama: 'Rina Kusuma' }, selected: true },
      { rowIndex: 2, certId: 'CERT-002', fields: { nama: 'Rina Kusuma' }, selected: true },
      { rowIndex: 3, certId: 'CERT-004', fields: { nama: 'Budi Santoso' }, selected: true },
    ];

    const map = buildUniqueParticipantFilenames(participants, 'nama', 'pdf');
    expect(map.get(0)).toBe('Rina-Kusuma-CERT-001.pdf');
    expect(map.get(1)).toBe('Rina-Kusuma-CERT-002.pdf');
    expect(map.get(2)).toBe('Rina-Kusuma-CERT-002-2.pdf');
    expect(map.get(3)).toBe('Budi-Santoso.pdf');

    expect(buildSingleFilename(participants[3]!, 'nama', 'png')).toBe(
      'Budi-Santoso-CERT-004.png'
    );
  });

  it('roundtrips .serta.json project configuration cleanly', () => {
    const config = createDefaultProjectConfig({
      eventSlug: 'uji-2026',
      eventName: 'Uji Proyek 2026',
    });
    const json = serializeProjectConfig(config);
    const parsed = parseProjectConfig(json);
    expect(parsed).toEqual(config);
  });
});
