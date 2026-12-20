import { useState } from 'react';
import type { VerificationResult } from '../../types/manifest';
import {
  ChevronDownIcon,
  LockIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
} from '../ui/Icons';

interface VerificationCardProps {
  result: VerificationResult;
}

const SOURCE_LABELS = {
  registry: 'Registri Statis Internal (/registry)',
  external: 'Manifest HTTPS Eksternal',
  manual: 'File manifest.json Lokal (Offline)',
} as const;

export function VerificationCard({ result }: VerificationCardProps) {
  const [showProof, setShowProof] = useState(false);
  const isValid = result.status === 'valid';

  const badgeText =
    result.status === 'valid'
      ? 'TERVERIFIKASI ASLI'
      : result.status === 'revoked_or_missing'
        ? 'TIDAK VALID / DICABUT'
        : result.status === 'manifest_unavailable'
          ? 'MANIFEST TIDAK DAPAT DIAKSES'
          : 'TIDAK VALID';

  let externalOrigin: string | null = null;
  if (result.decoded?.externalManifestUrl) {
    try {
      externalOrigin = new URL(result.decoded.externalManifestUrl).origin;
    } catch {
      externalOrigin = null;
    }
  }

  return (
    <article className="rounded-md border border-hairline bg-canvas shadow-elevated overflow-hidden">
      {/* 4px Semantic Top Accent Strip */}
      <div
        className={`h-[4px] w-full ${
          isValid ? 'bg-accent-green' : 'bg-accent-red'
        }`}
      />

      <div className="p-2xl sm:p-3xl space-y-xl">
        {/* Authoritative Certificate Seal Header */}
        <div className="flex items-start justify-between gap-lg">
          <div className="space-y-md min-w-0">
            <span
              className={`inline-flex items-center gap-xs rounded-sm px-[10px] py-xs text-caption font-semibold ${
                isValid
                  ? 'bg-accent-green text-primary'
                  : 'bg-accent-red text-on-primary'
              }`}
            >
              {isValid ? (
                <ShieldCheckIcon className="w-3.5 h-3.5" />
              ) : (
                <ShieldAlertIcon className="w-3.5 h-3.5" />
              )}
              <span>{badgeText}</span>
            </span>

            {result.decoded ? (
              <div>
                <h1 className="text-display-sm sm:text-display-md text-ink break-words">
                  {result.decoded.data.n}
                </h1>
                <p className="text-body-sm text-body-mid mt-xs">{result.reason}</p>
              </div>
            ) : (
              <div>
                <h1 className="text-display-sm text-ink">Gagal Memverifikasi QR</h1>
                <p className="text-body-sm text-body mt-xs">{result.reason}</p>
              </div>
            )}
          </div>

          {/* Authoritative Seal Emblem */}
          <div
            aria-hidden="true"
            className={`hidden sm:flex w-12 h-12 rounded-md border items-center justify-center shrink-0 ${
              isValid
                ? 'bg-surface-subtle border-accent-green-text/30 text-accent-green-text'
                : 'bg-surface-subtle border-accent-red/30 text-accent-red'
            }`}
          >
            {isValid ? (
              <ShieldCheckIcon className="w-6 h-6" />
            ) : (
              <ShieldAlertIcon className="w-6 h-6" />
            )}
          </div>
        </div>

        {/* Structured Key-Value Grid with Hairline Dividers (XSS-safe text nodes) */}
        {result.decoded && (
          <dl className="grid grid-cols-1 sm:grid-cols-2 border border-hairline rounded-md divide-y sm:divide-y-0 bg-canvas overflow-hidden">
            <div className="p-md border-b border-hairline sm:border-r">
              <dt className="text-eyebrow-uppercase-sm uppercase text-body-mid">
                ID Sertifikat
              </dt>
              <dd className="font-mono text-body-sm text-ink-strong mt-xxs break-all">
                {result.decoded.data.i}
              </dd>
            </div>

            <div className="p-md border-b border-hairline">
              <dt className="text-eyebrow-uppercase-sm uppercase text-body-mid">
                Peran / Kategori
              </dt>
              <dd className="text-body-sm text-ink-strong mt-xxs">
                {result.decoded.data.r || '—'}
              </dd>
            </div>

            <div className="p-md border-b border-hairline sm:border-r">
              <dt className="text-eyebrow-uppercase-sm uppercase text-body-mid">
                Acara
              </dt>
              <dd className="text-body-sm text-ink-strong mt-xxs">
                {result.manifest?.eventName ?? result.decoded.eventSlug}
              </dd>
            </div>

            <div className="p-md border-b border-hairline">
              <dt className="text-eyebrow-uppercase-sm uppercase text-body-mid">
                Penyelenggara
              </dt>
              <dd className="text-body-sm text-ink-strong mt-xxs">
                {result.manifest?.organizer ?? '—'}
              </dd>
            </div>

            <div className="p-md sm:border-r border-b sm:border-b-0 border-hairline">
              <dt className="text-eyebrow-uppercase-sm uppercase text-body-mid">
                Tanggal Terbit
              </dt>
              <dd className="font-mono text-body-sm text-ink-strong mt-xxs">
                {result.manifest?.issuedAt ?? '—'}
              </dd>
            </div>

            <div className="p-md">
              <dt className="text-eyebrow-uppercase-sm uppercase text-body-mid">
                Sumber Manifest
              </dt>
              <dd className="text-body-sm text-ink-strong mt-xxs">
                {result.manifestSource ? SOURCE_LABELS[result.manifestSource] : '—'}
                {externalOrigin && (
                  <span className="block font-mono text-caption-mono text-body-mid mt-xxs">
                    Host: {externalOrigin}
                  </span>
                )}
              </dd>
            </div>
          </dl>
        )}

        {/* Collapsible Hash Comparison Box */}
        {result.decoded && (
          <div className="pt-sm border-t border-hairline">
            <button
              type="button"
              onClick={() => setShowProof((v) => !v)}
              className="inline-flex items-center gap-xs text-caption font-semibold text-accent-blue-info hover:text-accent-blue-deep transition-colors"
            >
              <LockIcon className="w-3.5 h-3.5" />
              <span>
                {showProof ? 'Sembunyikan Bukti Hash SHA-256' : 'Lihat Bukti Hash SHA-256'}
              </span>
              <ChevronDownIcon
                className={`w-3.5 h-3.5 transition-transform ${
                  showProof ? 'rotate-180' : ''
                }`}
              />
            </button>

            {showProof && (
              <div className="mt-md rounded-md border border-hairline bg-surface-subtle p-md space-y-sm font-mono text-caption-mono text-body">
                <div>
                  <span className="block text-[11px] uppercase text-body-mid">
                    Hash pada QR URL
                  </span>
                  <span className="break-all text-ink">{result.decoded.hash}</span>
                </div>
                {result.computedHash && (
                  <div className="pt-sm border-t border-hairline">
                    <span className="block text-[11px] uppercase text-body-mid">
                      Hash Terhitung (Kanonik v1 + Salt)
                    </span>
                    <span
                      className={`break-all font-medium ${
                        isValid ? 'text-accent-green-text' : 'text-accent-red'
                      }`}
                    >
                      {result.computedHash}
                    </span>
                  </div>
                )}
                {result.manifest && (
                  <div className="pt-sm border-t border-hairline text-body-mid flex flex-wrap items-center justify-between gap-xs">
                    <span className="whitespace-nowrap">
                      Algoritma: {result.manifest.hashAlgorithm}
                    </span>
                    <span className="whitespace-nowrap">
                      Total hash terdaftar: {result.manifest.hashCount}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
