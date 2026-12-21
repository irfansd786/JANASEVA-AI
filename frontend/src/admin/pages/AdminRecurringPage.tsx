import { RefreshCcw } from 'lucide-react';
import { usePreventiveRecommendations, useAppStore } from '@/store/useAppStore';
import { CATEGORY_MAP } from '@/demo/departments';
import { formatDate } from '@/utils/format';

export function AdminRecurringPage() {
  const recommendations = usePreventiveRecommendations();
  const departments = useAppStore((s) => s.departments);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[#172033]">Recurring Issues</h1>
        <p className="text-sm text-[#64748B]">
          Repeated infrastructure failures over time (distinguished from multiple reports of the same active incident).
        </p>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] bg-white shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-[#E2E8F0] bg-[#F7F9F8] text-xs uppercase text-[#64748B]">
              <tr>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Occurrences</th>
                <th className="px-4 py-3">Avg Gap</th>
                <th className="px-4 py-3">Last Seen</th>
                <th className="px-4 py-3">Suggested Preventive Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F3]">
              {recommendations.map((rec) => (
                <tr key={rec.id} className="hover:bg-[#F7F9F8]">
                  <td className="px-4 py-3">
                    <div className="font-bold text-[#172033]">{rec.district}</div>
                    <div className="text-xs text-[#64748B]">{rec.mandal}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-semibold text-[#0E4F32]">{CATEGORY_MAP[rec.category].shortLabel}</span>
                    <div className="text-[11px] text-[#64748B]">{departments.find((d) => d.id === rec.recommendedDepartmentId)?.shortName}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-bold text-[#DC2626]">
                      <RefreshCcw className="h-3 w-3" /> {rec.recurrenceCount}x
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#475569]">{rec.avgDaysBetween} days</td>
                  <td className="px-4 py-3 text-xs text-[#64748B]">{formatDate(rec.lastIncidentDate)}</td>
                  <td className="px-4 py-3 text-xs text-[#334155] max-w-xs">{rec.suggestedInspection}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
