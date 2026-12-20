import { describe, expect, it } from 'vitest';
import {
  buildVerificationUrl,
  computeCertificateHash,
  parseVerificationUrl,
} from '../crypto';
import {
  computeRevocationHash,
  createManifest,
  mergeAndRevokeManifest,
  parseManifestJson,
  serializeManifestJson,
  verifyQrAgainstManifest,
} from '../manifestManager';

describe('manifestManager engine', () => {
  it('creates, serializes, and parses Zero-PII manifests', async () => {
    const salt = '00112233445566778899aabbccddeeff';
    const hash1 = await computeCertificateHash({
      certId: 'CERT-001',
      name: 'Rina Kusuma',
      role: 'Peserta',
      salt,
    });

    const manifest = createManifest({
      eventSlug: 'demo-2026',
      eventName: 'Workshop Komunitas 2026',
      organizer: 'Komunitas SERTA',
      issuedAt: '2026-12-20',
      salt,
      hashes: [hash1, hash1.toUpperCase()],
    });

    expect(manifest.hashes).toEqual([hash1]);
    const json = serializeManifestJson(manifest);
    expect(json).not.toContain('Rina Kusuma');

    const parsed = parseManifestJson(json);
    expect(parsed).toEqual(manifest);
  });

  it('locks salt, merges new hashes, and revokes typo hashes cleanly', async () => {
    const lockedSalt = '11223344556677889900aabbccddeeff';
    const typoHash = await computeCertificateHash({
      certId: 'CERT-002',
      name: 'Budi Santso', // typo
      role: 'Peserta',
      salt: lockedSalt,
    });
    const fixedHash = await computeCertificateHash({
      certId: 'CERT-002',
      name: 'Budi Santoso', // corrected
      role: 'Peserta',
      salt: lockedSalt,
    });
    const lateHash = await computeCertificateHash({
      certId: 'CERT-003',
      name: 'Sari Wulandari',
      role: 'Panitia',
      salt: lockedSalt,
    });

    const existing = createManifest({
      eventSlug: 'konferensi-2026',
      eventName: 'Konferensi Terbuka',
      organizer: 'Komunitas ID',
      issuedAt: '2026-12-20',
      salt: lockedSalt,
      hashes: [typoHash],
    });

    const computedTypo = await computeRevocationHash({
      certId: 'CERT-002',
      name: 'Budi Santso',
      role: 'Peserta',
      lockedSalt: existing.salt,
    });

    const merged = mergeAndRevokeManifest({
      existing,
      addedHashes: [fixedHash, lateHash],
      revokedHashes: [computedTypo],
    });

    expect(merged.manifest.salt).toBe(lockedSalt);
    expect(merged.addedCount).toBe(2);
    expect(merged.revokedCount).toBe(1);
    expect(merged.manifest.hashes).not.toContain(typoHash);
    expect(merged.manifest.hashes).toContain(fixedHash);
    expect(merged.manifest.hashes).toContain(lateHash);
  });

  it('verifies authentic QR URLs and detects tampering or revocation', async () => {
    const salt = 'ffeeddccbbaa99887766554433221100';
    const validHash = await computeCertificateHash({
      certId: 'CERT-010',
      name: 'Dewi Anggraini',
      role: 'Peserta',
      salt,
    });

    const manifest = createManifest({
      eventSlug: 'demo-2026',
      eventName: 'Demo Event',
      organizer: 'SERTA',
      issuedAt: '2026-12-20',
      salt,
      hashes: [validHash],
    });

    const validUrl = buildVerificationUrl({
      baseUrl: 'https://serta.pages.dev',
      eventSlug: 'demo-2026',
      certId: 'CERT-010',
      name: 'Dewi Anggraini',
      role: 'Peserta',
      hash: validHash,
    });

    const validDecoded = parseVerificationUrl(validUrl)!;
    const validRes = await verifyQrAgainstManifest({
      decoded: validDecoded,
      manifest,
      manifestSource: 'registry',
    });
    expect(validRes.status).toBe('valid');

    // Tamper 1 character in the Base64URL payload `d`
    const tamperedDecoded = {
      ...validDecoded,
      data: { ...validDecoded.data, n: 'Dewi Anggrainj' },
    };
    const tamperedRes = await verifyQrAgainstManifest({
      decoded: tamperedDecoded,
      manifest,
      manifestSource: 'registry',
    });
    expect(tamperedRes.status).toBe('tampered');

    // Revoke from manifest while keeping valid URL signature
    const revoked = mergeAndRevokeManifest({
      existing: manifest,
      addedHashes: [],
      revokedHashes: [validHash],
    }).manifest;
    const revokedRes = await verifyQrAgainstManifest({
      decoded: validDecoded,
      manifest: revoked,
      manifestSource: 'registry',
    });
    expect(revokedRes.status).toBe('revoked_or_missing');
  });
});
