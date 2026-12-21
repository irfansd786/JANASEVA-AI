import { useState } from 'react';
import { Eye, Link2, MapPin, Unlink } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { CATEGORY_MAP } from '@/demo/departments';
import { CategoryIcon } from '@/shared/CategoryIcon';
import { PriorityBadge, StatusBadge } from '@/shared/StatusBadge';
import { Modal } from '@/shared/Modal';
import type { MasterIncident } from '@/types';

export function AdminIncidentsPage() {
  const incidents = useAppStore((s) => s.incidents);
  const complaints = useAppStore((s) => s.complaints);
  const departments = useAppStore((s) => s.departments);
  const mergeIntoIncident = useAppStore((s) => s.mergeIntoIncident);
  const separateFromIncident = useAppStore((s) => s.separateFromIncident);

  const [detailIncidentId, setDetailIncidentId] = useState<string | null>(null);
  const [mergeTarget, setMergeTarget] = useState<string | null>(null);
  const [selectedComplaintId, setSelectedComplaintId] = useState('');
  const [categoryTab, setCategoryTab] = useState<'all' | 'public_service_accountability' | 'education_welfare'>('all');

  const filteredIncidents = incidents.filter((inc) =>
    categoryTab === 'all' ? true : inc.category === categoryTab,
  );

  const unlinked = complaints.filter((c) => !c.incidentId && c.status !== 'RESOLVED');
  const activeIncident: MasterIncident | undefined = detailIncidentId
    ? incidents.find((i) => i.id === detailIncidentId)
    : undefined;

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-extrabold text-[#172033]">Community Incidents</h2>
        <span className="rounded-full bg-[#E8F5ED] px-2.5 py-1 text-xs font-bold text-[#0E4F32]">
          {filteredIncidents.length} Incidents
        </span>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'all', label: 'All Incidents' },
          { key: 'public_service_accountability', label: 'Public Service Accountability' },
          { key: 'education_welfare', label: 'Education & Student Welfare' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setCategoryTab(tab.key as typeof categoryTab)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
              categoryTab === tab.key
                ? 'bg-[#176B43] text-white'
                : 'border border-[#CBD5E1] bg-white text-[#475569] hover:border-[#176B43] hover:text-[#0E4F32]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filteredIncidents.map((inc) => {
          const deptLabels = inc.assignedDepartmentIds
            .map((id) => departments.find((d) => d.id === id)?.shortName ?? id)
            .join(', ');
          const col = inc.collective;
          const uniqueCount = col?.uniqueContributorIds.length ?? 0;
          const threshold = col?.threshold ?? 0;
          const progressPct = threshold > 0 ? Math.min(100, Math.round((uniqueCount / threshold) * 100)) : 0;

          return (
            <div
              key={inc.id}
              className="flex h-full flex-col justify-between gap-2.5 rounded-xl border border-[#E2E8F0] bg-white p-3.5 shadow-card transition hover:border-[#176B43]"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <img
                      src={CATEGORY_MAP[inc.category]?.image}
                      alt={CATEGORY_MAP[inc.category]?.shortLabel}
                      className="h-10 w-10 shrink-0 rounded-lg border border-[#E2E8F0] bg-[#F1F5F3] object-cover shadow-sm"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#176B43]">{inc.id}</p>
                      <p className="truncate text-[10px] font-medium text-[#64748B]">
                        {CATEGORY_MAP[inc.category]?.shortLabel}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#E8F5ED] px-2 py-0.5 text-[10px] font-bold text-[#0E4F32]">
                    {inc.linkedComplaintIds.length} linked
                  </span>
                </div>

                <h3 className="line-clamp-2 min-h-[2.25rem] text-xs font-bold leading-snug text-[#172033]">
                  {inc.title}
                </h3>

                {col && (
                  <div className="space-y-1 rounded-lg bg-[#F7F9F8] p-2 text-[10px]">
                    <div className="flex items-center justify-between font-bold text-[#0E4F32]">
                      <span>Unique Contributors</span>
                      <span className="tabular-nums">
                        {uniqueCount} / {threshold}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                      <div
                        className={`h-full rounded-full ${col.thresholdReached ? 'bg-[#DC2626]' : 'bg-[#176B43]'}`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    {col.thresholdReached && (
                      <p className="font-extrabold text-[#DC2626]">Collective Escalation</p>
                    )}
                    {col.urgentSafetyException && (
                      <p className="font-extrabold text-amber-700">Urgent Safety Exception</p>
                    )}
                    <p className="truncate text-[#64748B]">
                      Authority: {col.assignedHigherAuthority ?? 'Supervisory Desk'}
                    </p>
                    <p className="text-[#64748B]">
                      Status: <span className="font-semibold capitalize">{col.investigationStatus.replace('_', ' ')}</span>
                    </p>
                  </div>
                )}

                <div className="space-y-1 text-[11px] text-[#64748B]">
                  <p className="flex items-center gap-1 truncate">
                    <MapPin className="h-3 w-3 shrink-0 text-[#94A3B8]" />
                    <span className="truncate">
                      {col?.entityName ? `${col.entityName} · ` : ''}
                      {inc.location.mandal}, {inc.location.district}
                    </span>
                  </p>
                  <p className="truncate text-[#475569]">
                    <span className="font-semibold">Dept:</span> {deptLabels || '—'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <PriorityBadge priority={inc.priority} />
                  <StatusBadge status={inc.status} />
                </div>
              </div>

              <button
                type="button"
                onClick={() => setDetailIncidentId(inc.id)}
                className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white text-[11px] font-bold text-[#172033] transition hover:border-[#176B43] hover:bg-[#E8F5ED]/60 hover:text-[#0E4F32]"
              >
                <Eye className="h-3.5 w-3.5" /> View Details
              </button>
            </div>
          );
        })}
      </div>

      {/* Incident Details Modal */}
      <Modal
        open={Boolean(activeIncident)}
        onClose={() => setDetailIncidentId(null)}
        title={activeIncident ? `${activeIncident.id} · ${activeIncident.title}` : 'Incident Details'}
      >
        {activeIncident && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F5ED] px-2.5 py-0.5 font-bold text-[#0E4F32]">
                <CategoryIcon category={activeIncident.category} className="h-3.5 w-3.5" />
                {CATEGORY_MAP[activeIncident.category]?.defaultLabel}
              </span>
              <PriorityBadge priority={activeIncident.priority} />
              <StatusBadge status={activeIncident.status} />
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F7F9F8] p-3">
              <div>
                <p className="text-[10px] font-semibold uppercase text-[#64748B]">Location</p>
                <p className="font-bold text-[#172033]">
                  {activeIncident.location.villageOrWard}, {activeIncident.location.district}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase text-[#64748B]">Assigned Departments</p>
                <p className="font-bold text-[#172033]">
                  {activeIncident.assignedDepartmentIds
                    .map((id) => departments.find((d) => d.id === id)?.shortName ?? id)
                    .join(', ')}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="font-bold text-[#172033]">
                Linked Complaints ({activeIncident.linkedComplaintIds.length})
              </p>
              {activeIncident.linkedComplaintIds.map((cid) => {
                const c = complaints.find((x) => x.id === cid);
                return (
                  <div
                    key={cid}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2"
                  >
                    <div className="min-w-0 truncate">
                      <strong className="text-[#176B43]">{cid}</strong> — {c?.title ?? 'Report'}
                    </div>
                    {cid !== activeIncident.primaryComplaintId && (
                      <button
                        type="button"
                        onClick={() => separateFromIncident(cid)}
                        className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#DC2626] hover:underline"
                      >
                        <Unlink className="h-3 w-3" /> Separate
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setMergeTarget(activeIncident.id);
                setSelectedComplaintId(unlinked[0]?.id ?? '');
              }}
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-[#176B43] text-xs font-bold text-white hover:bg-[#0E4F32]"
            >
              <Link2 className="h-3.5 w-3.5" /> Merge Related Complaint
            </button>
          </div>
        )}
      </Modal>

      {/* Merge Modal */}
      <Modal
        open={Boolean(mergeTarget)}
        onClose={() => setMergeTarget(null)}
        title={`Link Complaint to ${mergeTarget ?? ''}`}
      >
        <div className="space-y-4">
          <p className="text-xs text-[#64748B]">
            Select an open complaint to group under this master incident. The original complaint ID remains active.
          </p>
          <select
            value={selectedComplaintId}
            onChange={(e) => setSelectedComplaintId(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs"
          >
            {unlinked.length === 0 ? (
              <option value="">No unlinked open complaints</option>
            ) : (
              unlinked.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id} — {c.title} ({c.location.district})
                </option>
              ))
            )}
          </select>
          <button
            type="button"
            disabled={!selectedComplaintId || !mergeTarget}
            onClick={() => {
              if (mergeTarget && selectedComplaintId) mergeIntoIncident(selectedComplaintId, mergeTarget);
              setMergeTarget(null);
            }}
            className="w-full rounded-xl bg-[#176B43] py-2.5 text-xs font-bold text-white disabled:opacity-45"
          >
            Link to Master Incident
          </button>
        </div>
      </Modal>
    </div>
  );
}
