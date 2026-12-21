import { useRef } from 'react';
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion';
import {
  Building2,
  Camera,
  CheckCircle2,
  Globe,
  Layers,
  MapPin,
  Mic,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import type { LandingCopy } from './landingTranslations';

const FEATURE_ICONS = [Mic, Globe, MapPin, Sparkles, Layers, ShieldCheck];
const FEATURE_STYLES = [
  'bg-emerald-600 text-white shadow-emerald-600/25',
  'bg-blue-600 text-white shadow-blue-600/25',
  'bg-rose-600 text-white shadow-rose-600/25',
  'bg-violet-600 text-white shadow-violet-600/25',
  'bg-amber-500 text-white shadow-amber-500/25',
  'bg-teal-600 text-white shadow-teal-600/25',
];

const STEP_ICONS = [Mic, Sparkles, Building2, Wrench, Camera, CheckCircle2];
const STEP_STYLES = [
  'bg-emerald-600 border-emerald-600 text-white shadow-emerald-600/25',
  'bg-violet-600 border-violet-600 text-white shadow-violet-600/25',
  'bg-blue-600 border-blue-600 text-white shadow-blue-600/25',
  'bg-amber-500 border-amber-500 text-white shadow-amber-500/25',
  'bg-cyan-600 border-cyan-600 text-white shadow-cyan-600/25',
  'bg-green-600 border-green-600 text-white shadow-green-600/25',
];

export function FeaturesSection({ copy }: { copy: LandingCopy['features'] }) {
  const prefersReduced = useReducedMotion();

  return (
    <section id="features" className="w-full bg-white py-20 lg:py-24">
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.55 }}
          className="mx-auto mb-12 max-w-2xl text-center"
        >
          <h2 className="text-3xl font-extrabold tracking-tight text-[#111827] sm:text-4xl">
            {copy.heading}
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {copy.items.map((item, idx) => {
            const Icon = FEATURE_ICONS[idx] ?? Sparkles;
            return (
              <motion.div
                key={item.title}
                initial={prefersReduced ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.06 }}
                className="group rounded-2xl border border-[#E2E8F0] bg-white p-6 transition hover:-translate-y-1 hover:border-[#234D36]"
              >
                <span
                  className={`mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl shadow-md transition group-hover:scale-105 ${FEATURE_STYLES[idx] ?? FEATURE_STYLES[0]}`}
                >
                  <Icon className="h-6 w-6" />
                </span>
                <h3 className="text-lg font-bold text-[#111827]">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#64748B]">{item.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function LifecycleSection({ copy }: { copy: LandingCopy['lifecycle'] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 75%', 'end 55%'],
  });

  const lineScaleX = useTransform(scrollYProgress, [0, 1], [0, 1]);
  const lineScaleY = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      className="w-full bg-[#EAF3EC]/55 py-20 lg:py-24"
    >
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.55 }}
          className="mx-auto mb-14 max-w-2xl text-center"
        >
          <h2 className="text-3xl font-extrabold tracking-tight text-[#111827] sm:text-4xl">
            {copy.heading}
          </h2>
        </motion.div>

        {/* Desktop horizontal animated timeline */}
        <div className="relative hidden lg:block">
          <div className="absolute left-8 right-8 top-7 h-1 rounded-full bg-[#CBE0D2]" aria-hidden="true" />
          <motion.div
            aria-hidden="true"
            style={
              prefersReduced
                ? { scaleX: 1, transformOrigin: 'left center' }
                : { scaleX: lineScaleX, transformOrigin: 'left center' }
            }
            className="absolute left-8 right-8 top-7 h-1 rounded-full bg-[#234D36]"
          />

          <ol className="relative grid grid-cols-6 gap-5">
            {copy.steps.map((step, idx) => {
              const Icon = STEP_ICONS[idx] ?? CheckCircle2;
              return (
                <motion.li
                  key={step.title}
                  initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.45, delay: idx * 0.07 }}
                  className="flex flex-col items-start"
                >
                  <div
                    className={`relative z-10 mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border-2 shadow-md ${STEP_STYLES[idx] ?? STEP_STYLES[0]}`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <span className="text-xs font-bold text-[#326748]">0{idx + 1}</span>
                  <h3 className="mt-1 text-sm font-bold leading-snug text-[#111827]">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
                    {step.desc}
                  </p>
                </motion.li>
              );
            })}
          </ol>
        </div>

        {/* Mobile / Tablet vertical animated timeline */}
        <div className="relative lg:hidden">
          <div className="absolute bottom-4 left-6 top-4 w-1 rounded-full bg-[#CBE0D2]" aria-hidden="true" />
          <motion.div
            aria-hidden="true"
            style={
              prefersReduced
                ? { scaleY: 1, transformOrigin: 'top center' }
                : { scaleY: lineScaleY, transformOrigin: 'top center' }
            }
            className="absolute bottom-4 left-6 top-4 w-1 rounded-full bg-[#234D36]"
          />

          <ol className="relative space-y-7">
            {copy.steps.map((step, idx) => {
              const Icon = STEP_ICONS[idx] ?? CheckCircle2;
              return (
                <motion.li
                  key={step.title}
                  initial={prefersReduced ? false : { opacity: 0, x: -16 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.45, delay: idx * 0.05 }}
                  className="flex items-start gap-5"
                >
                  <div
                    className={`relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 shadow-md ${STEP_STYLES[idx] ?? STEP_STYLES[0]}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="pt-0.5">
                    <span className="text-xs font-bold text-[#326748]">0{idx + 1}</span>
                    <h3 className="text-base font-bold text-[#111827]">{step.title}</h3>
                    <p className="mt-1 text-sm text-[#64748B]">{step.desc}</p>
                  </div>
                </motion.li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
