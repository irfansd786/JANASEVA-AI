import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '@/store/useAppStore';

const LOGOUT_DURATION_MS = 650;

/**
 * Plays a smooth circular closing transition to pure white whenever the user
 * logs out from Citizen, Officer, or Super Admin portals, then clears the
 * session and redirects to the matching login screen.
 */
export function LogoutTransition() {
  const navigate = useNavigate();
  const pendingLogoutPath = useAppStore((s) => s.pendingLogoutPath);
  const completeLogout = useAppStore((s) => s.completeLogout);

  useEffect(() => {
    if (!pendingLogoutPath) return;

    const timer = window.setTimeout(() => {
      const target = pendingLogoutPath;
      completeLogout();
      navigate(target, { replace: true });
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }, LOGOUT_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [pendingLogoutPath, completeLogout, navigate]);

  return (
    <AnimatePresence>
      {pendingLogoutPath && (
        <motion.div
          key="logout-overlay"
          aria-hidden="true"
          initial={{ clipPath: 'circle(0% at 50% 50%)', opacity: 0.92 }}
          animate={{ clipPath: 'circle(150% at 50% 50%)', opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: LOGOUT_DURATION_MS / 1000, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-auto fixed inset-0 z-[10050] flex items-center justify-center bg-white"
        >
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="text-center space-y-2"
          >
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#E8F5ED] border-t-[#176B43]" />
            <p className="text-sm font-bold text-[#0E4F32]">Signing out...</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
