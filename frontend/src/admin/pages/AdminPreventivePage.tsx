import { Wrench } from 'lucide-react';
import { useAppStore, usePreventiveRecommendations } from '@/store/useAppStore';
import { CATEGORY_MAP } from '@/demo/departments';

export function AdminPreventivePage() {
  const recommendations = usePreventiveRecommendations();
  const departments = useAppStore((s) => s.departments);
  const updateStatus = useAppStore((s) => s.updatePreventiveStatus);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[#172033]">Preventive Maintenance</h1>
        <p className="text-sm text-[#64748B]">
          Rule-based recommendations derived from historical demonstration complaints. No fake ML predictive accuracy claims.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {recommendations.map((rec) => {
          const dept = departments.find((d) => d.id === rec.recommendedDepartmentId);
          return (
            <div key={rec.id} className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F5ED] text-[#176B43]">
                    <Wrench className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="text-sm font-bold text-[#172033]">{rec.mandal}, {rec.district}</h2>
                    <p className="text-xs text-[#64748B]">{CATEGORY_MAP[rec.category].defaultLabel}</p>
                  </div>
                </div>
                <span className="rounded-full bg-red-50 border border-red-200 px-2.5 py-0.5 text-xs font-bold text-[#DC2626]">
                  Risk {rec.riskScore}
                </span>
              </div>
              <p className="text-xs text-[#334155]"><strong>Evidence:</strong> {rec.recurrenceCount} complaints ({rec.evidenceComplaintIds.slice(0, 4).join(', ')}).</p>
              <p className="rounded-xl bg-[#F7F9F8] p-3 text-xs text-[#172033]"><strong>Recommended Action ({dept?.shortName}):</strong> {rec.suggestedInspection}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                  rec.status === 'approved' ? 'bg-[#E8F5ED] text-[#0E4F32]' : rec.status === 'scheduled' ? 'bg-blue-50 text-[#2563EB]' : 'bg-slate-100 text-slate-600'
                }`}>
                  {rec.status}
                </span>
                <div className="flex gap-2">
                  <button type="button" onClick={() => updateStatus(rec.id, 'approved')} className="rounded-xl bg-[#176B43] px-3 py-1.5 text-xs font-bold text-white">Approve</button>
                  <button type="button" onClick={() => updateStatus(rec.id, 'scheduled')} className="rounded-xl border border-[#176B43] px-3 py-1.5 text-xs font-bold text-[#176B43]">Schedule</button>
                  <button type="button" onClick={() => updateStatus(rec.id, 'dismissed')} className="rounded-xl border border-[#CBD5E1] px-3 py-1.5 text-xs font-bold text-[#64748B]">Dismiss</button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
