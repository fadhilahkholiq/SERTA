import { Link } from 'react-router-dom';
import {
  BookOpenIcon,
  GithubIcon,
  LayersIcon,
  PlayIcon,
  ShieldCheckIcon,
} from '../ui/Icons';
import { SertaLogo } from '../ui/SertaLogo';

export function SiteFooter() {
  return (
    <footer className="bg-canvas border-t border-hairline py-3xl">
      <div className="max-w-[1200px] mx-auto px-lg sm:px-3xl flex flex-col items-center text-center gap-lg">
        <div className="space-y-xs flex flex-col items-center">
          <Link
            to="/"
            className="inline-flex items-center gap-sm font-primary font-semibold text-display-xs tracking-tight text-ink"
          >
            <SertaLogo size={26} />
            <span>SERTA</span>
          </Link>
          <p className="text-body-sm text-body-mid">
            Sertifikat Elektronik Ringkas, Terverifikasi, Aman
          </p>
        </div>

        <nav
          aria-label="Navigasi footer"
          className="flex flex-wrap items-center justify-center gap-xl text-body-sm-strong text-ink"
        >
          <Link
            to="/studio"
            className="inline-flex items-center gap-xs text-body-mid hover:text-ink transition-colors"
          >
            <LayersIcon className="w-3.5 h-3.5" />
            <span>Studio</span>
          </Link>
          <Link
            to="/demo"
            className="inline-flex items-center gap-xs text-body-mid hover:text-ink transition-colors"
          >
            <PlayIcon className="w-3.5 h-3.5" />
            <span>Demo Instan</span>
          </Link>
          <Link
            to="/verify"
            className="inline-flex items-center gap-xs text-body-mid hover:text-ink transition-colors"
          >
            <ShieldCheckIcon className="w-3.5 h-3.5" />
            <span>Verifikasi</span>
          </Link>
          <Link
            to="/panduan"
            className="inline-flex items-center gap-xs text-body-mid hover:text-ink transition-colors"
          >
            <BookOpenIcon className="w-3.5 h-3.5" />
            <span>Panduan</span>
          </Link>
          <a
            href="https://github.com/fadhilahkholiq/SERTA"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-xs text-body-mid hover:text-ink transition-colors"
          >
            <GithubIcon className="w-3.5 h-3.5" />
            <span>GitHub</span>
          </a>
        </nav>

        <div className="w-full max-w-[480px] border-t border-hairline pt-lg text-caption text-mute">
          HAK CIPTA © 2026 SERTA
        </div>
      </div>
    </footer>
  );
}
