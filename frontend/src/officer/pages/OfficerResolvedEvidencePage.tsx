import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Clock, Eye, Info, Star } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { CATEGORY_MAP } from '@/demo/departments';
import { CategoryIcon } from '@/shared/CategoryIcon';
import { StatusBadge } from '@/shared/StatusBadge';
import { TimestampedPhoto } from '@/shared/TimestampedPhoto';
import { formatDate, formatDateTime } from '@/utils/format';
import { cn } from '@/utils/cn';
import type { ComplaintCategoryId, OfficerUser } from '@/types';

/**
 * Two clearly identified illustrative demonstration records ONLY.
 * Kept strictly separate from real submitted complaints and statistics.
 */
const ILLUSTRATIVE_EVIDENCE_SAMPLES: Array<{
  id: string;
  complaintId: string;
  category: ComplaintCategoryId;
  title: string;
  location: string;
  beforeImage: string;
  afterImage: string;
  beforeTime: string;
  afterTime: string;
  completionDetails: string;
  officerNotes: string;
  verificationLabel: string;
}> = [
  {
    id: 'SAMPLE-EV-01',
    complaintId: 'SAMPLE-RD-01',
    category: 'roads',
    title: 'Road damage resolution (Illustrative Sample)',
    location: 'Main Market Road, Ward 12, Guntur',
    beforeImage: '/images/categories/roads.jpg',
    afterImage: '/images/resolutions/roads-after.jpg',
    beforeTime: '2026-12-18T09:15:00.000Z',
    afterTime: '2026-12-20T16:40:00.000Z',
    completionDetails: 'Potholes filled with hot-mix bitumen and surface levelled across 40m stretch.',
    officerNotes: 'Illustrative completion note: Sample road repair workflow demonstration.',
    verificationLabel: 'Sample Demo — Not counted in statistics',
  },
  {
    id: 'SAMPLE-EV-02',
    complaintId: 'SAMPLE-DR-02',
    category: 'drainage',
    title: 'Drainage resolution (Illustrative Sample)',
    location: 'Station Cross Drain, Ward 7, Vijayawada',
    beforeImage: '/images/categories/drainage.jpg',
    afterImage: '/images/resolutions/drainage-after.jpg',
    beforeTime: '2026-12-17T10:30:00.000Z',
    afterTime: '2026-12-19T14:20:00.000Z',
    completionDetails: 'Silt and solid waste removed; flow restored and safety grate repositioned.',
    officerNotes: 'Illustrative completion note: Sample drainage cleanup workflow demonstration.',
    verificationLabel: 'Sample Demo — Not counted in statistics',
  },
];

