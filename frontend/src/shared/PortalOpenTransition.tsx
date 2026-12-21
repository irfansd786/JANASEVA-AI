import { type ReactNode, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useAppStore } from '@/store/useAppStore';

const REVEAL_DURATION_SEC = 1.4;

/**
 * Plays a smooth circular reveal expanding from the bottom-center to fill the
 * entire screen over a pure white background when a user signs in or registers,
 * then clears clip-path/styles without remounting child routes.
 */
export function PortalOpenTransition({ children }: { children: ReactNode }) {
  const pendingPortalReveal = useAppStore((s) => s.pendingPortalReveal);
  const clearPortalReveal = useAppStore((s) => s.clearPortalReveal);
  const reducedMotion = useAppStore((s) => s.accessibility.reducedMotion);
  const finishedRef = useRef(false);

  const prefersSystemReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const shouldAnimate = pendingPortalReveal && !reducedMotion && !prefersSystemReduced;

  useEffect(() => {
    if (!pendingPortalReveal) {
      finishedRef.current = false;
      return;
    }

    if (reducedMotion || prefersSystemReduced) {
      clearPortalReveal();
      return;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Safety fallback in case the animation callback is skipped (e.g. backgrounded tab)
    const fallbackTimer = window.setTimeout(() => {
      if (!finishedRef.current) {
        finishedRef.current = true;
        clearPortalReveal();
      }
    }, Math.round(REVEAL_DURATION_SEC * 1000) + 250);

    return () => {
      window.clearTimeout(fallbackTimer);
      document.body.style.overflow = prevOverflow;
    };
  }, [pendingPortalReveal, reducedMotion, prefersSystemReduced, clearPortalReveal]);

  return (
    <>
      {shouldAnimate && (
        /* Pure white background behind the expanding circular reveal */
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[9998] bg-white"
        />
      )}

      {/* Platform reveals as a circle expanding from bottom-center to full screen */}
      <motion.div
        initial={
          shouldAnimate
            ? {
                clipPath: 'circle(0% at 50% 100%)',
                opacity: 1,
              }
            : false
        }
        animate={
          shouldAnimate
            ? {
                clipPath: 'circle(150% at 50% 100%)',
                opacity: 1,
              }
            : {
                clipPath: 'none',
                opacity: 1,
              }
        }
        transition={
          shouldAnimate
            ? {
                duration: REVEAL_DURATION_SEC,
                ease: [0.22, 1, 0.36, 1],
              }
            : { duration: 0 }
        }
        onAnimationComplete={() => {
          if (shouldAnimate && !finishedRef.current) {
            finishedRef.current = true;
            clearPortalReveal();
          }
        }}
        style={
          shouldAnimate
            ? {
                willChange: 'clip-path',
                position: 'fixed',
                inset: 0,
                zIndex: 9999,
                overflow: 'hidden',
                backgroundColor: '#FFFFFF',
              }
            : { transform: 'none' }
        }
        className={shouldAnimate ? 'bg-white' : 'contents'}
      >
        {children}
      </motion.div>
    </>
  );
}
