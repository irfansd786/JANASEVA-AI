import { useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from 'framer-motion';
import { CheckCircle2, FileText, MapPin } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import type { SupportedLanguageCode } from '@/types';

interface DistrictEntry {
  index: number;
  name: string;
  matchKeys: string[];
  raised: number;
  solved: number;
  /** Exact centroid percentages on ap-map.png (1123×980) */
  xPct: number;
  yPct: number;
  /** Offset direction for the floating callout label */
  labelAlign: 'left' | 'right';
  /** Pixel-aligned 3D pop-up cutout box relative to ap-map.png */
  overlay: {
    src: string;
    leftPct: number;
    topPct: number;
    widthPct: number;
    heightPct: number;
  };
}

const AP_DISTRICTS: DistrictEntry[] = [
  { index: 1, name: 'Srikakulam', matchKeys: ['srikakulam'], raised: 124, solved: 98, xPct: 89.8, yPct: 10.3, labelAlign: 'left', overlay: { src: '/images/districts-map/srikakulam.png', leftPct: 83.62, topPct: 1.63, widthPct: 14.96, heightPct: 17.65 } },
  { index: 2, name: 'Vizianagaram', matchKeys: ['vizianagaram'], raised: 108, solved: 86, xPct: 82.3, yPct: 12.3, labelAlign: 'left', overlay: { src: '/images/districts-map/vizianagaram.png', leftPct: 77.29, topPct: 3.16, widthPct: 10.15, heightPct: 20.92 } },
  { index: 3, name: 'Visakhapatnam', matchKeys: ['visakhapatnam', 'vizag'], raised: 245, solved: 204, xPct: 73.6, yPct: 20.5, labelAlign: 'left', overlay: { src: '/images/districts-map/visakhapatnam.png', leftPct: 64.56, topPct: 12.14, widthPct: 18.61, heightPct: 18.16 } },
  { index: 4, name: 'East Godavari', matchKeys: ['east godavari', 'kakinada', 'rajahmundry'], raised: 176, solved: 145, xPct: 65.8, yPct: 29.9, labelAlign: 'left', overlay: { src: '/images/districts-map/east-godavari.png', leftPct: 59.75, topPct: 18.47, widthPct: 13.45, heightPct: 23.98 } },
  { index: 5, name: 'West Godavari', matchKeys: ['west godavari', 'eluru'], raised: 142, solved: 118, xPct: 59.0, yPct: 34.9, labelAlign: 'left', overlay: { src: '/images/districts-map/west-godavari.png', leftPct: 52.0, topPct: 26.84, widthPct: 13.09, heightPct: 17.04 } },
  { index: 6, name: 'Krishna', matchKeys: ['krishna', 'vijayawada'], raised: 218, solved: 182, xPct: 51.1, yPct: 38.9, labelAlign: 'left', overlay: { src: '/images/districts-map/krishna.png', leftPct: 41.14, topPct: 31.33, widthPct: 18.17, heightPct: 20.41 } },
  { index: 7, name: 'Guntur', matchKeys: ['guntur', 'tenali', 'mangalagiri'], raised: 206, solved: 171, xPct: 42.7, yPct: 43.1, labelAlign: 'left', overlay: { src: '/images/districts-map/guntur.png', leftPct: 31.88, topPct: 35.82, widthPct: 21.46, heightPct: 16.22 } },
  { index: 8, name: 'Prakasam', matchKeys: ['prakasam', 'ongole'], raised: 134, solved: 109, xPct: 35.8, yPct: 52.7, labelAlign: 'right', overlay: { src: '/images/districts-map/prakasam.png', leftPct: 26.36, topPct: 43.27, widthPct: 21.28, heightPct: 20.2 } },
  { index: 9, name: 'Kurnool', matchKeys: ['kurnool'], raised: 158, solved: 126, xPct: 17.2, yPct: 53.9, labelAlign: 'right', overlay: { src: '/images/districts-map/kurnool.png', leftPct: 4.19, topPct: 44.59, widthPct: 25.2, heightPct: 19.8 } },
  { index: 10, name: 'Anantapur', matchKeys: ['anantapur'], raised: 149, solved: 119, xPct: 12.3, yPct: 67.4, labelAlign: 'right', overlay: { src: '/images/districts-map/anantapur.png', leftPct: 1.6, topPct: 57.96, widthPct: 22.08, heightPct: 22.04 } },
  { index: 11, name: 'YSR Kadapa', matchKeys: ['kadapa', 'ysr kadapa'], raised: 132, solved: 105, xPct: 27.2, yPct: 68.3, labelAlign: 'right', overlay: { src: '/images/districts-map/kadapa.png', leftPct: 16.92, topPct: 57.76, widthPct: 18.97, heightPct: 22.04 } },
  { index: 12, name: 'Sri Potti Sriramulu Nellore', matchKeys: ['nellore', 'sri potti sriramulu nellore'], raised: 164, solved: 135, xPct: 38.7, yPct: 68.2, labelAlign: 'right', overlay: { src: '/images/districts-map/nellore.png', leftPct: 30.54, topPct: 59.08, widthPct: 15.32, heightPct: 22.86 } },
  { index: 13, name: 'Chittoor', matchKeys: ['chittoor', 'tirupati'], raised: 172, solved: 143, xPct: 30.1, yPct: 81.0, labelAlign: 'right', overlay: { src: '/images/districts-map/chittoor.png', leftPct: 18.88, topPct: 74.59, widthPct: 24.04, heightPct: 18.98 } },
];

const COPY: Record<
  SupportedLanguageCode,
  {
    eyebrow: string;
    raisedLabel: string;
    solvedLabel: string;
    scrollHint: string;
  }
> = {
  en: {
    eyebrow: 'Andhra Pradesh Districts',
    raisedLabel: 'Complaints Raised',
    solvedLabel: 'Problems Solved',
    scrollHint: 'Scroll down or up — or click any district pin on the map',
  },
  te: {
    eyebrow: 'ఆంధ్రప్రదేశ్ జిల్లాలు',
    raisedLabel: 'నమోదైన ఫిర్యాదులు',
    solvedLabel: 'పరిష్కరించిన సమస్యలు',
    scrollHint: 'క్రిందికి/పైకి స్క్రోల్ చేయండి లేదా మ్యాప్‌లోని పిన్‌ను క్లిక్ చేయండి',
  },
  hi: {
    eyebrow: 'आंध्र प्रदेश के जिले',
    raisedLabel: 'दर्ज शिकायतें',
    solvedLabel: 'हल की गई समस्याएँ',
    scrollHint: 'नीचे/ऊपर स्क्रॉल करें या मैप पर किसी भी जिले के पिन पर क्लिक करें',
  },
};

export function DistrictShowcaseSection({ language }: { language: SupportedLanguageCode }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const complaints = useAppStore((s) => s.complaints);
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const prevIndexRef = useRef(0);

  const labels = COPY[language] ?? COPY.en;

  const districts = useMemo(() => {
    return AP_DISTRICTS.map((d) => {
      const matching = complaints.filter((c) => {
        const dist = (c.location.district || '').toLowerCase();
        return d.matchKeys.some((k) => dist.includes(k));
      });
      const totalRaised = d.raised + matching.length;
      const totalSolved = d.solved + matching.filter((c) => c.status === 'RESOLVED').length;
      const rate = totalRaised > 0 ? Math.min(100, Math.round((totalSolved / totalRaised) * 100)) : 0;
      return { ...d, totalRaised, totalSolved, rate };
    });
  }, [complaints]);

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ['start start', 'end end'],
  });

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    const idx = Math.min(
      districts.length - 1,
      Math.max(0, Math.floor(latest * districts.length)),
    );
    if (idx !== prevIndexRef.current) {
      setDirection(idx > prevIndexRef.current ? 1 : -1);
      prevIndexRef.current = idx;
      setActiveIndex(idx);
    }
  });

  const active = districts[activeIndex] ?? districts[0];

  const jumpToDistrict = (idx: number) => {
    setDirection(idx >= prevIndexRef.current ? 1 : -1);
    prevIndexRef.current = idx;
    setActiveIndex(idx);
    if (!trackRef.current || prefersReduced) return;
    const rect = trackRef.current.getBoundingClientRect();
    const trackTop = rect.top + window.scrollY;
    const scrollable = trackRef.current.offsetHeight - window.innerHeight;
    const targetY = trackTop + (scrollable * (idx + 0.15)) / districts.length;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  };

  return (
    <section
      id="districts"
      ref={trackRef}
      style={prefersReduced ? undefined : { height: `${districts.length * 46}vh` }}
      className="relative w-full bg-[#F4F9F5]"
    >
      <div
        className={
          prefersReduced
            ? 'flex min-h-[85vh] w-full items-center py-16'
            : 'sticky top-0 flex h-screen w-full items-center overflow-hidden pt-16'
        }
      >
        <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-center gap-8 px-4 py-6 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-10">
          {/* Left: Full 3D Andhra Pradesh map with animated glowing pointer pin */}
          <div className="space-y-4 lg:col-span-7">
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#326748]">
              <MapPin className="h-4 w-4" />
              <span>{labels.eyebrow}</span>
            </p>

            <div className="relative mx-auto w-full max-w-[660px] select-none">
              <img
                src="/images/branding/ap-map.png"
                alt="Andhra Pradesh district map"
                className="block h-auto w-full object-contain drop-shadow-[0_18px_28px_rgba(35,77,54,0.16)]"
              />

              {/* Active district lifts UP off the 3D map with a floating shadow */}
              <AnimatePresence>
                <motion.img
                  key={`pop-${active.name}`}
                  src={active.overlay.src}
                  alt=""
                  aria-hidden="true"
                  style={{
                    left: `${active.overlay.leftPct}%`,
                    top: `${active.overlay.topPct}%`,
                    width: `${active.overlay.widthPct}%`,
                    height: `${active.overlay.heightPct}%`,
                  }}
                  initial={prefersReduced ? false : { opacity: 0, y: 0, scale: 1 }}
                  animate={
                    prefersReduced
                      ? { opacity: 1, y: -12, scale: 1.03 }
                      : { opacity: 1, y: -22, scale: 1.045 }
                  }
                  exit={prefersReduced ? undefined : { opacity: 0, y: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                  className="pointer-events-none absolute z-[15] object-contain drop-shadow-[0_24px_20px_rgba(17,24,39,0.38)]"
                />
              </AnimatePresence>

              {/* Subtle clickable pins for all 13 districts */}
              {districts.map((d, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={d.name}
                    type="button"
                    aria-label={`${d.index}. ${d.name}`}
                    title={d.name}
                    onClick={() => jumpToDistrict(idx)}
                    style={{ left: `${d.xPct}%`, top: `${d.yPct}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-200 focus:outline-none ${
                      isActive
                        ? 'z-10 h-3 w-3 bg-transparent'
                        : 'z-10 h-3 w-3 bg-[#234D36]/45 ring-2 ring-white hover:scale-125 hover:bg-[#234D36]'
                    }`}
                  />
                );
              })}

              {/* Smoothly gliding active pointer + pulsing ring + district name callout (lifts with district) */}
              <motion.div
                aria-hidden="true"
                animate={{
                  left: `${active.xPct}%`,
                  top: `${active.yPct}%`,
                  y: prefersReduced ? -12 : -22,
                }}
                transition={{ type: 'spring', stiffness: 190, damping: 22 }}
                className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2"
              >
                {/* Pulsing radar ring */}
                {!prefersReduced && (
                  <motion.span
                    key={`pulse-${active.name}`}
                    initial={{ scale: 0.7, opacity: 0.9 }}
                    animate={{ scale: 2.6, opacity: 0 }}
                    transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
                    className="absolute left-1/2 top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#DC2626]/45"
                  />
                )}

                {/* Crisp center pointer dot */}
                <span className="relative flex h-5 w-5 items-center justify-center rounded-full bg-[#DC2626] shadow-md ring-[3px] ring-white">
                  <span className="h-1.5 w-1.5 rounded-full bg-white" />
                </span>

                {/* Callout label directly pointing at the active district */}
                <div
                  className={`absolute top-1/2 -translate-y-1/2 whitespace-nowrap rounded-lg bg-[#234D36] px-3 py-1 text-xs font-extrabold text-white shadow-lg ${
                    active.labelAlign === 'left' ? 'right-7' : 'left-7'
                  }`}
                >
                  {active.name}
                </div>
              </motion.div>
            </div>

            <p className="text-center text-xs font-medium text-[#64748B] lg:text-left">
              {labels.scrollHint}
            </p>
          </div>

          {/* Right: Dynamic container-free District Name, Raised & Solved counts */}
          <div className="lg:col-span-5">
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={active.name}
                custom={direction}
                initial={prefersReduced ? false : { opacity: 0, x: direction > 0 ? 48 : -48 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReduced ? undefined : { opacity: 0, x: direction > 0 ? -48 : 48 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-6 text-center lg:text-left"
              >
                <div>
                  <span className="text-sm font-extrabold tabular-nums text-[#326748]">
                    {String(active.index).padStart(2, '0')} / {districts.length}
                  </span>
                  <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-[#111827] sm:text-5xl">
                    {active.name}
                  </h2>
                </div>

                <div className="flex flex-wrap items-end justify-center gap-10 sm:gap-14 lg:justify-start">
                  <div>
                    <div className="mb-1 inline-flex items-center gap-2 text-blue-600">
                      <FileText className="h-5 w-5" />
                      <span className="text-sm font-bold text-[#475569]">{labels.raisedLabel}</span>
                    </div>
                    <div className="text-5xl font-extrabold tabular-nums tracking-tight text-[#111827] sm:text-6xl">
                      {active.totalRaised}
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 inline-flex items-center gap-2 text-[#234D36]">
                      <CheckCircle2 className="h-5 w-5" />
                      <span className="text-sm font-bold text-[#234D36]">{labels.solvedLabel}</span>
                    </div>
                    <div className="text-5xl font-extrabold tabular-nums tracking-tight text-[#234D36] sm:text-6xl">
                      {active.totalSolved}
                    </div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mx-auto max-w-md space-y-2 lg:mx-0">
                  <div className="flex items-center justify-between text-xs font-bold text-[#334155]">
                    <span>{labels.solvedLabel}</span>
                    <span className="tabular-nums text-[#234D36]">{active.rate}%</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#D5E6DA]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${active.rate}%` }}
                      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full rounded-full bg-[#234D36]"
                    />
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
