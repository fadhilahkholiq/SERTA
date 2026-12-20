import { describe, expect, it } from 'vitest';
import { parseParticipantsCsv } from '../csvParser';

describe('csvParser engine', () => {
  it('parses UTF-8 BOM comma-delimited CSV and trims headers/cells', () => {
    const csv = `\uFEFF  nama  , peran , cert_id \nRina Kusuma,Peserta,CERT-101\nBudi Santoso,Panitia,CERT-102\n\n  ,  ,  \n`;

    const result = parseParticipantsCsv(csv);
    expect(result.detectedDelimiter).toBe(',');
    expect(result.headers).toEqual(['nama', 'peran', 'cert_id']);
    expect(result.suggestedMapping).toEqual({
      nameColumn: 'nama',
      roleColumn: 'peran',
      certIdColumn: 'cert_id',
    });
    expect(result.participants).toHaveLength(2);
    expect(result.participants[0]).toEqual({
      rowIndex: 0,
      certId: 'CERT-101',
      fields: { nama: 'Rina Kusuma', peran: 'Peserta', cert_id: 'CERT-101' },
      selected: true,
    });
  });

  it('auto-detects semicolon delimiter common in Indonesian Excel exports', () => {
    const csv = `Nama Lengkap;Jabatan\nDewi Lestari;Narasumber\nAndi Pratama;Peserta\n`;

    const result = parseParticipantsCsv(csv);
    expect(result.detectedDelimiter).toBe(';');
    expect(result.headers).toEqual(['Nama Lengkap', 'Jabatan']);
    expect(result.suggestedMapping).toEqual({
      nameColumn: 'Nama Lengkap',
      roleColumn: 'Jabatan',
    });
    expect(result.participants).toHaveLength(2);
    expect(result.participants[0]?.certId).toBe('CERT-001');
    expect(result.participants[1]?.certId).toBe('CERT-002');
  });

  it('throws clear Bahasa Indonesia error when CSV is empty', () => {
    expect(() => parseParticipantsCsv('\uFEFF   \n  ')).toThrow(
      /kosong|tidak memiliki data/i
    );
  });
});
