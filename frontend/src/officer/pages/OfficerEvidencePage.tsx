import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { formatDateTime } from '@/utils/format';

export function OfficerEvidencePage() {
  const evidence = useAppStore((s) => s.evidence);
  const afterEvidence = evidence.filter((e) => e.type === 'officer_after');

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[#172033]">Resolution Evidence</h1>
        <p className="text-sm text-[#64748B]">Submitted after-repair photographs with browser-side duplicate fingerprint checks.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {afterEvidence.map((ev) => {
          const flagged = ev.verificationChecks.hasDuplicateFingerprint || ev.verificationChecks.flaggedByAdmin;
          return (
            <div key={ev.id} className={`overflow-hidden rounded-2xl border bg-white shadow-card ${flagged ? 'border-red-300' : 'border-[#E2E8F0]'}`}>
              {ev.attachments[0]?.url && (
                <img src={ev.attachments[0].url} alt={ev.notes} className="aspect-[16/10] w-full object-cover" />
              )}
              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <Link to={`/officer/complaints/${ev.complaintId}`} className="font-extrabold text-[#176B43] hover:underline">
                    {ev.complaintId}
                  </Link>
                  <span className="text-[#64748B]">{formatDateTime(ev.submittedAt)}</span>
                </div>
                <p className="text-sm text-[#172033]">{ev.notes}</p>
                <div className={`flex items-start gap-1.5 rounded-xl p-2.5 text-[11px] font-semibold ${flagged ? 'bg-red-50 text-[#DC2626]' : 'bg-[#E8F5ED] text-[#0E4F32]'}`}>
                  {flagged ? <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" /> : <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5" />}
                  <span>{ev.verificationChecks.simulatedVisualNote}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
