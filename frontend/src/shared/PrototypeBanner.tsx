import { Info, WifiOff, X } from 'lucide-react';
import { useState } from 'react';
import { useAppStore } from '@/store/useAppStore';

export function PrototypeBanner() {
  const isOnline = useAppStore((s) => s.isOnline);
  const storageWarning = useAppStore((s) => s.storageWarning);
  const clearStorageWarning = useAppStore((s) => s.clearStorageWarning);
  const [dismissed, setDismissed] = useState(false);

  return (
    <div className="no-print">
      {!isOnline && (
        <div role="alert" className="flex items-center justify-center gap-2 bg-amber-600 px-4 py-2 text-xs font-semibold text-white">
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>Offline Mode — Complaints you save stay as local drafts and will never be falsely marked as submitted until synced.</span>
        </div>
      )}
      {storageWarning && (
        <div role="status" className="flex items-center justify-between gap-2 bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-900">
          <span>{storageWarning}</span>
          <button type="button" onClick={clearStorageWarning} aria-label="Dismiss storage warning" className="p-1">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      {!dismissed && (
        <div className="flex items-center justify-center gap-2 border-b border-[#E2E8F0] bg-[#F1F5F3] px-4 py-1.5 text-[11px] text-[#475569]">
          <Info className="h-3.5 w-3.5 shrink-0 text-[#176B43]" />
          <span className="text-center">
            <strong>Demo Prototype</strong> — Simulated AI, OTP (123456) &amp; local browser data for Innovision AP 2026. Not an official government portal.
          </span>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss prototype notice"
            className="ml-1 rounded p-0.5 text-[#64748B] hover:bg-slate-200"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}
    </div>
  );
}
