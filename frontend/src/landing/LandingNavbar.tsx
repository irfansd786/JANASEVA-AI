import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronDown,
  Globe,
  Menu,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/shared/BrandLogo';
import { LANGUAGE_MAP, SUPPORTED_LANGUAGES } from '@/i18n/languages';
import type { SupportedLanguageCode } from '@/types';
import type { LandingCopy } from './landingTranslations';
import { cn } from '@/utils/cn';

interface LandingNavbarProps {
  copy: LandingCopy['nav'];
  activeSection: string;
  language: SupportedLanguageCode;
  onSelectLanguage: (code: SupportedLanguageCode) => void;
  onNavigateSection: (id: string) => void;
}

const SECTION_LINKS: Array<{ id: string; key: keyof LandingCopy['nav'] }> = [
  { id: 'home', key: 'home' },
  { id: 'about', key: 'about' },
  { id: 'features', key: 'features' },
  { id: 'how-it-works', key: 'howItWorks' },
  { id: 'portals', key: 'portals' },
];

export function LandingNavbar({
  copy,
  activeSection,
  language,
  onSelectLanguage,
  onNavigateSection,
}: LandingNavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<'lang' | 'login' | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const langMeta = LANGUAGE_MAP[language] ?? LANGUAGE_MAP.en;

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 w-full transition-colors duration-200',
        scrolled || mobileOpen
          ? 'border-b border-[#D6E4DB] bg-white shadow-sm'
          : 'bg-white/80 backdrop-blur-md',
      )}
    >
      <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
        {/* Left: Original Logo + Name */}
        <button
          type="button"
          onClick={() => onNavigateSection('home')}
          className="shrink-0 text-left focus:outline-none"
          aria-label="JANASEVA AI Home"
        >
          <BrandLogo compact />
        </button>

        {/* Center: Section Navigation (Desktop) */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
          {SECTION_LINKS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigateSection(item.id)}
                className={cn(
                  'rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors',
                  isActive
                    ? 'bg-[#EAF3EC] text-[#234D36]'
                    : 'text-[#334155] hover:bg-[#EAF3EC]/60 hover:text-[#234D36]',
                )}
              >
                {copy[item.key]}
              </button>
            );
          })}
        </nav>

        {/* Right: Language selector + Login dropdown + Mobile toggle */}
        <div ref={menuRef} className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          {/* Language Dropdown */}
          <div className="relative">
            <button
              type="button"
              aria-expanded={openMenu === 'lang'}
              aria-haspopup="menu"
              onClick={() => setOpenMenu(openMenu === 'lang' ? null : 'lang')}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#111827] transition hover:border-[#234D36]"
            >
              <Globe className="h-4 w-4 text-[#234D36]" />
              <span className="hidden sm:inline">{langMeta.nativeName}</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#64748B]" />
            </button>

            {openMenu === 'lang' && (
              <div
                role="menu"
                className="absolute right-0 top-[calc(100%+8px)] z-50 w-44 overflow-hidden rounded-xl border border-[#CBD5E1] bg-white py-1 shadow-lg"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onSelectLanguage(l.code);
                      setOpenMenu(null);
                    }}
                    className={cn(
                      'flex w-full items-center justify-between px-3.5 py-2 text-left text-xs transition hover:bg-[#EAF3EC]',
                      l.code === language
                        ? 'bg-[#EAF3EC] font-bold text-[#234D36]'
                        : 'font-medium text-[#111827]',
                    )}
                  >
                    <span>{l.nativeName}</span>
                    <span className="text-[11px] text-[#64748B]">{l.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Login Dropdown */}
          <div className="relative">
            <button
              type="button"
              aria-expanded={openMenu === 'login'}
              aria-haspopup="menu"
              onClick={() => setOpenMenu(openMenu === 'login' ? null : 'login')}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#234D36] px-4 text-xs font-bold text-white transition hover:bg-[#326748] sm:text-sm"
            >
              <span>{copy.login}</span>
              <ChevronDown className={cn('h-4 w-4 transition-transform', openMenu === 'login' && 'rotate-180')} />
            </button>

            {openMenu === 'login' && (
              <div
                role="menu"
                className="absolute right-0 top-[calc(100%+8px)] z-50 w-60 overflow-hidden rounded-xl border border-[#CBD5E1] bg-white p-1.5 shadow-lg"
              >
                <Link
                  to="/login"
                  role="menuitem"
                  onClick={() => setOpenMenu(null)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-semibold text-[#111827] transition hover:bg-[#EAF3EC] hover:text-[#234D36]"
                >
                  <UserCheck className="h-4 w-4 shrink-0 text-[#234D36]" />
                  <span>{copy.citizenLogin}</span>
                </Link>
                <Link
                  to="/officer/login"
                  role="menuitem"
                  onClick={() => setOpenMenu(null)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-semibold text-[#111827] transition hover:bg-[#EAF3EC] hover:text-[#234D36]"
                >
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#234D36]" />
                  <span>{copy.officerLogin}</span>
                </Link>
                <Link
                  to="/admin/login"
                  role="menuitem"
                  onClick={() => setOpenMenu(null)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-semibold text-[#111827] transition hover:bg-[#EAF3EC] hover:text-[#234D36]"
                >
                  <ShieldAlert className="h-4 w-4 shrink-0 text-[#234D36]" />
                  <span>{copy.adminLogin}</span>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white text-[#111827] lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[#E2E8F0] bg-white px-4 pb-4 pt-2 lg:hidden"
        >
          <div className="flex flex-col gap-1">
            {SECTION_LINKS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onNavigateSection(item.id);
                  }}
                  className={cn(
                    'flex min-h-[44px] items-center rounded-xl px-3.5 text-left text-sm font-semibold transition',
                    isActive
                      ? 'bg-[#EAF3EC] text-[#234D36]'
                      : 'text-[#334155] hover:bg-[#EAF3EC]/60',
                  )}
                >
                  {copy[item.key]}
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
