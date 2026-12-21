import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Check, Star, Upload, X } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { CATEGORY_MAP } from '@/demo/departments';
import { ListenButton } from '@/shared/ListenButton';
import { TimestampedPhoto } from '@/shared/TimestampedPhoto';
import { processImageFile } from '@/utils/file';
import { formatDateTime } from '@/utils/format';
import type { MediaAttachment } from '@/types';

export function VerifyResolutionPage() {
  const { id } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const complaints = useAppStore((s) => s.complaints);
  const evidence = useAppStore((s) => s.evidence);
  const verifyResolution = useAppStore((s) => s.verifyResolution);

  const comp = complaints.find((c) => c.id === id);
  const [choice, setChoice] = useState<'solved' | 'not_solved' | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reopenReason, setReopenReason] = useState('');
  const [reopenPhotos, setReopenPhotos] = useState<MediaAttachment[]>([]);
  const [error, setError] = useState<string | null>(null);

  if (!comp) {
    return (
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center">
        <p className="font-bold text-[#172033]">Complaint not found.</p>
        <Link to="/citizen/complaints" className="mt-3 inline-block text-sm font-bold text-[#176B43]">Back to My Complaints</Link>
      </div>
    );
  }

  const beforeEv = evidence.find((e) => e.complaintId === comp.id && e.type === 'citizen_before');
  const afterEv = [...evidence].filter((e) => e.complaintId === comp.id && e.type === 'officer_after')[0];
  const beforeImg = beforeEv?.attachments[0]?.url || comp.attachments[0]?.url || CATEGORY_MAP[comp.category].image;
  const afterImg = afterEv?.attachments[0]?.url || CATEGORY_MAP[comp.category].afterImage || CATEGORY_MAP[comp.category].image;

  const handleReopenFile = async (files: FileList | null) => {
    if (!files?.[0]) return;
    const { attachment } = await processImageFile(files[0]);
    if (attachment) setReopenPhotos([attachment]);
  };

  const handleSubmit = () => {
    setError(null);
    if (choice === 'not_solved' && reopenReason.trim().length < 5) {
      setError('Please tell us briefly why the problem is not solved.');
      return;
    }
    verifyResolution({
      complaintId: comp.id,
      solved: choice === 'solved',
      rating: choice === 'solved' ? rating : undefined,
      comment,
      reopenReason: choice === 'not_solved' ? reopenReason : undefined,
      attachments: reopenPhotos,
    });
    navigate(`/citizen/track/${comp.id}`);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate(`/citizen/track/${comp.id}`)}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-2 text-sm font-bold text-[#176B43] hover:bg-[#E8F5ED]"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('common.back', 'Back')}
        </button>
        <ListenButton
          text={`Verify resolution for ${comp.id}. Compare the before and after photographs carefully. Officer note: ${afterEv?.notes ?? 'Work marked complete'}. Press green Solved to close, or red Not Solved to reopen.`}
        />
      </div>

      <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5 shadow-card sm:p-8 space-y-6">
        <div className="text-center">
          <span className="text-xs font-extrabold uppercase tracking-wide text-[#176B43]">{comp.id}</span>
          <h1 className="mt-1 text-2xl font-extrabold text-[#172033] sm:text-3xl">
            {t('verify.title', 'Is the problem solved?')}
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {t('verify.subtitle', 'Compare before and after photos carefully before closing.')}
          </p>
        </div>

        {/* Before / After Comparison */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <figure className="overflow-hidden rounded-2xl border-2 border-[#E2E8F0] bg-[#F7F9F8]">
            <TimestampedPhoto
              attachment={beforeEv?.attachments[0] ?? comp.attachments[0]}
              src={beforeImg}
              timestamp={beforeEv?.attachments[0]?.capturedAt ?? comp.attachments[0]?.capturedAt ?? comp.createdAt}
              alt="Before repair"
              className="aspect-[4/3] w-full"
            />
            <figcaption className="px-3.5 py-2 text-sm font-bold text-[#475569]">
              {t('verify.before', 'Before')}
            </figcaption>
          </figure>
          <figure className="overflow-hidden rounded-2xl border-2 border-[#176B43] bg-[#E8F5ED]">
            <TimestampedPhoto
              attachment={afterEv?.attachments[0]}
              src={afterImg}
              timestamp={afterEv?.attachments[0]?.capturedAt ?? afterEv?.submittedAt}
              alt="After repair"
              className="aspect-[4/3] w-full"
            />
            <figcaption className="flex items-center justify-between px-3.5 py-2 text-sm font-bold text-[#0E4F32]">
              <span>{t('verify.after', 'After')}</span>
              {afterEv && <span className="text-[11px] font-medium">{formatDateTime(afterEv.submittedAt)}</span>}
            </figcaption>
          </figure>
        </div>

        {afterEv && (
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F7F9F8] p-4 text-sm">
            <p className="text-xs font-bold uppercase tracking-wide text-[#64748B]">
              {t('verify.officerNote', 'Officer Resolution Note')} — {afterEv.submittedByName}
            </p>
            <p className="mt-1 text-[#172033]">{afterEv.notes}</p>
          </div>
        )}

        {/* Two Large Primary Action Buttons */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              setChoice('solved');
              setError(null);
            }}
            className={`flex min-h-[72px] items-center justify-center gap-3 rounded-2xl px-6 py-4 text-xl font-extrabold transition ${
              choice === 'solved'
                ? 'bg-[#0E4F32] text-white ring-4 ring-[#176B43]/30'
                : 'bg-[#176B43] text-white hover:bg-[#0E4F32]'
            }`}
          >
            <Check className="h-7 w-7" strokeWidth={3} />
            {t('verify.solved', 'Solved')}
          </button>
          <button
            type="button"
            onClick={() => {
              setChoice('not_solved');
              setError(null);
            }}
            className={`flex min-h-[72px] items-center justify-center gap-3 rounded-2xl border-2 px-6 py-4 text-xl font-extrabold transition ${
              choice === 'not_solved'
                ? 'border-[#DC2626] bg-[#DC2626] text-white ring-4 ring-red-200'
                : 'border-[#DC2626] bg-white text-[#DC2626] hover:bg-red-50'
            }`}
          >
            <X className="h-7 w-7" strokeWidth={3} />
            {t('verify.notSolved', 'Not Solved')}
          </button>
        </div>

        {/* Conditional Follow-up Panel */}
        {choice === 'solved' && (
          <div className="rounded-2xl border border-emerald-200 bg-[#E8F5ED]/60 p-5 space-y-4">
            <div>
              <p className="text-sm font-bold text-[#0E4F32]">{t('verify.ratingPrompt', 'How satisfied are you with the resolution? (Optional)')}</p>
              <div className="mt-2 flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-label={`Rate ${n} out of 5`}
                    onClick={() => setRating(n)}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white border border-emerald-200"
                  >
                    <Star className={`h-6 w-6 ${n <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
                  </button>
                ))}
              </div>
            </div>
            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t('verify.feedbackPlaceholder', 'Share your feedback...')}
              className="w-full rounded-xl border border-[#CBD5E1] bg-white p-3 text-sm focus:border-[#176B43] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleSubmit}
              className="inline-flex min-h-[50px] w-full items-center justify-center rounded-2xl bg-[#176B43] px-6 py-3 text-base font-bold text-white hover:bg-[#0E4F32]"
            >
              {t('verify.confirmClose', 'Confirm & Close Complaint')}
            </button>
          </div>
        )}

        {choice === 'not_solved' && (
          <div className="rounded-2xl border border-red-200 bg-red-50/70 p-5 space-y-4">
            <div>
              <label htmlFor="reopen-reason" className="block text-sm font-bold text-[#DC2626]">
                {t('verify.reopenReasonLabel', 'Why is the problem not solved?')} *
              </label>
              <textarea
                id="reopen-reason"
                rows={3}
                value={reopenReason}
                onChange={(e) => {
                  setReopenReason(e.target.value);
                  setError(null);
                }}
                placeholder="Example: Water is still leaking / only part of the drain was cleared..."
                className="mt-1.5 w-full rounded-xl border border-red-200 bg-white p-3 text-sm focus:border-[#DC2626] focus:outline-none"
              />
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-[#172033]">
              <Upload className="h-4 w-4 text-[#DC2626]" />
              Attach New Photo (Optional)
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => handleReopenFile(e.target.files)} />
            </label>
            {reopenPhotos.length > 0 && <p className="text-xs font-semibold text-[#176B43]">Photo attached ({reopenPhotos[0].name})</p>}
            <p className="text-xs text-[#64748B]">Previous resolution evidence will be preserved for supervisor audit.</p>
            {error && <p role="alert" className="text-sm font-bold text-[#DC2626]">{error}</p>}
            <button
              type="button"
              onClick={handleSubmit}
              className="inline-flex min-h-[50px] w-full items-center justify-center rounded-2xl bg-[#DC2626] px-6 py-3 text-base font-bold text-white hover:bg-red-700"
            >
              {t('verify.reopenSubmit', 'Reopen Complaint')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
