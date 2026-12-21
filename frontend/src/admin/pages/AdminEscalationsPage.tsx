import { Check, X } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { formatDateTime } from '@/utils/format';

export function AdminEscalationsPage() {
  const escalations = useAppStore((s) => s.escalations);
  const complaints = useAppStore((s) => s.complaints);
  const departments = useAppStore((s) => s.departments);
  const acknowledge = useAppStore((s) => s.acknowledgeEscalation);
  const reviewTransfer = useAppStore((s) => s.reviewTransferRequest);

  const pendingTransfers = complaints.filter((c) => c.transferRequest?.status === 'pending');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#172033]">Escalations &amp; Transfers</h1>
        <p className="text-sm text-[#64748B]">Resolve SLA violations, reopened disputes, and cross-department transfer requests.</p>
      </div>

      {pendingTransfers.length > 0 && (
        <div className="space-y-2.5">
          <h2 className="text-sm font-extrabold text-[#0E4F32]">Pending Department Transfers ({pendingTransfers.length})</h2>
          {pendingTransfers.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
              <div className="text-xs space-y-1">
                <div className="font-bold text-[#172033]">
                  {c.id} → {departments.find((d) => d.id === c.transferRequest?.toDepartmentId)?.name}
                </div>
                <p className="text-[#475569]">{c.transferRequest?.reason}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => reviewTransfer(c.id, true)} className="inline-flex items-center gap-1 rounded-xl bg-[#176B43] px-3 py-1.5 text-xs font-bold text-white"><Check className="h-3.5 w-3.5" /> Approve</button>
                <button type="button" onClick={() => reviewTransfer(c.id, false)} className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-[#DC2626]"><X className="h-3.5 w-3.5" /> Reject</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="space-y-2.5">
        {escalations.map((esc) => (
          <div key={esc.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-card">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-extrabold text-[#176B43]">{esc.complaintId}</span>
                <span className="rounded-full bg-red-50 border border-red-200 px-2.5 py-0.5 font-bold text-[#DC2626]">{esc.level}</span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-600">{esc.status}</span>
                <span className="text-[#64748B]">{formatDateTime(esc.createdAt)}</span>
              </div>
              <p className="text-sm text-[#172033]">{esc.message}</p>
            </div>
            {esc.status !== 'resolved' && (
              <button
                type="button"
                onClick={() => acknowledge(esc.id, 'Reviewed and actioned by Super Admin.')}
                className="rounded-xl bg-[#176B43] px-4 py-2 text-xs font-bold text-white hover:bg-[#0E4F32]"
              >
                Mark Resolved
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
