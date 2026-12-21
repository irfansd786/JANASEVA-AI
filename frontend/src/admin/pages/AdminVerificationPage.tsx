import { useState } from 'react';
import { AlertTriangle, Eye, Star } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { TimestampedPhoto } from '@/shared/TimestampedPhoto';
import { StatusBadge } from '@/shared/StatusBadge';
import { Modal } from '@/shared/Modal';
import { formatDate, formatDateTime } from '@/utils/format';
import { cn } from '@/utils/cn';
import type { EvidenceRecord } from '@/types';

export function AdminVerificationPage() {
  const evidence = useAppStore((s) => s.evidence);
  const complaints = useAppStore((s) => s.complaints);
  const departments = useAppStore((s) => s.departments);
  const feedback = useAppStore((s) => s.feedback);

  const [selectedEv, setSelectedEv] = useState<EvidenceRecord | null>(null);
  const officerEvidence = evidence.filter((e) => e.type === 'officer_after');

  const selectedComp = selectedEv ? complaints.find((c) => c.id === selectedEv.complaintId) : undefined;
  const selectedDept = selectedComp ? departments.find((d) => d.id === selectedComp.departmentId) : undefined;
  const selectedFb = selectedComp ? feedback.find((f) => f.complaintId === selectedComp.id) : undefined;

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-extrabold text-[#172033]">Resolution Verification</h2>
        <span className="rounded-full bg-[#E8F5ED] px-2.5 py-1 text-xs font-bold text-[#0E4F32]">
          {officerEvidence.length} Records
        </span>
      </div>

      {officerEvidence.length === 0 ? (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#64748B]">
          No resolution evidence records submitted yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {officerEvidence.map((ev) => {
            const comp = complaints.find((c) => c.id === ev.complaintId);
            const dept = comp ? departments.find((d) => d.id === comp.departmentId) : undefined;
            const fb = comp ? feedback.find((f) => f.complaintId === comp.id) : undefined;
            const beforeAtt = comp?.attachments.find((a) => a.kind === 'photo');
            const afterAtt = ev.attachments.find((a) => a.kind === 'photo');
            const flagged = ev.verificationChecks.hasDuplicateFingerprint || ev.verificationChecks.flaggedByAdmin;

            return (
              <div
                key={ev.id}
                className={cn(
                  'flex h-full flex-col justify-between gap-2.5 rounded-xl border bg-white p-3.5 shadow-card transition',
                  flagged ? 'border-red-300' : 'border-[#E2E8F0] hover:border-[#176B43]',
                )}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-xs font-extrabold text-[#176B43]">{ev.complaintId}</span>
                      <h3 className="truncate text-xs font-bold text-[#172033]">
                        {comp?.title ?? ev.submittedByName}
                      </h3>
                    </div>
                    {flagged ? (
                      <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-[#DC2626]">
                        <AlertTriangle className="h-3 w-3" /> Flagged
                      </span>
                    ) : comp ? (
                      <StatusBadge status={comp.status} />
                    ) : null}
                  </div>

                  {/* Side-by-side compact Before / After photos */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <div className="space-y-0.5">
                      <span className="block text-[9px] font-bold uppercase text-[#64748B]">Before</span>
                      <TimestampedPhoto
                        attachment={beforeAtt}
                        alt="Before"
                        compact
                        className="aspect-[4/3] w-full rounded-lg border border-[#E2E8F0]"
                        fallback={
                          <div className="flex aspect-[4/3] items-center justify-center rounded-lg bg-slate-100 text-[10px] text-slate-400">
                            No photo
                          </div>
                        }
                      />
                    </div>
                    <div className="space-y-0.5">
                      <span className="block text-[9px] font-bold uppercase text-[#0E4F32]">After</span>
                      <TimestampedPhoto
                        attachment={afterAtt}
                        timestamp={afterAtt?.capturedAt ?? ev.submittedAt}
                        alt="After"
                        compact
                        className="aspect-[4/3] w-full rounded-lg border border-[#176B43]/30"
                        fallback={
                          <div className="flex aspect-[4/3] items-center justify-center rounded-lg bg-slate-100 text-[10px] text-slate-400">
                            Pending
                          </div>
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-0.5 text-[11px] text-[#64748B]">
                    <p className="truncate">
                      <strong className="text-[#334155]">Dept:</strong> {dept?.shortName ?? '—'} · {formatDate(ev.submittedAt)}
                    </p>
                    {fb && (
                      <p className="flex items-center gap-1 truncate text-[#0E4F32]">
                        <Star className="h-3 w-3 shrink-0 fill-amber-400 text-amber-400" />
                        <span className="font-semibold">{fb.solved ? 'Verified' : 'Reopened'}</span>
                        {fb.rating ? <span>({fb.rating}/5)</span> : null}
                        {fb.comment && <span className="truncate text-[#64748B]">— {fb.comment}</span>}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedEv(ev)}
                  className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white text-[11px] font-bold text-[#172033] transition hover:border-[#176B43] hover:bg-[#E8F5ED]/60 hover:text-[#0E4F32]"
                >
                  <Eye className="h-3.5 w-3.5" /> View Details
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Detailed Evidence Review Modal */}
      <Modal
        open={Boolean(selectedEv)}
        onClose={() => setSelectedEv(null)}
        title={selectedEv ? `${selectedEv.complaintId} · Resolution Evidence` : 'Evidence Details'}
      >
        {selectedEv && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <p className="text-[10px] font-bold uppercase text-[#64748B]">Before Photograph</p>
                <TimestampedPhoto
                  attachment={selectedComp?.attachments.find((a) => a.kind === 'photo')}
                  alt="Before repair"
                  className="aspect-[4/3] w-full rounded-xl border border-[#E2E8F0]"
                  fallback={
                    <div className="flex aspect-[4/3] items-center justify-center rounded-xl bg-slate-100 text-xs text-slate-400">
                      No before photo
                    </div>
                  }
                />
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-bold uppercase text-[#0E4F32]">After Photograph</p>
                <TimestampedPhoto
                  attachment={selectedEv.attachments.find((a) => a.kind === 'photo')}
                  timestamp={selectedEv.attachments[0]?.capturedAt ?? selectedEv.submittedAt}
                  alt="After repair"
                  className="aspect-[4/3] w-full rounded-xl border border-[#176B43]/40"
                  fallback={
                    <div className="flex aspect-[4/3] items-center justify-center rounded-xl bg-slate-100 text-xs text-slate-400">
                      No after photo
                    </div>
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F7F9F8] p-3">
              <div>
                <p className="text-[10px] font-semibold uppercase text-[#64748B]">Officer</p>
                <p className="font-bold text-[#172033]">{selectedEv.submittedByName}</p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase text-[#64748B]">Department</p>
                <p className="font-bold text-[#172033]">{selectedDept?.name ?? '—'}</p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase text-[#64748B]">Submitted</p>
                <p className="font-bold text-[#172033]">{formatDateTime(selectedEv.submittedAt)}</p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase text-[#64748B]">Status</p>
                {selectedComp ? <StatusBadge status={selectedComp.status} /> : <span>—</span>}
              </div>
            </div>

            <div className="space-y-1">
              <p className="font-bold text-[#172033]">Completion Notes</p>
              <p className="text-[#475569]">{selectedEv.notes}</p>
            </div>

            {selectedFb && (
              <div className="rounded-xl border border-emerald-200 bg-[#E8F5ED]/60 p-2.5">
                <p className="font-bold text-[#0E4F32]">
                  Citizen Feedback: {selectedFb.solved ? 'Verified Solved' : 'Reopened'}
                  {selectedFb.rating ? ` (${selectedFb.rating}/5)` : ''}
                </p>
                {selectedFb.comment && <p className="mt-0.5 text-[#334155]">{selectedFb.comment}</p>}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