export function OfficerResolvedEvidencePage() {
  const officer = useAppStore((s) => s.getCurrentUser()) as OfficerUser | null;
  const complaints = useAppStore((s) => s.complaints);
  const evidence = useAppStore((s) => s.evidence);
  const feedback = useAppStore((s) => s.feedback);

  const [tab, setTab] = useState<'awaiting' | 'resolved' | 'samples'>('awaiting');

  const scopedComplaints = useMemo(() => {
    if (!officer) return complaints;
    return complaints.filter(
      (c) => c.assignedOfficerId === officer.id || c.departmentId === officer.departmentId,
    );
  }, [complaints, officer]);

  const awaitingList = useMemo(
    () =>
      scopedComplaints.filter(
        (c) => c.status === 'AWAITING_VERIFICATION' || c.status === 'REOPENED',
      ),
    [scopedComplaints],
  );

  const resolvedList = useMemo(
    () => scopedComplaints.filter((c) => c.status === 'RESOLVED'),
    [scopedComplaints],
  );

  return (
    <div className="w-full space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#172033]">Evidence</h2>
          <p className="text-xs text-[#64748B]">
            Before/after resolution photographs, completion notes, and citizen verification status.
          </p>
        </div>
        <div className="inline-flex flex-wrap rounded-xl border border-[#E2E8F0] bg-white p-1">
          <button
            type="button"
            onClick={() => setTab('awaiting')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition',
              tab === 'awaiting' ? 'bg-[#176B43] text-white' : 'text-[#475569] hover:bg-[#F7F9F8]',
            )}
          >
            <Clock className="h-3.5 w-3.5" />
            Awaiting ({awaitingList.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('resolved')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition',
              tab === 'resolved' ? 'bg-[#176B43] text-white' : 'text-[#475569] hover:bg-[#F7F9F8]',
            )}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Verified ({resolvedList.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('samples')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition',
              tab === 'samples' ? 'bg-[#176B43] text-white' : 'text-[#475569] hover:bg-[#F7F9F8]',
            )}
          >
            <Info className="h-3.5 w-3.5" />
            Sample Examples (2)
          </button>
        </div>
      </div>

      {/* Real Submitted Evidence Section */}
      {tab === 'awaiting' && (
        awaitingList.length === 0 ? (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#64748B]">
            No submitted complaints are currently awaiting citizen verification.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {awaitingList.map((c) => {
              const afterEv = evidence.find((e) => e.complaintId === c.id && e.type === 'officer_after');
              const beforeAtt = c.attachments.find((a) => a.kind === 'photo');
              const afterAtt = afterEv?.attachments.find((a) => a.kind === 'photo');
              const isDisputed = c.status === 'REOPENED' || Boolean(afterEv?.verificationChecks.flaggedByAdmin);

              return (
                <div
                  key={c.id}
                  className={cn(
                    'flex flex-col gap-3 rounded-2xl border bg-white p-4 shadow-card',
                    isDisputed ? 'border-red-300' : 'border-[#E2E8F0]',
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E8F5ED] text-[#176B43]">
                        <CategoryIcon category={c.category} className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Link to={`/officer/complaints/${c.id}`} className="text-xs font-extrabold text-[#176B43] hover:underline">
                            {c.id}
                          </Link>
                          <StatusBadge status={c.status} />
                        </div>
                        <p className="truncate text-sm font-bold text-[#172033]">{c.title}</p>
                        <p className="text-[11px] text-[#64748B]">
                          {CATEGORY_MAP[c.category]?.shortLabel} · {c.location.villageOrWard}, {c.location.district}
                        </p>
                      </div>
                    </div>
                    {isDisputed && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-[#DC2626]">
                        <AlertTriangle className="h-3 w-3" /> Disputed / Reopened
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold uppercase text-[#64748B]">Before Photo</p>
                      <TimestampedPhoto
                        attachment={beforeAtt}
                        alt="Before repair"
                        compact
                        className="aspect-[16/10] w-full rounded-xl border border-[#E2E8F0]"
                        fallback={
                          <div className="flex aspect-[16/10] items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-[#F7F9F8] text-xs text-[#64748B]">
                            No before photo
                          </div>
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold uppercase text-[#0E4F32]">After Photo</p>
                      <TimestampedPhoto
                        attachment={afterAtt}
                        timestamp={afterAtt?.capturedAt ?? afterEv?.submittedAt}
                        alt="After repair"
                        compact
                        className="aspect-[16/10] w-full rounded-xl border border-[#E2E8F0]"
                        fallback={
                          <div className="flex aspect-[16/10] items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-[#F7F9F8] text-xs text-[#64748B]">
                            Evidence pending
                          </div>
                        }
                      />
                    </div>
                  </div>

                  {afterEv && (
                    <div className="rounded-xl bg-[#F7F9F8] p-2.5 text-xs space-y-0.5">
                      <p className="font-semibold text-[#172033]">{afterEv.notes || 'Work completion notes submitted.'}</p>
                      <p className="text-[11px] text-[#64748B]">Submitted: {formatDateTime(afterEv.submittedAt)}</p>
                    </div>
                  )}

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F3] pt-2.5">
                    <span className="text-[11px] font-semibold text-[#64748B]">
                      Verification:{' '}
                      <strong className="text-[#172033]">
                        {c.status === 'REOPENED' ? 'Rejected by citizen' : 'Pending citizen confirmation'}
                      </strong>
                    </span>
                    <Link
                      to={`/officer/complaints/${c.id}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#176B43] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0E4F32]"
                    >
                      <Eye className="h-3.5 w-3.5" /> View Complaint
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {tab === 'resolved' && (
        <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-xs">
              <thead className="border-b border-[#E2E8F0] bg-[#F7F9F8] uppercase text-[#64748B]">
                <tr>
                  <th className="px-3.5 py-2.5">Complaint ID</th>
                  <th className="px-3.5 py-2.5">Issue</th>
                  <th className="px-3.5 py-2.5">Location</th>
                  <th className="px-3.5 py-2.5">Completed</th>
                  <th className="px-3.5 py-2.5">Before / After</th>
                  <th className="px-3.5 py-2.5">Citizen Verification</th>
                  <th className="px-3.5 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F3]">
                {resolvedList.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-xs text-[#64748B]">
                      No verified resolved complaints yet.
                    </td>
                  </tr>
                ) : (
                  resolvedList.map((c) => {
                    const afterEv = evidence.find((e) => e.complaintId === c.id && e.type === 'officer_after');
                    const fb = feedback.find((f) => f.complaintId === c.id);
                    const beforeAtt = c.attachments.find((a) => a.kind === 'photo');
                    const afterAtt = afterEv?.attachments.find((a) => a.kind === 'photo');

                    return (
                      <tr key={c.id} className="hover:bg-[#F7F9F8]">
                        <td className="px-3.5 py-2.5 font-extrabold text-[#176B43]">{c.id}</td>
                        <td className="px-3.5 py-2.5">
                          <div className="flex items-center gap-2">
                            <CategoryIcon category={c.category} className="h-4 w-4 shrink-0 text-[#176B43]" />
                            <div>
                              <p className="max-w-[200px] truncate font-semibold text-[#172033]">{c.title}</p>
                              <p className="text-[11px] text-[#64748B]">{CATEGORY_MAP[c.category]?.shortLabel}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3.5 py-2.5 text-[#64748B]">
                          {c.location.villageOrWard}, {c.location.district}
                        </td>
                        <td className="px-3.5 py-2.5 text-[#64748B]">{c.resolvedAt ? formatDate(c.resolvedAt) : '—'}</td>
                        <td className="px-3.5 py-2.5">
                          <div className="flex items-center gap-1.5">
                            {beforeAtt && (
                              <TimestampedPhoto
                                attachment={beforeAtt}
                                alt="Before"
                                compact
                                className="h-9 w-12 rounded border border-[#E2E8F0]"
                              />
                            )}
                            {afterAtt && (
                              <TimestampedPhoto
                                attachment={afterAtt}
                                timestamp={afterAtt.capturedAt ?? afterEv?.submittedAt}
                                alt="After"
                                compact
                                className="h-9 w-12 rounded border border-[#176B43]/40"
                              />
                            )}
                            {!beforeAtt && !afterAtt && <span className="text-[#64748B]">—</span>}
                          </div>
                        </td>
                        <td className="px-3.5 py-2.5">
                          {fb ? (
                            <div className="space-y-0.5">
                              <span className="inline-flex items-center gap-1 font-bold text-[#0E4F32]">
                                <CheckCircle2 className="h-3.5 w-3.5" /> Confirmed
                                {fb.rating ? (
                                  <span className="ml-1 inline-flex items-center gap-0.5 text-amber-600">
                                    <Star className="h-3 w-3 fill-current" /> {fb.rating}
                                  </span>
                                ) : null}
                              </span>
                              {fb.comment && <p className="max-w-[160px] truncate text-[11px] text-[#64748B]">{fb.comment}</p>}
                            </div>
                          ) : (
                            <span className="text-[#64748B]">Confirmed</span>
                          )}
                        </td>
                        <td className="px-3.5 py-2.5 text-right">
                          <Link
                            to={`/officer/complaints/${c.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] px-2.5 py-1 text-[11px] font-bold text-[#172033] hover:border-[#176B43] hover:text-[#176B43]"
                          >
                            View Complaint
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Always show the 2 clearly identified illustrative sample evidence records below when on samples tab OR as a distinct clearly separated section */}
      {tab === 'samples' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {ILLUSTRATIVE_EVIDENCE_SAMPLES.map((sample) => (
              <div
                key={sample.id}
                className="flex flex-col gap-3 rounded-2xl border border-dashed border-amber-300 bg-white p-4 shadow-card"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E8F5ED] text-[#176B43]">
                      <CategoryIcon category={sample.category} className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-extrabold text-[#176B43]">{sample.complaintId}</span>
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                          Illustrative Sample
                        </span>
                      </div>
                      <p className="truncate text-sm font-bold text-[#172033]">{sample.title}</p>
                      <p className="text-[11px] text-[#64748B]">
                        {CATEGORY_MAP[sample.category]?.shortLabel} · {sample.location}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold uppercase text-[#64748B]">Before</p>
                    <TimestampedPhoto
                      src={sample.beforeImage}
                      timestamp={sample.beforeTime}
                      timestampSource="metadata"
                      alt={`Before: ${sample.title}`}
                      compact
                      className="aspect-[16/10] w-full rounded-xl border border-[#E2E8F0]"
                    />
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold uppercase text-[#0E4F32]">After</p>
                    <TimestampedPhoto
                      src={sample.afterImage}
                      timestamp={sample.afterTime}
                      timestampSource="metadata"
                      alt={`After: ${sample.title}`}
                      compact
                      className="aspect-[16/10] w-full rounded-xl border border-[#176B43]/30"
                    />
                  </div>
                </div>

                <div className="rounded-xl bg-[#F7F9F8] p-2.5 text-xs space-y-1">
                  <p className="font-semibold text-[#172033]">{sample.completionDetails}</p>
                  <p className="text-[11px] text-[#475569]">{sample.officerNotes}</p>
                  <p className="text-[10px] text-[#64748B]">
                    Sample timestamps: {formatDateTime(sample.beforeTime)} → {formatDateTime(sample.afterTime)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
