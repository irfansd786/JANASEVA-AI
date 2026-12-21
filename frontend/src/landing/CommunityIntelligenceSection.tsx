import { useRef } from 'react';
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion';
import { ArrowDown, Building2, CheckCircle2, Layers, MapPin } from 'lucide-react';
import type { LandingCopy } from './landingTranslations';

export function CommunityIntelligenceSection({ copy }: { copy: LandingCopy['community'] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 80%', 'center 45%'],
  });

  const leftCardX = useTransform(scrollYProgress, [0, 1], [-18, 0]);
  const rightCardX = useTransform(scrollYProgress, [0, 1], [18, 0]);
  const mergedScale = useTransform(scrollYProgress, [0.35, 1], [0.94, 1]);
  const mergedOpacity = useTransform(scrollYProgress, [0.25, 0.85], [0.35, 1]);

  return (
    <section ref={sectionRef} className="w-full bg-white py-20 lg:py-24">
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#326748]">
            {copy.note}
          </p>
          <h2 className="text-3xl font-extrabold tracking-tight text-[#111827] sm:text-4xl">
            {copy.heading}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#64748B]">
            {copy.explanation}
          </p>
        </div>

        {/* Three individual complaints converging */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
          {copy.cards.map((card, idx) => {
            const xStyle =
              prefersReduced
                ? undefined
                : idx === 0
                  ? { x: leftCardX }
                  : idx === 2
                    ? { x: rightCardX }
                    : undefined;

            return (
              <motion.div
                key={card.label}
                style={xStyle}
                initial={prefersReduced ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.5, delay: idx * 0.08 }}
                className="rounded-2xl border border-[#CBE0D2] bg-[#EAF3EC]/50 p-5"
              >
                <span className="inline-block text-xs font-bold text-[#234D36]">
                  {card.label}
                </span>
                <p className="mt-1.5 text-sm font-semibold leading-snug text-[#111827]">
                  {card.text}
                </p>
                <p className="mt-3 flex items-center gap-1.5 text-xs text-[#64748B]">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#326748]" />
                  <span>{card.area}</span>
                </p>
              </motion.div>
            );
          })}
        </div>

        {/* Converging connector arrow */}
        <div className="my-6 flex items-center justify-center" aria-hidden="true">
          <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#CBE0D2] bg-[#EAF3EC] text-[#234D36]">
            <ArrowDown className="h-5 w-5" />
          </span>
        </div>

        {/* Single Coordinated Community Incident */}
        <motion.div
          style={
            prefersReduced
              ? undefined
              : { scale: mergedScale, opacity: mergedOpacity }
          }
          className="mx-auto max-w-3xl rounded-2xl border-2 border-[#234D36] bg-white p-6 shadow-sm sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] pb-5">
            <div className="flex items-center gap-3.5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#234D36] text-white">
                <Layers className="h-6 w-6" />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#326748]">
                  {copy.mergedTitle}
                </p>
                <h3 className="text-xl font-extrabold text-[#111827]">
                  {copy.mergedIncident}
                </h3>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF3EC] px-3.5 py-1.5 text-xs font-bold text-[#234D36]">
              <CheckCircle2 className="h-4 w-4" />
              {copy.mergedStatusValue}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-[#EAF3EC]/60 p-4">
              <p className="text-xs font-semibold text-[#64748B]">{copy.mergedCountLabel}</p>
              <p className="mt-1 text-2xl font-extrabold text-[#234D36]">{copy.mergedCountValue}</p>
            </div>
            <div className="rounded-xl bg-[#EAF3EC]/60 p-4">
              <p className="text-xs font-semibold text-[#64748B]">{copy.mergedDeptLabel}</p>
              <p className="mt-1 flex items-center gap-1.5 text-lg font-extrabold text-[#111827]">
                <Building2 className="h-4 w-4 text-[#234D36]" />
                {copy.mergedDeptValue}
              </p>
            </div>
            <div className="rounded-xl bg-[#EAF3EC]/60 p-4">
              <p className="text-xs font-semibold text-[#64748B]">{copy.mergedStatusLabel}</p>
              <p className="mt-1 text-lg font-extrabold text-[#234D36]">{copy.mergedStatusValue}</p>
            </div>
          </div>

          <p className="mt-5 text-center text-xs text-[#64748B]">
            {copy.disclaimer}
          </p>
        </motion.div>
      </div>
    </section>
  );
}
