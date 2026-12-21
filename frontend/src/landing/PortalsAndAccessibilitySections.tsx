import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Globe,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Volume2,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '@/i18n/languages';
import type { SupportedLanguageCode } from '@/types';
import type { LandingCopy } from './landingTranslations';
import { cn } from '@/utils/cn';

export function PortalsSection({ copy }: { copy: LandingCopy['portals'] }) {
  const prefersReduced = useReducedMotion();

  const portals = [
    { key: 'citizen', data: copy.citizen, to: '/login', icon: UserCheck },
    { key: 'officer', data: copy.officer, to: '/officer/login', icon: ShieldCheck },
    { key: 'admin', data: copy.admin, to: '/admin/login', icon: ShieldAlert },
  ];

  return (
    <section id="portals" className="w-full bg-[#EAF3EC]/55 py-20 lg:py-24">
      <div className="mx-auto w-full max-w-[1440px] space-y-12 px-4 sm:px-6 lg:px-10">
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.55 }}
          className="mx-auto max-w-2xl text-center"
        >
          <h2 className="text-3xl font-extrabold tracking-tight text-[#111827] sm:text-4xl">
            {copy.heading}
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {portals.map((portal, idx) => {
            const Icon = portal.icon;
            return (
              <motion.div
                key={portal.key}
                initial={prefersReduced ? false : { opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: idx * 0.08 }}
                className="flex h-full flex-col justify-between gap-6 rounded-2xl border border-[#CBE0D2] bg-white p-7 shadow-sm transition hover:border-[#234D36]"
              >
                <div className="space-y-5">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#EAF3EC] text-[#234D36]">
                    <Icon className="h-6 w-6" />
                  </span>

                  <h3 className="text-xl font-extrabold text-[#111827]">
                    {portal.data.title}
                  </h3>

                  <ul className="space-y-2.5">
                    {portal.data.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2.5 text-sm font-medium text-[#334155]">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#234D36]" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to={portal.to}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#234D36] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#326748]"
                >
                  <span>{portal.data.cta}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

interface AccessibilitySectionProps {
  copy: LandingCopy['accessibility'];
  language: SupportedLanguageCode;
  onSelectLanguage: (code: SupportedLanguageCode) => void;
}

export function AccessibilitySection({
  copy,
  language,
  onSelectLanguage,
}: AccessibilitySectionProps) {
  const prefersReduced = useReducedMotion();

  return (
    <section className="w-full bg-white py-20 lg:py-24">
      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-10">
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.55 }}
          className="space-y-6 lg:col-span-6"
        >
          <h2 className="text-3xl font-extrabold tracking-tight text-[#111827] sm:text-4xl">
            {copy.heading}
          </h2>

          <div className="flex flex-wrap gap-2.5" role="group" aria-label={copy.previewLabel}>
            {SUPPORTED_LANGUAGES.map((l) => {
              const active = l.code === language;
              return (
                <button
                  key={l.code}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectLanguage(l.code)}
                  className={cn(
                    'inline-flex min-h-[48px] items-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-bold transition',
                    active
                      ? 'border-[#234D36] bg-[#234D36] text-white'
                      : 'border-[#CBD5E1] bg-white text-[#111827] hover:border-[#234D36] hover:bg-[#EAF3EC]',
                  )}
                >
                  <Globe className="h-4 w-4" />
                  <span>{l.nativeName}</span>
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl border border-[#CBE0D2] bg-[#EAF3EC]/60 p-6">
            <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#234D36]">
              <Volume2 className="h-4 w-4" />
              <span>{copy.previewLabel}</span>
            </div>
            <p className="text-base font-medium leading-relaxed text-[#111827] sm:text-lg">
              {copy.previewMessage}
            </p>
            <p className="mt-3 text-xs text-[#64748B]">{copy.previewHint}</p>
          </div>
        </motion.div>

        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.55, delay: 0.1 }}
          className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:col-span-6"
        >
          {copy.highlights.map((item) => (
            <div
              key={item}
              className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4"
            >
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#234D36]" />
              <span className="text-sm font-semibold text-[#111827]">{item}</span>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
