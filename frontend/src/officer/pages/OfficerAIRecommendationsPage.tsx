import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Sparkles, X } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { CATEGORY_MAP } from '@/demo/departments';
import { PriorityBadge } from '@/shared/StatusBadge';
import type { OfficerUser } from '@/types';

export function OfficerAIRecommendationsPage() {
  const officer = useAppStore((s) => s.getCurrentUser()) as OfficerUser | null;
  const complaints = useAppStore((s) => s.complaints);
  const departments = useAppStore((s) => s.departments);
  const reviewAI = useAppStore((s) => s.reviewAISuggestion);
  const [overrideReason, setOverrideReason] = useState<Record<string, string>>({});

  const items = complaints
    .filter((c) => c.status !== 'RESOLVED' && (!officer || c.departmentId === officer.departmentId || c.assignedOfficerId === officer.id))
    .slice(0, 12);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[#172033]">AI Recommendations</h1>
        <p className="text-sm text-[#64748B]">
          Rule-based demonstration recommendations. Officers must review and may accept or override with a recorded reason.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {items.map((c) => {
          const reviewed = c.aiAnalysis.reviewedByOfficer;
          return (
            <div key={c.id} className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#176B43]" />
                  <Link to={`/officer/complaints/${c.id}`} className="font-extrabold text-[#176B43] hover:underline">{c.id}</Link>
                </div>
                <PriorityBadge priority={c.aiAnalysis.suggestedPriority} />
              </div>
              <p className="text-sm font-bold text-[#172033]">{c.title}</p>
              <div className="rounded-xl bg-[#F7F9F8] p-3 text-xs space-y-1">
                <div><strong>Suggested Category:</strong> {CATEGORY_MAP[c.aiAnalysis.suggestedCategory].defaultLabel} ({Math.round(c.aiAnalysis.categoryConfidence * 100)}%)</div>
                <div><strong>Suggested Depts:</strong> {c.aiAnalysis.recommendedDepartments.map((id) => departments.find((d) => d.id === id)?.shortName ?? id).join(', ')}</div>
                <div><strong>Explanation:</strong> {c.aiAnalysis.priorityExplanation.slice(0, 2).join(' ')}</div>
                {c.aiAnalysis.preventiveTip && <div className="text-[#0E4F32]"><strong>Preventive Tip:</strong> {c.aiAnalysis.preventiveTip}</div>}
              </div>

              {reviewed ? (
                <div className={`rounded-xl px-3 py-2 text-xs font-bold ${reviewed.accepted ? 'bg-[#E8F5ED] text-[#0E4F32]' : 'bg-amber-50 text-amber-900'}`}>
                  {reviewed.accepted ? 'Accepted by officer' : `Overridden: ${reviewed.overrideReason}`}
                </div>
              ) : (
                <div className="space-y-2">
                  <input
                    value={overrideReason[c.id] ?? ''}
                    onChange={(e) => setOverrideReason((p) => ({ ...p, [c.id]: e.target.value }))}
                    placeholder="Optional reason if overriding suggestion..."
                    className="h-9 w-full rounded-xl border border-[#CBD5E1] px-3 text-xs"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => reviewAI(c.id, true)}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#176B43] py-2 text-xs font-bold text-white hover:bg-[#0E4F32]"
                    >
                      <Check className="h-3.5 w-3.5" /> Accept Suggestion
                    </button>
                    <button
                      type="button"
                      onClick={() => reviewAI(c.id, false, overrideReason[c.id]?.trim() || 'Field inspection required adjusted priority.')}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-[#CBD5E1] py-2 text-xs font-bold text-[#172033] hover:bg-[#F7F9F8]"
                    >
                      <X className="h-3.5 w-3.5" /> Override
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
