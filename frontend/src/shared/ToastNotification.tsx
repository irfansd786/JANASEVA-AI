import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, X } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';

/**
 * Compact rounded top-right toast shown after submitting a complaint or action.
 */
export function ToastNotification() {
  const toast = useAppStore((s) => s.toast);
  const clearToast = useAppStore((s) => s.clearToast);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(clearToast, 4000);
    return () => window.clearTimeout(timer);
  }, [toast, clearToast]);

  return (
    <div className="no-print pointer-events-none fixed right-4 top-4 z-[10040] flex flex-col items-end gap-2">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, x: 40, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40, scale: 0.95 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto flex max-w-[300px] items-center gap-2.5 rounded-2xl border border-[#B8DFC8] bg-white px-3.5 py-2.5 shadow-lg"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E8F5ED] text-[#176B43]">
              <CheckCircle2 className="h-4 w-4" />
            </span>
            <p className="min-w-0 flex-1 text-xs font-bold leading-snug text-[#172033]">
              {toast.message}
            </p>
            <button
              type="button"
              onClick={clearToast}
              aria-label="Dismiss notification"
              className="shrink-0 rounded-full p-1 text-[#64748B] hover:bg-[#F1F5F3] hover:text-[#172033]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
