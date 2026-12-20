import { Link, NavLink } from 'react-router-dom';
import {
  ArrowRightIcon,
  BookOpenIcon,
  LayersIcon,
  PlayIcon,
  ShieldCheckIcon,
} from '../ui/Icons';
import { SertaLogo } from '../ui/SertaLogo';

interface NavBarProps {
  compact?: boolean;
}

const NAV_ITEMS = [
  { to: '/studio', label: 'Studio', icon: LayersIcon },
  { to: '/demo', label: 'Demo Instan', icon: PlayIcon },
  { to: '/verify', label: 'Verifikasi', icon: ShieldCheckIcon },
  { to: '/panduan', label: 'Panduan', icon: BookOpenIcon },
];

export function NavBar({ compact = false }: NavBarProps) {
  return (
    <header
      className={`w-full bg-canvas border-b border-hairline shrink-0 ${
        compact ? 'px-lg sm:px-xl' : 'px-lg sm:px-3xl'
      }`}
    >
      <div
        className={`flex items-center justify-between gap-lg ${
          compact ? 'h-[48px]' : 'h-[62px] max-w-[1200px] mx-auto'
        }`}
      >
        {/* Left: Logo */}
        <Link to="/" className="flex items-center gap-sm shrink-0">
          <SertaLogo size={compact ? 24 : 28} />
          <span className="font-primary font-semibold text-display-xs tracking-tight text-ink">
            SERTA
          </span>
        </Link>

        {/* Center: Nav Links with Lucide Icons */}
        <nav
          className="hidden md:flex items-stretch gap-2xl h-full"
          aria-label="Navigasi utama"
        >
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `relative flex items-center gap-xs whitespace-nowrap text-body-sm-strong transition-colors ${
                  isActive ? 'text-ink' : 'text-body-mid hover:text-ink'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`w-[15px] h-[15px] ${
                      isActive ? 'text-ink' : 'text-mute'
                    }`}
                  />
                  <span>{label}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 bottom-0 h-[2px] bg-primary"
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Right: CTA Group */}
        <div className="flex items-center gap-md shrink-0">
          {!compact && (
            <Link
              to="/demo"
              className="hidden sm:inline-flex items-center gap-xs whitespace-nowrap text-body-sm-strong text-body-mid hover:text-ink transition-colors"
            >
              <PlayIcon className="w-3.5 h-3.5" />
              <span>Coba Demo</span>
            </Link>
          )}
          <Link
            to="/studio"
            className={`group inline-flex items-center justify-center gap-xs whitespace-nowrap rounded-sm bg-primary text-on-primary hover:bg-ink-strong transition-colors ${
              compact
                ? 'h-[32px] px-md text-caption font-semibold'
                : 'h-[38px] px-lg text-body-sm-strong'
            }`}
          >
            <span>Buka Studio</span>
            <ArrowRightIcon className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>

      {/* Mobile / Small Tablet Nav */}
      <nav className="flex md:hidden items-center gap-lg py-sm border-t border-hairline overflow-x-auto">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `inline-flex items-center gap-xs whitespace-nowrap text-body-sm-strong pb-xxs ${
                isActive
                  ? 'text-ink border-b-2 border-primary'
                  : 'text-body-mid hover:text-ink'
              }`
            }
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
