import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  buildCanonicalPayload,
  buildVerificationUrl,
  computeCertificateHash,
  constantTimeEqual,
  decodeBase64Url,
  encodeBase64Url,
  generateSalt,
  parseVerificationUrl,
} from '../crypto';

describe('crypto engine', () => {
  it('normalizes NFC unicode and trims whitespace in canonical payload', async () => {
    const decomposed = 'Siti\u0020A\u0301isyah'; // A + combining acute
    const composed = 'Siti \u00C1isyah';
    const salt = '0123456789abcdef0123456789abcdef';

    const payloadA = buildCanonicalPayload('  CERT-001 ', `  ${decomposed}  `, ' Peserta ', salt);
    const payloadB = buildCanonicalPayload('CERT-001', composed, 'Peserta', salt);

    expect(payloadA).toBe(`v1|CERT-001|${composed}|Peserta|${salt}`);
    expect(payloadA).toBe(payloadB);

    const hashA = await computeCertificateHash({
      certId: '  CERT-001 ',
      name: decomposed,
      role: ' Peserta ',
      salt,
    });
    const expectedNodeSha = createHash('sha256').update(payloadB, 'utf8').digest('hex');

    expect(hashA).toBe(expectedNodeSha);
    expect(hashA).toMatch(/^[a-f0-9]{64}$/);
  });

  it('generates 128-bit hex salt and constant-time equality checks', () => {
    const salt1 = generateSalt();
    const salt2 = generateSalt();
    expect(salt1).toMatch(/^[a-f0-9]{32}$/);
    expect(salt2).toMatch(/^[a-f0-9]{32}$/);
    expect(salt1).not.toBe(salt2);

    const sample = 'a'.repeat(64);
    expect(constantTimeEqual(sample, sample.toUpperCase())).toBe(true);
    expect(constantTimeEqual(sample, 'b' + 'a'.repeat(63))).toBe(false);
    expect(constantTimeEqual(sample, 'a'.repeat(63))).toBe(false);
  });

  it('encodes and decodes UTF-8 Base64URL strings without padding', () => {
    const raw = JSON.stringify({
      i: 'CERT-099',
      n: 'Prof. Dr. Ir. Hendrawan Kusumawardhana, M.Sc. — SERTA',
      r: 'Pembicara Utama',
    });
    const encoded = encodeBase64Url(raw);
    expect(encoded).not.toContain('+');
    expect(encoded).not.toContain('/');
    expect(encoded).not.toContain('=');
    expect(decodeBase64Url(encoded)).toBe(raw);
  });

  it('roundtrips compact QR verification URL with optional external manifest', async () => {
    const salt = 'abcdef0123456789abcdef0123456789';
    const hash = await computeCertificateHash({
      certId: 'CERT-007',
      name: 'Rina Kusuma',
      role: 'Peserta',
      salt,
    });

    const url = buildVerificationUrl({
      baseUrl: 'https://serta.pages.dev/',
      eventSlug: 'workshop-2026',
      certId: 'CERT-007',
      name: 'Rina Kusuma',
      role: 'Peserta',
      hash,
      externalManifestUrl: 'https://cdn.example.org/manifest.json',
    });

    const decoded = parseVerificationUrl(url);
    expect(decoded).toEqual({
      version: 1,
      eventSlug: 'workshop-2026',
      data: {
        i: 'CERT-007',
        n: 'Rina Kusuma',
        r: 'Peserta',
      },
      hash,
      externalManifestUrl: 'https://cdn.example.org/manifest.json',
    });
  });

  it('rejects invalid QR URLs and non-HTTPS external manifest URLs', async () => {
    const validHash = 'a'.repeat(64);
    const validD = encodeBase64Url(JSON.stringify({ i: 'CERT-1', n: 'Budi' }));

    expect(parseVerificationUrl('')).toBeNull();
    expect(parseVerificationUrl(`?v=2&e=ev&d=${validD}&h=${validHash}`)).toBeNull();
    expect(parseVerificationUrl(`?v=1&e=ev&d=${validD}&h=short`)).toBeNull();
    expect(parseVerificationUrl(`?v=1&e=ev&d=!!!&h=${validHash}`)).toBeNull();
    expect(
      parseVerificationUrl(
        `?v=1&e=ev&d=${validD}&h=${validHash}&m=${encodeURIComponent('http://insecure.example.com/m.json')}`
      )
    ).toBeNull();
  });
});
