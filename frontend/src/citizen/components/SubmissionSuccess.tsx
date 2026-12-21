import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, Printer } from 'lucide-react';
import type { Complaint } from '@/types';
import { CATEGORY_MAP } from '@/demo/departments';
import { formatDateTime } from '@/utils/format';

export function SubmissionSuccess({ complaint }: { complaint: Complaint }) {
  const { t } = useTranslation();
  const cat = CATEGORY_MAP[complaint.category];
  const loc = [
    complaint.location.houseNumber,
    complaint.location.street,
    complaint.location.locality,
    complaint.location.villageOrWard,
    complaint.location.district,
    complaint.location.state,
    complaint.location.pinCode,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="mx-auto max-w-3xl space-y-4 print-card">
      {/* Upper Container: Confirmation & Tracking ID */}
      <div className="rounded-3xl border border-emerald-200 bg-white p-6 text-center shadow-card sm:p-8">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#E8F5ED] text-[#176B43]">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-extrabold text-[#172033] sm:text-3xl">
          {t('submit.successTitle', 'Complaint Registered!')}
        </h1>
        <p className="mt-1.5 text-sm text-[#64748B]">
          {t('submit.successSubtitle', 'Your complaint has been saved locally in this prototype. Use the ID below to track progress.')}
        </p>

        <div className="mt-5 inline-block rounded-2xl border-2 border-[#176B43]/30 bg-[#E8F5ED] px-8 py-3.5">
          <span className="block text-[11px] font-bold uppercase tracking-wide text-[#0E4F32]">
            {t('submit.trackingId', 'Complaint ID')}
          </span>
          <span className="text-3xl font-extrabold tracking-tight text-[#0E4F32]">
            {complaint.id}
          </span>
        </div>
      </div>

      {/* Equal-Width Row Containers Below */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-card">
          <span className="block text-[11px] font-bold uppercase tracking-wide text-[#64748B]">
            {t('track.submittedOn', 'Submitted on')}
          </span>
          <p className="mt-1 text-sm font-bold text-[#172033]">{formatDateTime(complaint.createdAt)}</p>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-card">
          <span className="block text-[11px] font-bold uppercase tracking-wide text-[#64748B]">
            {t('text.categoryLabel', 'Category')}
          </span>
          <p className="mt-1 text-sm font-bold text-[#172033]">{t(cat.labelKey, cat.defaultLabel)}</p>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-card">
          <span className="block text-[11px] font-bold uppercase tracking-wide text-[#64748B]">
            {t('track.location', 'Reported Location')}
          </span>
          <p className="mt-1 text-sm font-semibold text-[#172033]">{loc || '—'}</p>
        </div>
      </div>

      {/* Actions */}
      <div className="no-print flex flex-col gap-3 pt-1 sm:flex-row">
        <Link
          to={`/citizen/track/${complaint.id}`}
          className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-2xl bg-[#176B43] px-6 py-3 text-sm font-bold text-white hover:bg-[#0E4F32]"
        >
          {t('submit.trackNow', 'Track Complaint')}
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-[#CBD5E1] bg-white px-5 py-3 text-sm font-bold text-[#172033] hover:bg-[#F7F9F8]"
        >
          <Printer className="h-4 w-4" />
          {t('submit.printAck', 'Print Acknowledgement')}
        </button>
      </div>
      <div className="no-print text-center">
        <Link to="/citizen" className="text-sm font-semibold text-[#176B43] hover:underline">
          {t('submit.backHome', 'Return Home')}
        </Link>
      </div>
    </div>
  );
}
