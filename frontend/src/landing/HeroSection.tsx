import { useRef } from 'react';
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion';
import { ArrowRight, PlayCircle } from 'lucide-react';
import type { LandingCopy } from './landingTranslations';

interface HeroSectionProps {
  copy: LandingCopy['hero'];
  onReportClick: () => void;
  onHowItWorksClick: () => void;
}

export function HeroSection({ copy, onReportClick, onHowItWorksClick }: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });

  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '14%']);
  const mapY = useTransform(scrollYProgress, [0, 1], ['0%', '-8%']);

  return (
    <section
      id="home"
      ref={sectionRef}
      className="relative flex min-h-[calc(100vh-4rem)] w-full items-center overflow-hidden bg-white pt-16"
    >
      {/* Realistic Andhra Pradesh village & family background fading smoothly into white before the 3D AP map */}
      <motion.div
        aria-hidden="true"
        style={{
          ...(prefersReduced ? {} : { y: bgY }),
          WebkitMaskImage: 'linear-gradient(to right, rgba(0,0,0,1) 50%, rgba(0,0,0,0) 82%)',
          maskImage: 'linear-gradient(to right, rgba(0,0,0,1) 50%, rgba(0,0,0,0) 82%)',
        }}
        className="pointer-events-none absolute inset-0 z-0 select-none overflow-hidden"
      >
        <img
          src="/images/branding/home-family-bg.jpg"
          alt=""
          className="h-full w-full object-cover object-[left_bottom] opacity-35"
        />
      </motion.div>

      <div className="relative z-10 mx-auto grid min-h-[calc(100vh-4rem)] w-full max-w-[1440px] grid-cols-1 items-stretch gap-10 px-4 pb-10 pt-8 sm:px-6 md:pt-12 lg:grid-cols-12 lg:gap-12 lg:px-10">
        {/* Left: Headline at top, supporting text + buttons at bottom */}
        <div className="order-2 flex flex-col justify-between gap-8 lg:order-1 lg:col-span-6 lg:py-4">
          <motion.h1
            initial={prefersReduced ? false : { opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="text-4xl font-extrabold leading-[1.12] tracking-tight text-[#111827] sm:text-5xl lg:text-[3.5rem]"
          >
            {copy.heading}
          </motion.h1>

          <div className="space-y-5">
            <motion.p
              initial={prefersReduced ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-xl text-base leading-relaxed text-[#475569] sm:text-lg"
            >
              {copy.subtext}
            </motion.p>

            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col gap-3 sm:flex-row sm:items-center"
            >
              <button
                type="button"
                onClick={onReportClick}
                className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-xl bg-[#234D36] px-7 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-[#326748]"
              >
                <span>{copy.primaryCta}</span>
                <ArrowRight className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={onHowItWorksClick}
                className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-xl border border-[#234D36]/30 bg-white px-7 py-3.5 text-base font-bold text-[#234D36] transition hover:border-[#234D36] hover:bg-[#EAF3EC]"
              >
                <PlayCircle className="h-5 w-5" />
                <span>{copy.secondaryCta}</span>
              </button>
            </motion.div>
          </div>
        </div>

        {/* Right: Existing pastel 3D Andhra Pradesh map with gentle floating motion */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, x: 36 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          style={prefersReduced ? undefined : { y: mapY }}
          className="order-1 flex items-center justify-center lg:order-2 lg:col-span-6 lg:self-center"
        >
          <motion.div
            animate={prefersReduced ? undefined : { y: [0, -8, 0] }}
            transition={
              prefersReduced
                ? undefined
                : { duration: 6, repeat: Infinity, ease: 'easeInOut' }
            }
            className="relative flex w-full max-w-[540px] items-center justify-center"
          >
            <img
              src="/images/branding/ap-map.png"
              alt="Andhra Pradesh district map illustration"
              className="h-auto w-full max-h-[460px] object-contain drop-shadow-[0_18px_28px_rgba(35,77,54,0.14)]"
            />
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
