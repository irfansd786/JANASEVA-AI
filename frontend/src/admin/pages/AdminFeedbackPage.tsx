import { Star } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { formatDate } from '@/utils/format';

export function AdminFeedbackPage() {
  const feedback = useAppStore((s) => s.feedback);
  const departments = useAppStore((s) => s.departments);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[#172033]">Citizen Feedback</h1>
        <p className="text-sm text-[#64748B]">Satisfaction ratings, verified resolutions, and reopening reasons ({feedback.length} entries).</p>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {feedback.slice(0, 30).map((f) => (
          <div key={f.id} className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-card space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-extrabold text-[#176B43]">{f.complaintId}</span>
              <span className={`rounded-full px-2 py-0.5 font-bold ${f.solved ? 'bg-[#E8F5ED] text-[#0E4F32]' : 'bg-red-50 text-[#DC2626]'}`}>
                {f.solved ? 'Solved' : 'Reopened'}
              </span>
            </div>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star key={n} className={`h-4 w-4 ${n <= (f.rating ?? 0) ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`} />
              ))}
              <span className="ml-2 text-xs text-[#64748B]">{departments.find((d) => d.id === f.departmentId)?.shortName} · {formatDate(f.createdAt)}</span>
            </div>
            <p className="text-sm text-[#172033]">{f.comment}</p>
            {f.reopenReason && <p className="text-xs font-semibold text-[#DC2626]">Reopen reason: {f.reopenReason}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
