import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { formatDateTime } from '@/utils/format';

export function OfficerEscalationsPage() {
  const escalations = useAppStore((s) => s.escalations);
  const acknowledge = useAppStore((s) => s.acknowledgeEscalation);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[#172033]">Escalations</h1>
        <p className="text-sm text-[#64748B]">Overdue deadlines, citizen-reopened disputes, and supervisor flags.</p>
      </div>
      <div className="space-y-3">
        {escalations.map((esc) => (
          <div key={esc.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-card">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Link to={`/officer/complaints/${esc.complaintId}`} className="font-extrabold text-[#176B43] hover:underline">{esc.complaintId}</Link>
                <span className="rounded-full bg-red-50 border border-red-200 px-2.5 py-0.5 font-bold text-[#DC2626]">{esc.level}</span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-700">{esc.status}</span>
                <span className="text-[#64748B]">{formatDateTime(esc.createdAt)}</span>
              </div>
              <p className="text-sm font-medium text-[#172033]">{esc.message}</p>
            </div>
            {esc.status === 'open' && (
              <button
                type="button"
                onClick={() => acknowledge(esc.id)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#176B43] px-4 py-2 text-xs font-bold text-white hover:bg-[#0E4F32]"
              >
                <Check className="h-3.5 w-3.5" /> Acknowledge
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
