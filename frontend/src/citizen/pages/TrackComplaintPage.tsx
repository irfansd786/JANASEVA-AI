import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Check, CheckCircle2, Clock, RefreshCcw, Star, X } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { CATEGORY_MAP } from '@/demo/departments';
import { StatusBadge } from '@/shared/StatusBadge';
import { IncidentMap } from '@/shared/IncidentMap';
import { StoredAudio } from '@/citizen/components/StoredMedia';
import { TimestampedPhoto } from '@/shared/TimestampedPhoto';
import { PhotoAttachmentPicker } from '@/citizen/components/PhotoAttachmentPicker';
import { formatDateTime } from '@/utils/format';
import { cn } from '@/utils/cn';
import type { ComplaintStatus, MediaAttachment } from '@/types';

const STAGES: Array<{ key: string; labelKey: string; defaultLabel: string; statuses: ComplaintStatus[] }> = [
  { key: 'registered', labelKey: 'status.SUBMITTED', defaultLabel: 'Registered', statuses: ['SUBMITTED'] },
  { key: 'under_review', labelKey: 'status.UNDER_REVIEW', defaultLabel: 'Under Review', statuses: ['UNDER_REVIEW'] },
  { key: 'assigned', labelKey: 'status.ASSIGNED', defaultLabel: 'Assigned', statuses: ['ASSIGNED'] },
  { key: 'in_progress', labelKey: 'status.IN_PROGRESS', defaultLabel: 'In Progress', statuses: ['IN_PROGRESS', 'ESCALATED'] },
  { key: 'awaiting', labelKey: 'status.AWAITING_VERIFICATION', defaultLabel: 'Awaiting Verification', statuses: ['AWAITING_VERIFICATION'] },
  { key: 'resolved', labelKey: 'status.RESOLVED', defaultLabel: 'Resolved', statuses: ['RESOLVED'] },
];

function getStageIndex(status: ComplaintStatus): number {
  if (status === 'SUBMITTED') return 0;
  if (status === 'UNDER_REVIEW') return 1;
  if (status === 'ASSIGNED') return 2;
  if (status === 'IN_PROGRESS' || status === 'ESCALATED' || status === 'REOPENED') return 3;
  if (status === 'AWAITING_VERIFICATION') return 4;
  if (status === 'RESOLVED') return 5;
  return 0;
}

