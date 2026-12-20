import Papa from 'papaparse';
import type { ColumnMapping, ParticipantRecord } from '../types/certificate';

export interface CsvParseResult {
  headers: string[];
  participants: ParticipantRecord[];
  suggestedMapping: ColumnMapping;
  detectedDelimiter: string;
  warnings: string[];
}

const NAME_HEADER_CANDIDATES = [
  'nama',
  'nama_lengkap',
  'nama lengkap',
  'namapeserta',
  'nama_peserta',
  'nama peserta',
  'name',
  'full_name',
  'full name',
  'participant',
  'peserta',
];

const ROLE_HEADER_CANDIDATES = [
  'peran',
  'role',
  'jabatan',
  'posisi',
  'kategori',
  'status',
  'sebagai',
];

const CERT_ID_HEADER_CANDIDATES = [
  'cert_id',
  'certid',
  'id_sertifikat',
  'id sertifikat',
  'no_sertifikat',
  'no sertifikat',
  'nomor_sertifikat',
  'nomor sertifikat',
  'nomor',
  'id',
];

function stripBom(text: string): string {
  return text.replace(/^\uFEFF/, '');
}

function findMatchingHeader(headers: string[], candidates: string[]): string | undefined {
  const lowered = headers.map((h) => ({ original: h, lower: h.toLowerCase().trim() }));
  for (const candidate of candidates) {
    const exact = lowered.find((h) => h.lower === candidate);
    if (exact) return exact.original;
  }
  for (const candidate of candidates) {
    const partial = lowered.find((h) => h.lower.includes(candidate));
    if (partial) return partial.original;
  }
  return undefined;
}

export function inferColumnMapping(headers: string[]): ColumnMapping {
  const nameColumn =
    findMatchingHeader(headers, NAME_HEADER_CANDIDATES) ?? headers[0] ?? 'nama';
  const roleColumn = findMatchingHeader(headers, ROLE_HEADER_CANDIDATES);
  const certIdColumn = findMatchingHeader(headers, CERT_ID_HEADER_CANDIDATES);

  return {
    nameColumn,
    ...(roleColumn ? { roleColumn } : {}),
    ...(certIdColumn ? { certIdColumn } : {}),
  };
}

function formatFallbackCertId(rowNumber: number): string {
  return `CERT-${String(rowNumber).padStart(3, '0')}`;
}

/**
 * Parses CSV text with automatic `,` and `;` delimiter detection,
 * UTF-8 BOM stripping, trimmed headers, and empty-row cleanup.
 */
export function parseParticipantsCsv(rawCsvText: string): CsvParseResult {
  const cleanText = stripBom(rawCsvText).trim();
  if (!cleanText) {
    throw new Error('File CSV kosong atau tidak memiliki data peserta.');
  }

  const parsed = Papa.parse<Record<string, string>>(cleanText, {
    header: true,
    skipEmptyLines: 'greedy',
    delimitersToGuess: [',', ';', '\t'],
    transformHeader: (header: string) => stripBom(header).trim(),
    transform: (value: string) => value.trim(),
  });

  const warnings: string[] = [];
  if (parsed.errors.length > 0) {
    const firstError = parsed.errors[0];
    if (firstError && parsed.data.length === 0) {
      throw new Error(`Gagal membaca CSV: ${firstError.message}`);
    }
    warnings.push(
      `Ditemukan ${parsed.errors.length} peringatan format baris pada file CSV.`
    );
  }

  const rawHeaders = parsed.meta.fields ?? [];
  const headers = Array.from(new Set(rawHeaders.map((h) => h.trim()).filter(Boolean)));
  if (headers.length === 0) {
    throw new Error('Header kolom CSV tidak ditemukan.');
  }

  const suggestedMapping = inferColumnMapping(headers);
  const participants: ParticipantRecord[] = [];

  for (let i = 0; i < parsed.data.length; i++) {
    const row = parsed.data[i];
    if (!row) continue;

    const fields: Record<string, string> = {};
    let hasAnyValue = false;

    for (const header of headers) {
      const value = (row[header] ?? '').trim();
      fields[header] = value;
      if (value.length > 0) {
        hasAnyValue = true;
      }
    }

    if (!hasAnyValue) continue;

    const rowNumber = participants.length + 1;
    const explicitCertId = suggestedMapping.certIdColumn
      ? (fields[suggestedMapping.certIdColumn] ?? '').trim()
      : '';
    const certId = explicitCertId || formatFallbackCertId(rowNumber);

    participants.push({
      rowIndex: participants.length,
      certId,
      fields,
      selected: true,
    });
  }

  if (participants.length === 0) {
    throw new Error('Tidak ada baris peserta yang valid di dalam file CSV.');
  }

  return {
    headers,
    participants,
    suggestedMapping,
    detectedDelimiter: parsed.meta.delimiter || ',',
    warnings,
  };
}

/**
 * Parses a browser File object containing UTF-8 CSV data.
 */
export async function parseParticipantsCsvFile(file: File): Promise<CsvParseResult> {
  const text = await file.text();
  return parseParticipantsCsv(text);
}
