import { Link } from 'react-router-dom';
import { HeroMiniStudio } from '../components/home/HeroMiniStudio';
import { NavBar } from '../components/layout/NavBar';
import { SiteFooter } from '../components/layout/SiteFooter';
import { usePageSeo } from '../lib/usePageSeo';
import {
  ArrowRightIcon,
  CheckIcon,
  CpuIcon,
  DownloadIcon,
  FileTextIcon,
  LayersIcon,
  PlayIcon,
  QrIcon,
  ShieldCheckIcon,
  SlidersIcon,
  UploadIcon,
} from '../components/ui/Icons';

const HERO_STATS = [
  { label: 'Data Privat', sub: 'Tetap di Perangkat' },
  { label: 'PDF & PNG', sub: 'Tajam Siap Cetak' },
  { label: 'Sekali Klik', sub: 'Ratusan Sertifikat' },
  { label: 'QR Resmi', sub: 'Anti Pemalsuan' },
];

export function HomePage() {
  usePageSeo({
    title: 'SERTA — Buat Sertifikat Massal & Verifikasi QR Langsung di Browser',
    description:
      'Buat ribuan sertifikat acara berformat PDF atau gambar PNG/JPG dari daftar Excel/CSV dan verifikasi keasliannya lewat kode QR langsung di browser.',
    path: '/',
  });

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <NavBar />

      <main className="flex-1">
        {/* 1. Editorial 2-Column Split Hero */}
        <section className="max-w-[1200px] mx-auto px-lg sm:px-3xl pt-3xl pb-[64px]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-2xl lg:gap-3xl items-center">
            {/* Left Column (lg:col-span-6) */}
            <div className="lg:col-span-6 space-y-xl">
              <h1 className="text-display-lg-mobile sm:text-display-lg lg:text-display-xl text-ink">
                Buat Ribuan Sertifikat &amp; Verifikasi QR Langsung dari Browser
              </h1>

              <p className="text-body-md text-body max-w-[540px]">
                Unggah desain sertifikat Anda (PDF, PNG, atau JPG) dan daftar peserta
                dari Excel/CSV. Semua sertifikat dibuat otomatis di perangkat Anda tanpa
                mengirim data pribadi peserta ke mana pun.
              </p>

              <div className="flex flex-wrap items-center gap-sm pt-xs">
                <Link
                  to="/studio"
                  className="group h-[44px] inline-flex items-center justify-center gap-xs whitespace-nowrap rounded-sm bg-primary text-on-primary hover:bg-ink-strong transition-colors text-button-md px-xl"
                >
                  <span>Buka Studio</span>
                  <ArrowRightIcon className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </Link>

                <Link
                  to="/demo"
                  className="h-[44px] inline-flex items-center justify-center gap-xs whitespace-nowrap rounded-sm border border-hairline bg-canvas text-ink hover:bg-surface-subtle hover:border-ink transition-colors text-button-md px-xl"
                >
                  <PlayIcon className="w-4 h-4" />
                  <span>Coba Demo Instan</span>
                </Link>

                <Link
                  to="/verify"
                  className="h-[44px] inline-flex items-center gap-xs whitespace-nowrap text-body-sm-strong text-body-mid hover:text-ink px-sm transition-colors"
                >
                  <ShieldCheckIcon className="w-4 h-4" />
                  <span>Verifikasi QR</span>
                </Link>
              </div>

              {/* Balanced 4-Stat Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 border border-hairline rounded-md bg-canvas divide-y sm:divide-y-0 sm:divide-x divide-hairline overflow-hidden">
                {HERO_STATS.map((stat) => (
                  <div key={stat.label} className="px-md py-md space-y-[2px]">
                    <div className="text-caption font-semibold text-ink whitespace-nowrap">
                      {stat.label}
                    </div>
                    <div className="text-[11px] text-body-mid whitespace-nowrap">
                      {stat.sub}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Column (lg:col-span-6) — Interactive Mini-Studio Showcase */}
            <div className="lg:col-span-6">
              <HeroMiniStudio />
            </div>
          </div>
        </section>

        {/* 2. Asymmetric 12-Column Bento Grid */}
        <section className="max-w-[1200px] mx-auto px-lg sm:px-3xl pb-[64px] space-y-xl">
          <div className="border-b border-hairline pb-lg">
            <p className="text-eyebrow-uppercase-sm uppercase text-body-mid mb-xs">
              FITUR UTAMA
            </p>
            <h2 className="text-display-md text-ink">
              Dirancang untuk Panitia, Komunitas, dan Akurasi Cetak
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-stretch">
            {/* Bento 1 (lg:col-span-7, White/Hairline) */}
            <article className="lg:col-span-7 rounded-md border border-hairline bg-canvas p-2xl flex flex-col justify-between gap-xl transition-colors hover:border-ink">
              <div className="space-y-md">
                <div className="flex items-center justify-between gap-sm">
                  <div className="flex items-center gap-sm">
                    <span className="w-8 h-8 rounded-sm border border-hairline bg-surface-subtle flex items-center justify-center text-accent-blue-info shrink-0">
                      <FileTextIcon className="w-4 h-4" />
                    </span>
                    <span className="font-mono text-caption-mono uppercase text-body-mid">
                      DESAIN FLEKSIBEL
                    </span>
                  </div>
                  <span className="text-[11px] px-sm py-[3px] rounded-sm bg-surface-subtle border border-hairline text-ink font-medium whitespace-nowrap">
                    Ukuran Hemat
                  </span>
                </div>

                <h3 className="text-display-sm text-ink">
                  Gunakan Desain PDF Maupun Gambar Sendiri
                </h3>
                <p className="text-body-sm text-body">
                  Pakai desain sertifikat dari Canva, Figma, PowerPoint, atau aplikasi
                  desain apa pun. Posisi nama, tanda tangan, dan kode QR tetap presisi
                  saat dicetak maupun dibagikan.
                </p>
              </div>

              {/* Micro-UI 3-Column Spec Grid */}
              <div className="rounded-md border border-hairline bg-surface-subtle p-sm grid grid-cols-1 sm:grid-cols-3 gap-sm">
                <div className="rounded-sm border border-hairline bg-canvas p-md space-y-xxs">
                  <div className="flex items-center gap-xs text-accent-blue-info">
                    <FileTextIcon className="w-3.5 h-3.5 shrink-0" />
                    <span className="font-mono text-[10px] uppercase text-body-mid">
                      FORMAT
                    </span>
                  </div>
                  <div className="text-caption font-semibold text-ink">
                    PDF, PNG &amp; JPG
                  </div>
                </div>

                <div className="rounded-sm border border-hairline bg-canvas p-md space-y-xxs">
                  <div className="flex items-center gap-xs text-accent-blue-info">
                    <SlidersIcon className="w-3.5 h-3.5 shrink-0" />
                    <span className="font-mono text-[10px] uppercase text-body-mid">
                      TATA LETAK
                    </span>
                  </div>
                  <div className="text-caption font-semibold text-ink">
                    Geser &amp; Atur Bebas
                  </div>
                </div>

                <div className="rounded-sm border border-hairline bg-canvas p-md space-y-xxs">
                  <div className="flex items-center gap-xs text-accent-blue-info">
                    <DownloadIcon className="w-3.5 h-3.5 shrink-0" />
                    <span className="font-mono text-[10px] uppercase text-body-mid">
                      DISTRIBUSI
                    </span>
                  </div>
                  <div className="text-caption font-semibold text-ink">
                    Ringan via WA/Email
                  </div>
                </div>
              </div>
            </article>

            {/* Bento 2 (lg:col-span-5, Dark #080808) */}
            <article className="lg:col-span-5 rounded-md border border-primary bg-primary text-on-primary p-2xl flex flex-col justify-between gap-xl">
              <div className="space-y-md">
                <div className="flex items-center justify-between gap-sm">
                  <div className="flex items-center gap-sm">
                    <span className="w-8 h-8 rounded-sm border border-body bg-ink-strong flex items-center justify-center text-accent-blue shrink-0">
                      <CpuIcon className="w-4 h-4" />
                    </span>
                    <span className="font-mono text-caption-mono uppercase text-mute-soft">
                      KINERJA LANCAR
                    </span>
                  </div>
                  <span className="text-[11px] px-sm py-[3px] rounded-sm bg-ink-strong border border-body text-on-primary font-medium whitespace-nowrap">
                    Anti Macet
                  </span>
                </div>

                <h3 className="text-display-sm">
                  Buat Ratusan Sertifikat Tanpa Browser Lemot
                </h3>
                <p className="text-body-sm text-mute-soft">
                  Pembuatan ratusan file berjalan mulus di latar belakang. Pantau
                  kemajuannya secara langsung atau batalkan kapan saja.
                </p>
              </div>

              {/* Dark-surface Progress Widget */}
              <div className="rounded-md border border-body bg-ink-strong p-md space-y-sm">
                <div className="flex items-center justify-between text-caption">
                  <span className="text-on-primary font-medium">
                    192 / 250 sertifikat selesai
                  </span>
                  <span className="text-accent-blue font-mono text-[11px]">76%</span>
                </div>
                <div className="h-[8px] w-full rounded-xs bg-primary overflow-hidden">
                  <div className="h-full w-[76%] bg-accent-blue" />
                </div>
                <div className="flex items-center justify-between text-[11px] text-mute-soft">
                  <span>~42 sertifikat/detik</span>
                  <span>Siap Unduh ZIP</span>
                </div>
              </div>
            </article>

            {/* Bento 3 (lg:col-span-5, Subtle #f5f5f5) */}
            <article className="lg:col-span-5 rounded-md border border-hairline bg-surface-subtle p-2xl flex flex-col justify-between gap-xl transition-colors hover:border-ink">
              <div className="space-y-md">
                <div className="flex items-center justify-between gap-sm">
                  <div className="flex items-center gap-sm">
                    <span className="w-8 h-8 rounded-sm border border-hairline bg-canvas flex items-center justify-center text-accent-purple shrink-0">
                      <DownloadIcon className="w-4 h-4" />
                    </span>
                    <span className="font-mono text-caption-mono uppercase text-body-mid">
                      PILIHAN UNDUHAN
                    </span>
                  </div>
                  <span className="text-[11px] px-sm py-[3px] rounded-sm bg-canvas border border-hairline text-ink font-medium whitespace-nowrap">
                    PDF / PNG / ZIP
                  </span>
                </div>

                <h3 className="text-display-sm text-ink">
                  Unduh Satuan, Sebagian, atau Sekaligus
                </h3>
                <p className="text-body-sm text-body">
                  Salah ketik satu nama? Unduh ulang 1 sertifikat saja tanpa mengulang
                  semuanya, atau gabungkan ke satu PDF siap cetak.
                </p>
              </div>

              {/* Mini 3-Row Participant Table Mockup */}
              <div className="rounded-md border border-hairline bg-canvas overflow-hidden">
                {[
                  { name: 'Rina Kusuma', role: 'Peserta', checked: true, active: false },
                  {
                    name: 'Bagus Prasetyo',
                    role: 'Panitia',
                    checked: true,
                    active: true,
                  },
                  {
                    name: 'Dewi Anggraini',
                    role: 'Moderator',
                    checked: false,
                    active: false,
                  },
                ].map((row) => (
                  <div
                    key={row.name}
                    className={`flex items-center justify-between gap-sm px-md py-sm border-b last:border-b-0 border-hairline text-caption ${
                      row.active
                        ? 'border-l-[3px] border-l-accent-purple bg-surface-subtle pl-[9px]'
                        : ''
                    }`}
                  >
                    <div className="flex items-center gap-sm min-w-0">
                      <span
                        className={`w-4 h-4 rounded-xs border flex items-center justify-center shrink-0 ${
                          row.checked
                            ? 'bg-primary border-primary text-on-primary'
                            : 'bg-canvas border-hairline'
                        }`}
                      >
                        {row.checked && <CheckIcon className="w-3 h-3" />}
                      </span>
                      <span className="font-medium text-ink truncate">{row.name}</span>
                    </div>

                    <div className="flex items-center gap-xs shrink-0">
                      <span className="rounded-xs border border-hairline bg-surface-subtle px-xs py-[1px] text-[10px] text-body-mid">
                        {row.role}
                      </span>
                      <span
                        className={`inline-flex items-center gap-[3px] rounded-xs px-xs py-[2px] font-mono text-[10px] ${
                          row.active
                            ? 'bg-accent-blue-info text-on-primary'
                            : 'border border-hairline bg-canvas text-body-mid'
                        }`}
                      >
                        <DownloadIcon className="w-2.5 h-2.5" />
                        <span>.pdf</span>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </article>

            {/* Bento 4 (lg:col-span-7, White/Hairline with clean 4-column verification flow) */}
            <article className="lg:col-span-7 rounded-md border border-hairline bg-canvas p-2xl flex flex-col justify-between gap-xl transition-colors hover:border-ink">
              <div className="space-y-md">
                <div className="flex flex-wrap items-center justify-between gap-sm">
                  <div className="flex items-center gap-sm">
                    <span className="w-8 h-8 rounded-sm border border-hairline bg-surface-subtle flex items-center justify-center text-accent-green-text shrink-0">
                      <QrIcon className="w-4 h-4" />
                    </span>
                    <span className="font-mono text-caption-mono uppercase text-body-mid whitespace-nowrap">
                      KEAMANAN &amp; PRIVASI
                    </span>
                  </div>
                  <span className="text-[11px] px-sm py-[3px] rounded-sm bg-surface-subtle border border-hairline text-ink font-medium whitespace-nowrap">
                    Bisa Revisi &amp; Cabut
                  </span>
                </div>

                <h3 className="text-display-sm text-ink">
                  Cek Keaslian Sertifikat Lewat QR Tanpa Bocorkan Data
                </h3>
                <p className="text-body-sm text-body">
                  Setiap sertifikat dibekali kode QR unik. Penerima atau instansi cukup
                  memindai QR untuk memastikan keaslian, sementara daftar nama peserta
                  tetap aman dan tidak disimpan di server mana pun.
                </p>
              </div>

              {/* Crisp 4-Step Horizontal Flow (Zero Wrapping / Zero Hanging Arrows) */}
              <div className="rounded-md border border-hairline bg-surface-subtle p-sm grid grid-cols-2 sm:grid-cols-4 gap-sm">
                <div className="rounded-sm border border-hairline bg-canvas p-sm space-y-xxs">
                  <span className="font-mono text-[10px] text-body-mid">01</span>
                  <div className="text-caption font-semibold text-ink whitespace-nowrap">
                    Data Peserta
                  </div>
                </div>

                <div className="rounded-sm border border-hairline bg-canvas p-sm space-y-xxs">
                  <span className="font-mono text-[10px] text-body-mid">02</span>
                  <div className="text-caption font-semibold text-ink whitespace-nowrap">
                    Kode QR Unik
                  </div>
                </div>

                <div className="rounded-sm border border-hairline bg-canvas p-sm space-y-xxs">
                  <span className="font-mono text-[10px] text-body-mid">03</span>
                  <div className="text-caption font-semibold text-ink whitespace-nowrap">
                    Pindai QR
                  </div>
                </div>

                <div className="rounded-sm bg-accent-green p-sm space-y-xxs text-primary">
                  <span className="font-mono text-[10px] font-semibold">04</span>
                  <div className="flex items-center gap-xxs text-caption font-semibold whitespace-nowrap">
                    <ShieldCheckIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>Asli &amp; Valid</span>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </section>

        {/* 3. Dark Editorial "Cara Kerja" Band */}
        <section className="w-full bg-primary text-on-primary py-[64px]">
          <div className="max-w-[1200px] mx-auto px-lg sm:px-3xl space-y-3xl">
            <div className="max-w-[680px] space-y-sm">
              <p className="text-eyebrow-uppercase-sm uppercase text-mute-soft">
                CARA KERJA
              </p>
              <h2 className="text-display-md sm:text-display-lg">
                Tiga Langkah Mudah Membuat Sertifikat Acara
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 border-y border-[rgba(255,255,255,0.12)] divide-y md:divide-y-0 md:divide-x divide-[rgba(255,255,255,0.12)]">
              <div className="py-2xl md:pr-2xl space-y-md">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-caption-mono text-accent-blue">
                    01 / UNGGAH
                  </span>
                  <span className="w-8 h-8 rounded-sm border border-[rgba(255,255,255,0.14)] bg-ink-strong flex items-center justify-center text-on-primary">
                    <UploadIcon className="w-4 h-4" />
                  </span>
                </div>
                <h3 className="text-display-xs">Desain &amp; Daftar Peserta</h3>
                <p className="text-body-sm text-mute-soft">
                  Masukkan desain sertifikat (PDF atau gambar) dan daftar nama peserta
                  dari file Excel/CSV Anda.
                </p>
              </div>

              <div className="py-2xl md:px-2xl space-y-md">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-caption-mono text-accent-orange">
                    02 / ATUR POSISI
                  </span>
                  <span className="w-8 h-8 rounded-sm border border-[rgba(255,255,255,0.14)] bg-ink-strong flex items-center justify-center text-on-primary">
                    <LayersIcon className="w-4 h-4" />
                  </span>
                </div>
                <h3 className="text-display-xs">Tata Letak &amp; Cek Nama Panjang</h3>
                <p className="text-body-sm text-mute-soft">
                  Geser posisi nama, tanda tangan, dan QR di layar. Uji nama panjang
                  secara otomatis agar tidak keluar garis sebelum diunduh.
                </p>
              </div>

              <div className="py-2xl md:pl-2xl space-y-md">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-caption-mono text-accent-green">
                    03 / UNDUH &amp; BAGIKAN
                  </span>
                  <span className="w-8 h-8 rounded-sm border border-[rgba(255,255,255,0.14)] bg-ink-strong flex items-center justify-center text-on-primary">
                    <ShieldCheckIcon className="w-4 h-4" />
                  </span>
                </div>
                <h3 className="text-display-xs">Bagikan &amp; Verifikasi QR</h3>
                <p className="text-body-sm text-mute-soft">
                  Unduh seluruh sertifikat dalam sekali klik, siap dibagikan ke peserta
                  dan langsung bisa dicek keasliannya lewat kode QR.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Closing CTA Banner */}
        <section className="max-w-[1200px] mx-auto px-lg sm:px-3xl py-[64px]">
          <div className="rounded-md border border-hairline bg-surface-subtle p-2xl sm:p-3xl flex flex-col md:flex-row md:items-center justify-between gap-xl">
            <div className="max-w-[600px] space-y-sm">
              <p className="font-mono text-caption-mono uppercase text-body-mid">
                SIAP DIGUNAKAN
              </p>
              <h2 className="text-display-sm sm:text-display-md text-ink">
                Mulai Buat Sertifikat Acara Anda Tanpa Akun atau Biaya Server
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-sm shrink-0">
              <Link
                to="/demo"
                className="h-[44px] inline-flex items-center justify-center gap-xs whitespace-nowrap rounded-sm border border-hairline bg-canvas text-ink hover:border-ink hover:bg-surface-subtle transition-colors text-button-md px-xl"
              >
                <PlayIcon className="w-4 h-4" />
                <span>Coba Demo (20 Peserta)</span>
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
    </div>
  );
}