export function TrackComplaintPage() {
  const { id } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const complaints = useAppStore((s) => s.complaints);
  const departments = useAppStore((s) => s.departments);
  const evidence = useAppStore((s) => s.evidence);
  const feedback = useAppStore((s) => s.feedback);
  const verifyResolution = useAppStore((s) => s.verifyResolution);

  const comp = complaints.find((c) => c.id === id);

  const [verifyChoice, setVerifyChoice] = useState<'solved' | 'not_solved' | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reopenReason, setReopenReason] = useState('');
  const [reopenPhotos, setReopenPhotos] = useState<MediaAttachment[]>([]);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  if (!comp) {
    return (
      <div className="rounded-3xl border border-[#E2E8F0] bg-white p-10 text-center">
        <p className="text-lg font-bold text-[#172033]">{t('track.notFound', 'Complaint not found.')}</p>
        <Link to="/citizen/complaints" className="mt-4 inline-flex text-sm font-bold text-[#176B43] hover:underline">
          {t('complaints.backToHome', 'Back to Dashboard')}
        </Link>
      </div>
    );
  }

  const cat = CATEGORY_MAP[comp.category];
  const dept = departments.find((d) => d.id === comp.departmentId);
  const rawPhotos = comp.attachments.filter((a) => a.kind === 'photo' || a.kind === 'video');
  const fallbackBeforeAtt: MediaAttachment = {
    id: `BEFORE-FALLBACK-${comp.id}`,
    name: `${comp.category}-before.jpg`,
    mimeType: 'image/jpeg',
    sizeBytes: 64000,
    url: cat.image,
    fingerprint: `fp-before-fallback-${comp.id}`,
    capturedAt: comp.createdAt,
    persisted: true,
    isDemoAsset: true,
    kind: 'photo',
  };
  const photos = rawPhotos.length > 0 ? rawPhotos : [fallbackBeforeAtt];
  const audioAtt = comp.attachments.find((a) => a.kind === 'audio');
  const hasCoords =
    typeof comp.location.lat === 'number' &&
    typeof comp.location.lng === 'number' &&
    (comp.location.lat !== 0 || comp.location.lng !== 0);

  const formattedLocation = [
    comp.location.houseNumber,
    comp.location.street,
    comp.location.locality,
    comp.location.villageOrWard,
    comp.location.mandal,
    comp.location.district,
    comp.location.state,
    comp.location.pinCode,
    comp.location.country,
  ]
    .filter(Boolean)
    .join(', ');

  const stageIndex = getStageIndex(comp.status);
  const publicUpdates = comp.statusHistory.filter((h) => !h.internalOnly);
  const reopenedUpdates = publicUpdates.filter((h) => h.toStatus === 'REOPENED');
  const afterEvidence = [...evidence].find((e) => e.complaintId === comp.id && e.type === 'officer_after' && e.attachments[0]);
  const sectorAfterUrl = cat.afterImage || cat.image;
  const uploadedAfter = afterEvidence?.attachments[0];
  const resolvedAfterAtt: MediaAttachment | null =
    uploadedAfter && !uploadedAfter.isDemoAsset
      ? uploadedAfter
      : comp.status === 'RESOLVED' || comp.status === 'AWAITING_VERIFICATION' || afterEvidence
        ? {
            id: `AFTER-SECTOR-${comp.id}`,
            name: `${comp.category}-after.jpg`,
            mimeType: 'image/jpeg',
            sizeBytes: 86000,
            url: sectorAfterUrl,
            fingerprint: `fp-after-sector-${comp.id}`,
            capturedAt: uploadedAfter?.capturedAt || afterEvidence?.submittedAt || comp.resolvedAt || comp.updatedAt || comp.createdAt,
            persisted: true,
            isDemoAsset: true,
            kind: 'photo',
          }
        : null;
  const compFeedback = feedback.filter((f) => f.complaintId === comp.id);

  const handleVerifySubmit = () => {
    setVerifyError(null);
    if (verifyChoice === 'not_solved' && reopenReason.trim().length < 5) {
      setVerifyError(t('track.reopenReasonPlaceholder', 'Please explain why the problem is not yet solved.'));
      return;
    }
    verifyResolution({
      complaintId: comp.id,
      solved: verifyChoice === 'solved',
      rating: verifyChoice === 'solved' ? rating : undefined,
      comment,
      reopenReason: verifyChoice === 'not_solved' ? reopenReason : undefined,
      attachments: reopenPhotos,
    });
    setVerifyChoice(null);
    setReopenReason('');
    setReopenPhotos([]);
    setComment('');
  };

  return (
    <div className="w-full space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm font-bold text-[#176B43] hover:bg-[#E8F5ED]"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('common.back', 'Back')}
        </button>
      </div>

      {/* Header Card */}
      <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5 shadow-card sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E8F0] pb-5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-extrabold text-[#176B43]">{comp.id}</span>
              <StatusBadge status={comp.status} />
            </div>
            <h1 className="text-2xl font-extrabold text-[#172033]">{comp.title}</h1>
            <p className="text-sm text-[#64748B]">
              {t('track.submittedOn', 'Submitted on')}: {formatDateTime(comp.createdAt)} · {t(cat.labelKey, cat.defaultLabel)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F7F9F8] px-4 py-3 text-sm">
            <span className="block text-xs text-[#64748B]">{t('track.department', 'Department')}</span>
            <span className="font-bold text-[#172033]">
              {comp.assignedOfficerId || dept ? dept?.name ?? t('track.notAssigned', 'Not assigned yet') : t('track.notAssigned', 'Not assigned yet')}
            </span>
          </div>
        </div>

        {/* 6-Stage Progress Tracker (horizontal desktop, vertical mobile) */}
        <section aria-label={t('track.progress', 'Complaint Progress')} className="space-y-4">
          <h2 className="text-base font-extrabold text-[#172033]">{t('track.progress', 'Complaint Progress')}</h2>
          <ol className="grid grid-cols-1 gap-3 md:grid-cols-6 md:gap-2">
            {STAGES.map((stage, idx) => {
              const completed = idx < stageIndex || comp.status === 'RESOLVED';
              const current = idx === stageIndex && comp.status !== 'RESOLVED' && comp.status !== 'REOPENED';
              const stepTime = publicUpdates.find((u) => stage.statuses.includes(u.toStatus))?.createdAt;
              return (
                <li key={stage.key} className="flex items-start gap-3 md:flex-col md:items-center md:text-center">
                  <span
                    className={cn(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 font-bold',
                      completed
                        ? 'border-[#176B43] bg-[#176B43] text-white'
                        : current
                          ? 'border-[#176B43] bg-[#E8F5ED] text-[#0E4F32] ring-4 ring-[#176B43]/15'
                          : 'border-[#CBD5E1] bg-slate-50 text-[#94A3B8]',
                    )}
                  >
                    {completed ? <Check className="h-5 w-5" strokeWidth={3} /> : current ? <Clock className="h-5 w-5" /> : idx + 1}
                  </span>
                  <div className="min-w-0">
                    <span className={cn('block text-xs font-bold leading-snug', completed || current ? 'text-[#172033]' : 'text-[#94A3B8]')}>
                      {t(stage.labelKey, stage.defaultLabel)}
                    </span>
                    {stepTime && (
                      <span className="block text-[10px] text-[#64748B]">{formatDateTime(stepTime)}</span>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>

          {/* Distinct Reopened Banner Event */}
          {reopenedUpdates.length > 0 && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 space-y-1">
              <div className="flex items-center gap-2 text-sm font-bold text-[#DC2626]">
                <RefreshCcw className="h-4 w-4" />
                {t('track.reopenedEvent', 'Reopened')} ({reopenedUpdates.length})
              </div>
              {reopenedUpdates.map((r) => (
                <p key={r.id} className="text-xs text-rose-900">
                  <strong>{formatDateTime(r.createdAt)}:</strong> {r.message}
                </p>
              ))}
            </div>
          )}
        </section>

        {/* Inline Resolution Verification when status === AWAITING_VERIFICATION */}
        {comp.status === 'AWAITING_VERIFICATION' && (
          <section className="rounded-3xl border-2 border-[#176B43] bg-[#E8F5ED]/55 p-5 space-y-4">
            <div>
              <h2 className="text-lg font-extrabold text-[#0E4F32]">{t('track.verifyTitle', 'Verify Resolution')}</h2>
              <p className="text-sm text-[#334155]">
                {t('track.verifyDesc', 'Compare the before and after photographs and confirm whether the problem is solved.')}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {photos[0] && (
                <figure className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
                  <TimestampedPhoto attachment={photos[0]} alt="Before" className="aspect-[4/3] w-full" />
                  <figcaption className="px-3 py-2 text-xs font-bold text-[#475569]">{t('track.before', 'Before')}</figcaption>
                </figure>
              )}
              {afterEvidence?.attachments[0] && (
                <figure className="overflow-hidden rounded-2xl border border-[#176B43] bg-white">
                  <TimestampedPhoto
                    attachment={afterEvidence.attachments[0]}
                    timestamp={afterEvidence.attachments[0].capturedAt || afterEvidence.submittedAt}
                    alt="After"
                    className="aspect-[4/3] w-full"
                  />
                  <figcaption className="px-3 py-2 text-xs font-bold text-[#0E4F32]">{t('track.after', 'After')}</figcaption>
                </figure>
              )}
            </div>
            {afterEvidence?.notes && (
              <p className="rounded-xl bg-white p-3 text-sm text-[#172033]">
                <strong>{t('track.resolutionNote', 'Resolution Note')}:</strong> {afterEvidence.notes}
              </p>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setVerifyChoice('solved')}
                className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-[#176B43] text-base font-extrabold text-white hover:bg-[#0E4F32]"
              >
                <CheckCircle2 className="h-5 w-5" /> {t('track.solved', 'Solved')}
              </button>
              <button
                type="button"
                onClick={() => setVerifyChoice('not_solved')}
                className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border-2 border-[#DC2626] bg-white text-base font-extrabold text-[#DC2626] hover:bg-red-50"
              >
                <X className="h-5 w-5" /> {t('track.notSolved', 'Not Solved')}
              </button>
            </div>

            {verifyChoice === 'solved' && (
              <div className="rounded-2xl bg-white p-4 space-y-3">
                <p className="text-sm font-bold text-[#172033]">{t('track.ratingPrompt', 'Rate the resolution (optional)')}</p>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" onClick={() => setRating(n)} aria-label={`Rate ${n}`}>
                      <Star className={`h-7 w-7 ${n <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
                    </button>
                  ))}
                </div>
                <textarea
                  rows={2}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={t('track.feedbackPlaceholder', 'Write your feedback...')}
                  className="w-full rounded-xl border border-[#CBD5E1] p-3 text-sm"
                />
                <button type="button" onClick={handleVerifySubmit} className="min-h-[46px] w-full rounded-xl bg-[#176B43] text-sm font-bold text-white">
                  {t('track.confirmSolved', 'Confirm Solved')}
                </button>
              </div>
            )}

            {verifyChoice === 'not_solved' && (
              <div className="rounded-2xl bg-white p-4 space-y-3">
                <textarea
                  rows={3}
                  value={reopenReason}
                  onChange={(e) => { setReopenReason(e.target.value); setVerifyError(null); }}
                  placeholder={t('track.reopenReasonPlaceholder', 'Explain why the problem is not yet solved...')}
                  className="w-full rounded-xl border border-red-200 p-3 text-sm"
                />
                <PhotoAttachmentPicker attachments={reopenPhotos} onChange={setReopenPhotos} maxPhotos={2} />
                {verifyError && <p role="alert" className="text-xs font-bold text-[#DC2626]">{verifyError}</p>}
                <button type="button" onClick={handleVerifySubmit} className="min-h-[46px] w-full rounded-xl bg-[#DC2626] text-sm font-bold text-white">
                  {t('track.confirmReopen', 'Reopen Complaint')}
                </button>
              </div>
            )}
          </section>
        )}

        {/* Main Complaint Details */}
        <div className="grid grid-cols-1 gap-6 border-t border-[#E2E8F0] pt-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wide text-[#64748B]">{t('track.description', 'Problem Description')}</h2>
              <p className="mt-1.5 text-base leading-relaxed text-[#172033]">{comp.description}</p>
            </div>

            {audioAtt && (
              <div>
                <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-[#64748B]">{t('track.voiceNote', 'Recorded Voice Complaint')}</h2>
                <StoredAudio attachment={audioAtt} />
              </div>
            )}

            {/* Resolved Before & After Comparison */}
            {comp.status === 'RESOLVED' && (photos[0] || resolvedAfterAtt) && (
              <div className="space-y-2 rounded-2xl border border-emerald-200 bg-[#E8F5ED]/45 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold text-[#0E4F32]">
                    {t('track.beforeAfterTitle', 'Before & After Resolution Photos')}
                  </h2>
                  <span className="rounded-full bg-[#176B43] px-2.5 py-0.5 text-[10px] font-bold text-white">
                    {t('status.RESOLVED', 'Resolved')}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {photos[0] && (
                    <figure className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
                      <TimestampedPhoto attachment={photos[0]} alt="Before" className="aspect-[4/3] w-full" />
                      <figcaption className="flex items-center justify-between px-3 py-1.5 text-xs font-bold text-[#475569]">
                        <span>{t('track.before', 'Before')}</span>
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] text-amber-800">Citizen</span>
                      </figcaption>
                    </figure>
                  )}
                  {resolvedAfterAtt && (
                    <figure className="overflow-hidden rounded-xl border-2 border-[#176B43] bg-white">
                      <TimestampedPhoto
                        attachment={resolvedAfterAtt}
                        timestamp={resolvedAfterAtt.capturedAt || afterEvidence?.submittedAt || comp.resolvedAt || comp.updatedAt}
                        alt="After"
                        className="aspect-[4/3] w-full"
                      />
                      <figcaption className="flex items-center justify-between px-3 py-1.5 text-xs font-bold text-[#0E4F32]">
                        <span>{t('track.after', 'After')}</span>
                        <span className="rounded-full bg-[#176B43] px-2 py-0.5 text-[10px] text-white">Government</span>
                      </figcaption>
                    </figure>
                  )}
                </div>
                {afterEvidence?.notes && (
                  <p className="rounded-xl bg-white p-2.5 text-xs text-[#334155]">
                    <strong>{t('track.resolutionNote', 'Resolution Note')}:</strong> {afterEvidence.notes}
                  </p>
                )}
              </div>
            )}

            {photos.length > 0 && comp.status !== 'RESOLVED' && (
              <div>
                <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-[#64748B]">{t('track.photos', 'Photographs')}</h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {photos.map((att) => (
                    <TimestampedPhoto key={att.id} attachment={att} alt={att.name} className="aspect-[4/3] w-full rounded-2xl border border-[#E2E8F0]" />
                  ))}
                </div>
              </div>
            )}

            {compFeedback.length > 0 && (
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F7F9F8] p-4 space-y-2">
                <h2 className="text-sm font-bold text-[#172033]">Feedback</h2>
                {compFeedback.map((fb) => (
                  <div key={fb.id} className="text-xs text-[#334155]">
                    <strong>{fb.solved ? 'Solved' : 'Reopened'}</strong> ({formatDateTime(fb.createdAt)}): {fb.comment}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4 lg:col-span-5">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wide text-[#64748B]">{t('track.location', 'Reported Location')}</h2>
              <p className="mt-1 text-sm font-medium text-[#172033]">{formattedLocation || '—'}</p>
              {comp.location.landmark && <p className="text-xs text-[#64748B]">{t('location.landmark', 'Landmark')}: {comp.location.landmark}</p>}
            </div>

            {hasCoords && (
              <IncidentMap
                complaints={[comp]}
                selectedCenter={{ lat: comp.location.lat, lng: comp.location.lng }}
                heightClass="h-[220px]"
              />
            )}

            <div className="space-y-2.5 border-t border-[#E2E8F0] pt-4">
              <h2 className="text-sm font-bold uppercase tracking-wide text-[#64748B]">{t('track.updates', 'Updates & History')}</h2>
              {[...publicUpdates].reverse().map((u) => (
                <div key={u.id} className="rounded-xl border border-[#E2E8F0] bg-[#F7F9F8] p-3 text-xs">
                  <div className="flex items-center justify-between gap-2 font-bold text-[#172033]">
                    <span>{t(`status.${u.toStatus}`, u.toStatus.replace(/_/g, ' '))}</span>
                    <span className="font-normal text-[#64748B]">{formatDateTime(u.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-[#475569]">{u.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
