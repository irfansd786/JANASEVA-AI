import { useAppStore } from '@/store/useAppStore';
import { formatDateTime } from '@/utils/format';

export function OfficerHistoryPage() {
  const auditLogs = useAppStore((s) => s.auditLogs);
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[#172033]">Resolution &amp; Action History</h1>
        <p className="text-sm text-[#64748B]">Chronological audit timeline of updates across the shared platform.</p>
      </div>
      <div className="rounded-2xl border border-[#E2E8F0] bg-white divide-y divide-[#F1F5F3] shadow-card">
        {auditLogs.slice(0, 40).map((log) => (
          <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm">
            <div>
              <span className="font-bold text-[#0E4F32]">{log.action.replace(/_/g, ' ')}</span>
              <span className="mx-2 text-[#CBD5E1]">·</span>
              <span className="font-semibold text-[#172033]">{log.entityId}</span>
              <p className="text-xs text-[#64748B] mt-0.5">{log.details}</p>
            </div>
            <div className="text-right text-xs text-[#64748B]">
              <div className="font-semibold text-[#334155]">{log.actorName}</div>
              <div>{formatDateTime(log.createdAt)}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
