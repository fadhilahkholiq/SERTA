import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { NavBar } from '../components/layout/NavBar';
import { SiteFooter } from '../components/layout/SiteFooter';
import {
  ArrowRightIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  MaximizeIcon,
  PlayIcon,
} from '../components/ui/Icons';
import { usePageSeo } from '../lib/usePageSeo';

interface GuideStep {
  number: string;
  timeSeconds: number;
  timeLabel: string;
  shortLabel: string;
  badge: string;
  accentClass: string;
  title: string;
  summary: string;
  bullets: string[];
  screenshot: string;
  alt: string;
}

const GUIDE_STEPS: GuideStep[] = [
  {
    number: '01',
    timeSeconds: 0,
    timeLabel: '00:00',
    shortLabel: 'Buka Studio',
    badge: 'LANGKAH AWAL',
    accentClass: 'text-accent-blue-info',
    title: 'Buka Aplikasi SERTA dan Masuk ke Studio',
    summary:
      'Kunjungi beranda SERTA lalu klik Buka Studio untuk langsung bekerja di browser tanpa login, tanpa biaya server, dan tanpa instalasi.',
    bullets: [
      'Klik tombol Buka Studio dari beranda atau bilah navigasi atas.',
      'Ingin mencoba tanpa menyiapkan file? Pilih Demo Instan (20 peserta siap pakai).',
    ],
    screenshot: '/guide/01-halaman-utama.png',
    alt: 'Tampilan beranda SERTA dengan tombol Buka Studio dan pratinjau langsung',
  },
  {
    number: '02',
    timeSeconds: 4,
    timeLabel: '00:04',
    shortLabel: 'Unggah Template',
    badge: 'DESAIN SERTIFIKAT',
    accentClass: 'text-accent-purple',
    title: 'Siapkan dan Unggah Template Sertifikat Kosong',
    summary:
      'Di panel kiri pada bagian 1. Template Sertifikat, klik atau seret desain sertifikat kosong Anda dalam format PDF, PNG, atau JPG.',
    bullets: [
      'Disarankan memakai PDF vektor agar teks latar dan ornamen tetap tajam saat dicetak.',
      'Pastikan area nama penerima, peran, tanda tangan, dan sudut QR pada template masih kosong.',
    ],
    screenshot: '/guide/02-studio-awal.png',
    alt: 'Ruang kerja awal Studio SERTA dengan panel unggah template dan daftar peserta',
  },
  {
    number: '03',
    timeSeconds: 9,
    timeLabel: '00:09',
    shortLabel: 'Impor CSV',
    badge: 'DAFTAR PESERTA',
    accentClass: 'text-accent-blue-info',
    title: 'Impor Daftar Nama Peserta dari Excel atau CSV',
    summary:
      'Ekspor tabel peserta Anda menjadi file .csv lalu unggah ke bagian 2. Data Peserta (CSV). Daftar seluruh penerima langsung terbaca di tab Peserta.',
    bullets: [
      'Mendukung format CSV pemisah koma (,) maupun titik koma (;) dari Microsoft Excel.',
      'Anda dapat menyaring peserta, mencari nama, atau mencentang baris tertentu saja.',
    ],
    screenshot: '/guide/03-unggah-template-dan-csv.png',
    alt: 'Daftar 20 peserta CSV termuat berdampingan dengan pratinjau sertifikat PDF di kanvas Studio',
  },
  {
    number: '04',
    timeSeconds: 13,
    timeLabel: '00:13',
    shortLabel: 'Atur Layout & QR',
    badge: 'PENYESUAIAN TATA LETAK',
    accentClass: 'text-accent-orange',
    title: 'Sesuaikan Posisi Teks, Uji Nama Panjang, dan Pratinjau QR',
    summary:
      'Geser kotak nama, peran, tanda tangan PNG, atau kotak QR langsung di kanvas, lalu atur jenis huruf, warna, dan perataan pada panel kanan.',
    bullets: [
      'Klik Cek Nama Terpanjang untuk menguji penyesuaian ukuran font otomatis (auto-shrink).',
      'Aktifkan Pratinjau QR Asli untuk memastikan kode QR terlihat jelas dan tidak menutupi teks.',
    ],
    screenshot: '/guide/04-uji-nama-terpanjang-dan-qr.png',
    alt: 'Fitur Cek Nama Terpanjang mengecilkan font dari 37pt menjadi 23pt dan menampilkan kode QR asli',
  },
  {
    number: '05',
    timeSeconds: 20,
    timeLabel: '00:20',
    shortLabel: 'Ekspor Massal',
    badge: 'PROSES & UNDUH',
    accentClass: 'text-ink',
    title: 'Buat dan Unduh Semua Sertifikat Sekaligus',
    summary:
      'Pilih format hasil (PDF atau PNG) dan metode kemasan (arsip ZIP atau satu PDF gabungan), lalu klik Generate Semua di kanan bawah.',
    bullets: [
      'Butuh satu orang saja? Klik Unduh 1 File Ini atau ikon unduh pada baris peserta.',
      'Unduh arsip ZIP sertifikat sekaligus file manifest.json untuk mengaktifkan verifikasi QR.',
    ],
    screenshot: '/guide/05-ekspor-selesai.png',
    alt: 'Modal ekspor selesai menampilkan tombol Unduh Sertifikat dan Unduh manifest.json',
  },
  {
    number: '06',
    timeSeconds: 29,
    timeLabel: '00:29',
    shortLabel: 'Verifikasi QR',
    badge: 'CEK KEASLIAN',
    accentClass: 'text-accent-green-text',
    title: 'Verifikasi Keaslian Sertifikat Lewat Kode QR',
    summary:
      'Setiap sertifikat memiliki kode QR unik. Ketika dipindai atau dibuka di halaman Verifikasi, sistem memeriksa keasliannya dan menampilkan status resmi.',
    bullets: [
      'Unggah file manifest.json hasil ekspor ke hosting statis atau folder /registry/ acara Anda.',
      'Gunakan tab Pindai QR Kamera atau Verifikasi Offline jika ingin memeriksa secara lokal.',
    ],
    screenshot: '/guide/06-verifikasi-asli.png',
    alt: 'Halaman Verifikasi SERTA menampilkan lencana hijau TERVERIFIKASI ASLI untuk Rina Kusuma',
  },
];

