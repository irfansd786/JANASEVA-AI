import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Globe } from 'lucide-react';
import { BrandLogo } from '@/shared/BrandLogo';
import { SUPPORTED_LANGUAGES } from '@/i18n/languages';
import type { SupportedLanguageCode } from '@/types';
import type { LandingCopy } from './landingTranslations';
import { cn } from '@/utils/cn';

export function ImpactSection({ copy }: { copy: LandingCopy['impact'] }) {
  const prefersReduced = useReducedMotion();

  return (
    <section className="w-full bg-[#EAF3EC]/60 py-20 lg:py-24">
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.55 }}
          className="mb-12 max-w-2xl"
        >
          <h2 className="text-3xl font-extrabold tracking-tight text-[#111827] sm:text-4xl">
            {copy.heading}
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {copy.items.map((item, idx) => (
            <motion.article
              key={item.title}
              initial={prefersReduced ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: idx * 0.07 }}
              className="overflow-hidden rounded-2xl border border-[#CBE0D2] bg-white"
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#EAF3EC]">
                <img
                  src={item.image}
                  alt={item.title}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-5">
                <h3 className="text-base font-bold leading-snug text-[#111827]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                  {item.desc}
                </p>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}

interface FinalCtaSectionProps {
  copy: LandingCopy['cta'];
  onReportClick: () => void;
  onExploreClick: () => void;
}

export function FinalCtaSection({ copy, onReportClick, onExploreClick }: FinalCtaSectionProps) {
  return (
    <section className="relative w-full overflow-hidden bg-[#234D36] py-20 text-white lg:py-24">
      <img
        src="/images/branding/home-family-bg.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-15"
      />
      <div className="relative z-10 mx-auto max-w-3xl px-4 text-center sm:px-6">
        <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
          {copy.heading}
        </h2>
        <p className="mt-4 text-base text-[#EAF3EC] sm:text-lg">
          {copy.subtext}
        </p>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onReportClick}
            className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-white px-7 py-3 text-base font-bold text-[#234D36] transition hover:bg-[#EAF3EC]"
          >
            <span>{copy.primary}</span>
            <ArrowRight className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={onExploreClick}
            className="inline-flex min-h-[52px] items-center justify-center rounded-xl border border-white/50 bg-transparent px-7 py-3 text-base font-bold text-white transition hover:bg-white/10"
          >
            {copy.secondary}
          </button>
        </div>
      </div>
    </section>
  );
}

interface LandingFooterProps {
  copy: LandingCopy['footer'];
  language: SupportedLanguageCode;
  onSelectLanguage: (code: SupportedLanguageCode) => void;
  onNavigateSection: (id: string) => void;
}

export function LandingFooter({
  copy,
  language,
  onSelectLanguage,
  onNavigateSection,
}: LandingFooterProps) {
  return (
    <footer className="w-full border-t border-[#E2E8F0] bg-white">
      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-10 px-4 py-12 sm:px-6 md:grid-cols-12 lg:px-10">
        <div className="space-y-3 md:col-span-5">
          <BrandLogo compact />
          <p className="max-w-sm text-sm leading-relaxed text-[#64748B]">
            {copy.description}
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <Globe className="h-4 w-4 text-[#234D36]" />
            {SUPPORTED_LANGUAGES.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => onSelectLanguage(l.code)}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-xs font-semibold transition',
                  l.code === language
                    ? 'bg-[#234D36] text-white'
                    : 'bg-[#EAF3EC] text-[#234D36] hover:bg-[#d7e8dc]',
                )}
              >
                {l.nativeName}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5 md:col-span-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#111827]">
            {copy.navTitle}
          </h3>
          <nav aria-label="Footer explore links" className="flex flex-col gap-2 text-sm text-[#475569]">
            <button type="button" onClick={() => onNavigateSection('home')} className="text-left hover:text-[#234D36]">
              {copy.home}
            </button>
            <button type="button" onClick={() => onNavigateSection('about')} className="text-left hover:text-[#234D36]">
              {copy.about}
            </button>
            <button type="button" onClick={() => onNavigateSection('features')} className="text-left hover:text-[#234D36]">
              {copy.features}
            </button>
            <Link to="/privacy" className="hover:text-[#234D36]">
              {copy.privacy}
            </Link>
            <Link to="/login" className="hover:text-[#234D36]">
              {copy.contact}
            </Link>
          </nav>
        </div>

        <div className="space-y-2.5 md:col-span-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#111827]">
            {copy.portalsTitle}
          </h3>
          <nav aria-label="Footer portal links" className="flex flex-col gap-2 text-sm text-[#475569]">
            <Link to="/login" className="hover:text-[#234D36]">
              {copy.citizenPortal}
            </Link>
            <Link to="/officer/login" className="hover:text-[#234D36]">
              {copy.officerPortal}
            </Link>
            <Link to="/admin/login" className="hover:text-[#234D36]">
              {copy.adminPortal}
            </Link>
          </nav>
        </div>
      </div>

      <div className="border-t border-[#E2E8F0] bg-[#EAF3EC]/45 px-4 py-4 text-center text-xs text-[#64748B]">
        <p>{copy.copyright} · {copy.disclaimer}</p>
      </div>
    </footer>
  );
}
