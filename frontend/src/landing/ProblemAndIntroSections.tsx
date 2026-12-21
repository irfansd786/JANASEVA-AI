import { motion, useReducedMotion } from 'framer-motion';
import { CheckCircle2 } from 'lucide-react';
import type { LandingCopy } from './landingTranslations';

export function ProblemSection({ copy }: { copy: LandingCopy['problem'] }) {
  const prefersReduced = useReducedMotion();

  return (
    <section id="about" className="w-full bg-white py-20 lg:py-24">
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

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {copy.items.map((item, idx) => (
            <motion.article
              key={item.title}
              initial={prefersReduced ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: idx * 0.08 }}
              className="group overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white transition hover:border-[#326748]"
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#EAF3EC]">
                <img
                  src={item.image}
                  alt={item.title}
                  loading="lazy"
                  className={
                    item.image.endsWith('.png')
                      ? 'h-full w-full object-contain p-3 transition duration-500 group-hover:scale-105'
                      : 'h-full w-full object-cover transition duration-500 group-hover:scale-105'
                  }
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

export function IntroSection({ copy }: { copy: LandingCopy['intro'] }) {
  const prefersReduced = useReducedMotion();

  return (
    <section className="w-full bg-[#EAF3EC]/65 py-20 lg:py-24">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col items-center gap-10 px-4 sm:px-6 lg:px-10">
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.55 }}
          className="mx-auto max-w-2xl space-y-4 text-center"
        >
          <h2 className="text-3xl font-extrabold tracking-tight text-[#111827] sm:text-4xl">
            {copy.heading}
          </h2>
          <p className="text-base leading-relaxed text-[#475569] sm:text-lg">
            {copy.description}
          </p>
        </motion.div>

        <motion.ul
          initial={prefersReduced ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.55, delay: 0.08 }}
          className="grid w-full max-w-4xl grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
        >
          {copy.points.map((point) => (
            <li
              key={point}
              className="flex items-center justify-center gap-2.5 rounded-xl border border-[#CBE0D2] bg-white px-4 py-3.5 text-center text-sm font-semibold text-[#111827]"
            >
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#16A34A]" />
              <span>{point}</span>
            </li>
          ))}
        </motion.ul>
      </div>
    </section>
  );
}