const PREP_CARDS = [
  {
    eyebrow: '01 · DESAIN TEMPLATE',
    title: 'PDF Vektor atau PNG/JPG Resolusi Tinggi',
    body: 'Gunakan PDF ukuran A4 lanskap atau gambar minimal lebar 1600 piksel agar hasil cetak tajam. Sisakan ruang kosong untuk nama, tanda tangan opsional, dan kode QR.',
  },
  {
    eyebrow: '02 · FORMAT DATA PESERTA',
    title: 'Kolom Sederhana di Excel / Google Sheets',
    body: 'Siapkan kolom seperti id, nama, dan peran pada baris pertama lalu simpan sebagai CSV (Comma delimited). SERTA otomatis mengenali pemisah koma maupun titik koma.',
  },
  {
    eyebrow: '03 · VERIFIKASI SERTIFIKAT',
    title: 'Simpan manifest.json Tanpa Data Pribadi',
    body: 'File manifest.json hanya menyimpan kode verifikasi acara dan dapat dihosting secara gratis di Cloudflare Pages atau GitHub Pages. Data nama peserta tidak pernah diunggah.',
  },
];

export function GuidePage() {
  usePageSeo({
    title: 'Cara Generate Sertifikat secara Massal dengan SERTA',
    description:
      'Panduan langkah demi langkah membuat ribuan sertifikat PDF/PNG dari daftar CSV dan memverifikasi kode QR di SERTA, dilengkapi video demo dan screenshot.',
    path: '/panduan',
  });

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [activeChapter, setActiveChapter] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    if (lightboxIndex === null) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLightboxIndex(null);
      } else if (event.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % GUIDE_STEPS.length
        );
      } else if (event.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + GUIDE_STEPS.length) % GUIDE_STEPS.length
        );
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex]);

  const handleJumpChapter = (index: number) => {
    const step = GUIDE_STEPS[index];
    if (!step) return;
    setActiveChapter(index);
    const video = videoRef.current;
    if (video) {
      video.currentTime = step.timeSeconds;
      void video.play().catch(() => {
        // Ignore autoplay rejection if browser requires direct video control interaction
      });
    }
  };

  const handleVideoTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    const t = video.currentTime;
    let current = 0;
    for (let i = 0; i < GUIDE_STEPS.length; i++) {
      const step = GUIDE_STEPS[i];
      if (step && t >= step.timeSeconds) {
        current = i;
      }
    }
    setActiveChapter(current);
  };

  const lightboxStep =
    lightboxIndex !== null ? GUIDE_STEPS[lightboxIndex] ?? null : null;

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <NavBar />

      <main className="flex-1">
        {/* 1. Editorial Page Header */}
        <section className="border-b border-hairline bg-canvas">
          <div className="max-w-[1200px] mx-auto px-lg sm:px-3xl py-3xl sm:py-[48px] space-y-lg">
            <div className="space-y-md max-w-[780px]">
              <p className="text-eyebrow-uppercase-sm uppercase text-body-mid">
                PANDUAN PENGGUNAAN
              </p>
              <h1 className="text-display-lg-mobile sm:text-display-lg text-ink">
                Cara Membuat &amp; Memverifikasi Sertifikat di SERTA
              </h1>
              <p className="text-body-md text-body">
                Ikuti alur lengkap pembuatan sertifikat dari unggah desain template,
                impor daftar peserta Excel/CSV, hingga menghasilkan kode QR yang dapat
                diverifikasi keasliannya dalam hitungan menit.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-sm pt-xs">
              <a
                href="#video-demo"
                className="h-[40px] inline-flex items-center justify-center gap-xs whitespace-nowrap rounded-sm bg-primary text-on-primary hover:bg-ink-strong transition-colors text-body-sm-strong px-lg"
              >
                <PlayIcon className="w-4 h-4" />
                <span>Tonton Video Demo</span>
              </a>
              <a
                href="#langkah-demi-langkah"
                className="h-[40px] inline-flex items-center justify-center gap-xs whitespace-nowrap rounded-sm border border-hairline bg-canvas text-ink hover:bg-surface-subtle hover:border-ink transition-colors text-body-sm-strong px-lg"
              >
                <span>Lihat 6 Langkah Screenshot</span>
              </a>
              <Link
                to="/studio"
                className="h-[40px] inline-flex items-center gap-xs whitespace-nowrap text-body-sm-strong text-accent-blue-info hover:text-accent-blue-deep px-sm transition-colors"
              >
                <span>Langsung Buka Studio</span>
                <ArrowRightIcon className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* 2. Interactive Video Demo Section */}
        <section
          id="video-demo"
          className="bg-canvas-stage border-b border-hairline py-3xl sm:py-[48px]"
          style={{
            backgroundImage: 'radial-gradient(#c8c8c8 1px, transparent 1px)',
            backgroundSize: '16px 16px',
          }}
        >
          <div className="max-w-[1200px] mx-auto px-lg sm:px-3xl space-y-xl">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-md">
              <div className="space-y-xs">
                <p className="font-mono text-caption-mono uppercase text-body-mid">
                  VIDEO DEMO · 34 DETIK
                </p>
                <h2 className="text-display-sm sm:text-display-md text-ink">
                  Simulasi Alur Lengkap dari Awal Hingga Verifikasi QR
                </h2>
              </div>
              <Link
                to="/demo"
                className="inline-flex items-center gap-xs whitespace-nowrap rounded-sm border border-hairline bg-canvas px-md py-sm text-body-sm-strong text-ink hover:border-ink transition-colors self-start sm:self-auto"
              >
                <PlayIcon className="w-3.5 h-3.5 text-accent-blue-info" />
                <span>Coba Langsung di Demo Instan</span>
              </Link>
            </div>

            <div className="rounded-md border border-hairline bg-canvas shadow-elevated overflow-hidden">
              {/* Window Title Chrome */}
              <div className="flex items-center justify-between gap-md px-lg py-sm border-b border-hairline bg-surface-subtle">
                <div className="flex items-center gap-sm">
                  <span className="flex items-center gap-[5px]" aria-hidden="true">
                    <span className="w-2.5 h-2.5 rounded-full bg-hairline" />
                    <span className="w-2.5 h-2.5 rounded-full bg-hairline" />
                    <span className="w-2.5 h-2.5 rounded-full bg-hairline" />
                  </span>
                  <span className="font-mono text-caption-mono text-body-mid">
                    demo-pembuatan-sertifikat-serta.mp4
                  </span>
                </div>
                <span className="font-mono text-[11px] px-sm py-[2px] rounded-sm border border-hairline bg-canvas text-body-mid">
                  1280×800 · MP4
                </span>
              </div>

              {/* Video Player */}
              <div className="bg-primary">
                <video
                  ref={videoRef}
                  src="/guide/demo-pembuatan-sertifikat-serta.mp4"
                  poster="/guide/01-halaman-utama.png"
                  controls
                  playsInline
                  preload="metadata"
                  onTimeUpdate={handleVideoTimeUpdate}
                  className="w-full max-h-[680px] mx-auto block"
                >
                  Browser Anda tidak mendukung pemutar video HTML5.
                </video>
              </div>

              {/* Interactive Chapter Jump Strip */}
              <div className="p-md sm:p-lg border-t border-hairline bg-canvas space-y-sm">
                <p className="font-mono text-[11px] uppercase text-body-mid">
                  PILIH BAGIAN VIDEO UNTUK MELOMPAT KE LANGKAH TERTENTU
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-xs">
                  {GUIDE_STEPS.map((step, index) => {
                    const isActive = activeChapter === index;
                    return (
                      <button
                        key={step.number}
                        type="button"
                        onClick={() => handleJumpChapter(index)}
                        className={`text-left rounded-sm border px-md py-sm transition-colors ${
                          isActive
                            ? 'bg-primary text-on-primary border-primary'
                            : 'bg-surface-subtle text-ink border-hairline hover:border-ink'
                        }`}
                      >
                        <div
                          className={`font-mono text-[11px] ${
                            isActive ? 'text-mute-soft' : 'text-body-mid'
                          }`}
                        >
                          {step.number} · {step.timeLabel}
                        </div>
                        <div className="text-caption font-semibold truncate">
                          {step.shortLabel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Step-by-Step Illustrated Guide */}
        <section
          id="langkah-demi-langkah"
          className="max-w-[1200px] mx-auto px-lg sm:px-3xl py-[56px] space-y-3xl"
        >
          <div className="border-b border-hairline pb-lg space-y-xs">
            <p className="text-eyebrow-uppercase-sm uppercase text-body-mid">
              PANDUAN VISUAL
            </p>
            <h2 className="text-display-md text-ink">
              Enam Langkah Pembuatan Sertifikat dari Awal Hingga Verifikasi
            </h2>
          </div>

          <div className="space-y-3xl">
            {GUIDE_STEPS.map((step, index) => (
              <article
                key={step.number}
                className="grid grid-cols-1 lg:grid-cols-12 gap-xl lg:gap-2xl items-center pb-3xl border-b border-hairline last:border-b-0 last:pb-0"
              >
                {/* Step Narrative */}
                <div
                  className={`lg:col-span-5 space-y-md ${
                    index % 2 === 1 ? 'lg:order-2' : 'lg:order-1'
                  }`}
                >
                  <div className="flex items-center gap-sm">
                    <span className="font-mono text-caption font-semibold px-sm py-[3px] rounded-sm bg-primary text-on-primary">
                      {step.number}
                    </span>
                    <span
                      className={`font-mono text-caption-mono uppercase ${step.accentClass}`}
                    >
                      {step.badge}
                    </span>
                  </div>

                  <h3 className="text-display-sm text-ink">{step.title}</h3>
                  <p className="text-body-md text-body">{step.summary}</p>

                  <ul className="space-y-sm pt-xs">
                    {step.bullets.map((bullet) => (
                      <li
                        key={bullet}
                        className="flex items-start gap-sm text-body-sm text-body-mid"
                      >
                        <CheckIcon className="w-4 h-4 text-accent-green-text shrink-0 mt-[3px]" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="pt-xs flex flex-wrap items-center gap-sm">
                    <button
                      type="button"
                      onClick={() => setLightboxIndex(index)}
                      className="inline-flex items-center gap-xs rounded-sm border border-hairline bg-surface-subtle hover:border-ink px-md py-xs text-caption font-semibold text-ink transition-colors"
                    >
                      <MaximizeIcon className="w-3.5 h-3.5" />
                      <span>Perbesar Screenshot</span>
                    </button>
                    <a
                      href="#video-demo"
                      onClick={() => handleJumpChapter(index)}
                      className="inline-flex items-center gap-xs text-caption font-semibold text-accent-blue-info hover:text-accent-blue-deep transition-colors"
                    >
                      <PlayIcon className="w-3.5 h-3.5" />
                      <span>Putar Bagian Ini ({step.timeLabel})</span>
                    </a>
                  </div>
                </div>

                {/* Framed Screenshot Stage */}
                <div
                  className={`lg:col-span-7 ${
                    index % 2 === 1 ? 'lg:order-1' : 'lg:order-2'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(index)}
                    aria-label={`Perbesar screenshot langkah ${step.number}: ${step.title}`}
                    className="group w-full text-left rounded-md border border-hairline bg-canvas-stage p-md sm:p-lg transition-colors hover:border-ink focus:outline-none focus:ring-2 focus:ring-accent-blue-info"
                    style={{
                      backgroundImage:
                        'radial-gradient(#c8c8c8 1px, transparent 1px)',
                      backgroundSize: '16px 16px',
                    }}
                  >
                    <div className="rounded-sm border border-hairline bg-canvas overflow-hidden shadow-elevated">
                      <img
                        src={step.screenshot}
                        alt={step.alt}
                        loading="lazy"
                        className="w-full h-auto block"
                      />
                    </div>
                    <div className="mt-sm flex items-center justify-between gap-sm text-[11px] text-body-mid">
                      <span className="font-mono truncate">
                        Langkah {step.number} — {step.shortLabel}
                      </span>
                      <span className="inline-flex items-center gap-xxs font-medium text-ink group-hover:text-accent-blue-info shrink-0">
                        <MaximizeIcon className="w-3 h-3" />
                        <span>Klik untuk perbesar</span>
                      </span>
                    </div>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 4. Practical Checklist / Tips */}
        <section className="bg-surface-subtle border-y border-hairline py-[56px]">
          <div className="max-w-[1200px] mx-auto px-lg sm:px-3xl space-y-xl">
            <div className="space-y-xs">
              <p className="text-eyebrow-uppercase-sm uppercase text-body-mid">
                PERSIAPAN PRAKTIS
              </p>
              <h2 className="text-display-md text-ink">
                Hal yang Perlu Disiapkan Sebelum Mulai
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-lg">
              {PREP_CARDS.map((card) => (
                <article
                  key={card.eyebrow}
                  className="rounded-md border border-hairline bg-canvas p-xl space-y-sm"
                >
                  <p className="font-mono text-caption-mono uppercase text-body-mid">
                    {card.eyebrow}
                  </p>
                  <h3 className="text-display-xs text-ink">{card.title}</h3>
                  <p className="text-body-sm text-body">{card.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Closing CTA Band */}
        <section className="max-w-[1200px] mx-auto px-lg sm:px-3xl py-[56px]">
          <div className="rounded-md border border-hairline bg-surface-subtle p-2xl sm:p-3xl flex flex-col md:flex-row md:items-center justify-between gap-xl">
            <div className="max-w-[600px] space-y-sm">
              <p className="font-mono text-caption-mono uppercase text-body-mid">
                SIAP MENCOBA
              </p>
              <h2 className="text-display-sm sm:text-display-md text-ink">
                Mulai Buat Sertifikat Acara Anda di Studio Sekarang
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-sm shrink-0">
              <Link
                to="/demo"
                className="h-[44px] inline-flex items-center justify-center gap-xs whitespace-nowrap rounded-sm border border-hairline bg-canvas text-ink hover:border-ink hover:bg-surface-subtle transition-colors text-button-md px-xl"
              >
                <PlayIcon className="w-4 h-4" />
                <span>Coba Demo Instan</span>
              </Link>
              <Link
                to="/studio"
                className="group h-[44px] inline-flex items-center justify-center gap-xs whitespace-nowrap rounded-sm bg-primary text-on-primary hover:bg-ink-strong transition-colors text-button-md px-xl"
              >
                <span>Buka Studio</span>
                <ArrowRightIcon className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />

      {/* Screenshot Lightbox Modal */}
      {lightboxStep && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Screenshot Langkah ${lightboxStep.number}`}
          className="fixed inset-0 z-50 bg-primary/80 flex items-center justify-center p-md sm:p-2xl"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="w-full max-w-[1120px] rounded-md border border-hairline bg-canvas shadow-elevated overflow-hidden flex flex-col max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-md px-lg py-md border-b border-hairline bg-surface-subtle">
              <div className="flex items-center gap-sm min-w-0">
                <span className="font-mono text-caption font-semibold px-sm py-[2px] rounded-sm bg-primary text-on-primary shrink-0">
                  {lightboxStep.number}
                </span>
                <h3 className="text-body-sm-strong text-ink truncate">
                  {lightboxStep.title}
                </h3>
              </div>

              <div className="flex items-center gap-xs shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex(
                      (lightboxIndex - 1 + GUIDE_STEPS.length) %
                        GUIDE_STEPS.length
                    )
                  }
                  aria-label="Screenshot sebelumnya"
                  className="h-[32px] w-[32px] inline-flex items-center justify-center rounded-sm border border-hairline bg-canvas text-ink hover:border-ink transition-colors"
                >
                  <ChevronLeftIcon className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((lightboxIndex + 1) % GUIDE_STEPS.length)
                  }
                  aria-label="Screenshot berikutnya"
                  className="h-[32px] w-[32px] inline-flex items-center justify-center rounded-sm border border-hairline bg-canvas text-ink hover:border-ink transition-colors"
                >
                  <ChevronRightIcon className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxIndex(null)}
                  aria-label="Tutup pratinjau"
                  className="h-[32px] w-[32px] inline-flex items-center justify-center rounded-sm border border-hairline bg-canvas text-ink hover:border-ink transition-colors"
                >
                  <CloseIcon className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-md sm:p-lg bg-canvas-stage overflow-auto flex-1">
              <img
                src={lightboxStep.screenshot}
                alt={lightboxStep.alt}
                className="w-full h-auto rounded-sm border border-hairline bg-canvas block mx-auto"
              />
            </div>

            <div className="px-lg py-sm border-t border-hairline bg-canvas text-body-sm text-body-mid flex items-center justify-between gap-md">
              <span>{lightboxStep.summary}</span>
              <span className="font-mono text-caption text-mute shrink-0">
                {lightboxIndex + 1} / {GUIDE_STEPS.length}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
