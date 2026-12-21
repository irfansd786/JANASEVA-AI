import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Plus,
  Send,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { CATEGORY_MAP } from '@/demo/departments';
import { IncidentMap } from '@/shared/IncidentMap';
import { PriorityBadge, StatusBadge } from '@/shared/StatusBadge';
import { TimestampedPhoto } from '@/shared/TimestampedPhoto';
import { Modal } from '@/shared/Modal';
import { speakText } from '@/accessibility/speech';
import { processImageFile } from '@/utils/file';
import { formatDateTime } from '@/utils/format';
import type { MediaAttachment, OfficerUser } from '@/types';

export function IncidentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const officer = useAppStore((s) => s.getCurrentUser()) as OfficerUser | null;
  const complaints = useAppStore((s) => s.complaints);
  const departments = useAppStore((s) => s.departments);
  const officers = useAppStore((s) => s.officers);
  const incidents = useAppStore((s) => s.incidents);
  const tasks = useAppStore((s) => s.tasks);
  const evidence = useAppStore((s) => s.evidence);
  const updateStatus = useAppStore((s) => s.updateComplaintStatus);
  const recordInvestigationAction = useAppStore((s) => s.recordInvestigationAction);
  const createTask = useAppStore((s) => s.createDepartmentTask);
  const updateTaskStatus = useAppStore((s) => s.updateTaskStatus);
  const submitEvidence = useAppStore((s) => s.submitResolutionEvidence);
  const requestTransfer = useAppStore((s) => s.requestTransfer);

  const comp = complaints.find((c) => c.id === id);
  const [publicNote, setPublicNote] = useState('');
  const [internalNote, setInternalNote] = useState('');
  const [evModal, setEvModal] = useState(false);
  const [evNote, setEvNote] = useState('');
  const [evFiles, setEvFiles] = useState<MediaAttachment[]>([]);
  const [checklist, setChecklist] = useState({
    areaInspected: true,
    issueResolved: true,
    debrisCleared: true,
    afterPhotoCaptured: true,
  });
  const [evWarning, setEvWarning] = useState<string | null>(null);
  const [taskModal, setTaskModal] = useState(false);
  const [taskDeptId, setTaskDeptId] = useState('dept-sanitation');
  const [taskTitle, setTaskTitle] = useState('');
  const [transferModal, setTransferModal] = useState(false);
  const [transferDept, setTransferDept] = useState('dept-roads');
  const [transferReason, setTransferReason] = useState('');

  if (!comp) {
    return (
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center">
        <p className="font-bold text-[#172033]">Complaint not found.</p>
        <Link to="/officer/complaints" className="mt-3 inline-block text-sm font-bold text-[#176B43]">Back to Queue</Link>
      </div>
    );
  }

  const incident = comp.incidentId ? incidents.find((i) => i.id === comp.incidentId) : undefined;
  const linkedTasks = tasks.filter((t) => t.complaintId === comp.id);
  const mandatoryIncomplete = linkedTasks.some((t) => t.mandatory && t.status !== 'COMPLETED');
  const compEvidence = evidence.filter((e) => e.complaintId === comp.id);
  const rawBeforePhotos = comp.attachments.filter((a) => a.kind === 'photo' || a.kind === 'video');
  const beforePhotos: MediaAttachment[] =
    rawBeforePhotos.length > 0
      ? rawBeforePhotos
      : [
          {
            id: `BEFORE-FALLBACK-${comp.id}`,
            name: `${comp.category}-before.jpg`,
            mimeType: 'image/jpeg',
            sizeBytes: 64000,
            url: CATEGORY_MAP[comp.category].image,
            fingerprint: `fp-before-fallback-${comp.id}`,
            capturedAt: comp.createdAt,
            persisted: true,
            isDemoAsset: true,
            kind: 'photo',
          },
        ];
  const afterEvidence = compEvidence.find((e) => e.type === 'officer_after' && e.attachments[0]);
  const showAfterComparison = comp.status === 'RESOLVED' || comp.status === 'AWAITING_VERIFICATION' || Boolean(afterEvidence);
  const uploadedAfter = afterEvidence?.attachments[0];
  const sectorAfterUrl = CATEGORY_MAP[comp.category].afterImage || CATEGORY_MAP[comp.category].image;
  const resolvedAfterAttachment: MediaAttachment | null =
    uploadedAfter && !uploadedAfter.isDemoAsset
      ? uploadedAfter
      : showAfterComparison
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

  const handleEvFiles = async (files: FileList | null) => {
    if (!files) return;
    const next = [...evFiles];
    for (const f of Array.from(files).slice(0, 2)) {
      const { attachment } = await processImageFile(f);
      if (attachment) next.push(attachment);
    }
    setEvFiles(next);
  };

  const handleSubmitEvidence = (e: React.FormEvent) => {
    e.preventDefault();
    const record = submitEvidence({
      complaintId: comp.id,
      notes: evNote.trim() || 'Repair work completed and photographed for citizen verification.',
      attachments: evFiles,
      checklist,
    });
    if (record.verificationChecks.hasDuplicateFingerprint) {
      setEvWarning(record.verificationChecks.simulatedVisualNote);
    } else {
      setEvWarning(null);
      setEvModal(false);
      setEvNote('');
      setEvFiles([]);
    }
  };

  const handleUseDemoAfterPhoto = () => {
    const afterUrl = CATEGORY_MAP[comp.category].afterImage || '/images/resolutions/drainage-after.jpg';
    setEvFiles([
      {
        id: `MED-DEMO-${Date.now()}`,
        name: `${comp.category}-after-demo.jpg`,
        mimeType: 'image/jpeg',
        sizeBytes: 86000,
        url: afterUrl,
        fingerprint: `fp-fresh-${comp.id}-${Date.now()}`,
        capturedAt: new Date().toISOString(),
        persisted: true,
        isDemoAsset: true,
        kind: 'photo',
      },
    ]);
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    const targetOfficer = officers.find((o) => o.active && o.departmentId === taskDeptId);
    createTask({
      complaintId: comp.id,
      departmentId: taskDeptId,
      assignedOfficerId: targetOfficer?.id,
      title: taskTitle.trim(),
      description: `Coordinated task from ${comp.id} (${comp.location.villageOrWard})`,
      mandatory: true,
      deadline: new Date(Date.now() + 2 * 86400000).toISOString(),
    });
    setTaskTitle('');
    setTaskModal(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/officer/complaints')}
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-bold text-[#176B43] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Assigned Complaints
        </button>
        <div className="flex flex-wrap gap-2">
          {comp.status === 'ASSIGNED' && (
            <button
              type="button"
              onClick={() => updateStatus(comp.id, 'IN_PROGRESS', 'Officer accepted assignment and began work.')}
              className="rounded-xl bg-[#E8F5ED] px-4 py-2 text-xs font-bold text-[#0E4F32] hover:bg-[#d5ecdf]"
            >
              Start Work
            </button>
          )}
          <button
            type="button"
            onClick={() => setTransferModal(true)}
            className="rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-bold text-[#172033] hover:bg-[#F7F9F8]"
          >
            Request Transfer
          </button>
          <button
            type="button"
            disabled={mandatoryIncomplete}
            title={mandatoryIncomplete ? 'Complete all mandatory department tasks first' : 'Upload repair evidence'}
            onClick={() => setEvModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#176B43] px-4 py-2 text-xs font-bold text-white hover:bg-[#0E4F32] disabled:opacity-45"
          >
            <Camera className="h-4 w-4" /> Submit Resolution Evidence
          </button>
        </div>
      </div>

      {mandatoryIncomplete && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          All mandatory multi-department tasks must be marked COMPLETED before submitting final resolution evidence.
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left column */}
        <div className="space-y-5 lg:col-span-8">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-extrabold text-[#176B43]">{comp.id}</span>
                  <StatusBadge status={comp.status} />
                  <PriorityBadge priority={comp.priority} />
                  {incident && (
                    <span className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-xs font-bold text-[#2563EB]">
                      {incident.id} ({incident.linkedComplaintIds.length} linked reports)
                    </span>
                  )}
                </div>
                <h1 className="mt-2 text-xl font-extrabold text-[#172033]">{comp.title}</h1>
                <p className="text-xs text-[#64748B]">
                  Citizen: {comp.citizenName} ({comp.citizenMobileMasked}) · Submitted {formatDateTime(comp.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => speakText(comp.description, comp.originalLanguage)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#E8F5ED] px-3 py-2 text-xs font-bold text-[#0E4F32]"
              >
                <Volume2 className="h-4 w-4" /> Listen Original
              </button>
            </div>

            <div className="rounded-xl bg-[#F7F9F8] p-4 space-y-2 text-sm">
              <p className="text-[#172033] font-medium">{comp.description}</p>
              {comp.translatedText && (
                <p className="border-t border-[#E2E8F0] pt-2 text-xs text-[#475569]">
                  <strong>English Preview (Demo):</strong> {comp.translatedText}
                </p>
              )}
            </div>

            {(beforePhotos.length > 0 || resolvedAfterAttachment) && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {beforePhotos.map((att, idx) => (
                  <figure
                    key={att.id}
                    className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]"
                  >
                    <TimestampedPhoto
                      attachment={att}
                      alt={`Before: ${att.name}`}
                      className="aspect-[16/10] w-full"
                    />
                    <figcaption className="flex items-center justify-between px-3 py-1.5 text-[11px] font-bold text-[#475569]">
                      <span>{showAfterComparison && idx === 0 ? 'Before (Citizen Photo)' : 'Citizen Photo'}</span>
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] text-amber-800">Before</span>
                    </figcaption>
                  </figure>
                ))}
                {resolvedAfterAttachment && (
                  <figure className="overflow-hidden rounded-xl border-2 border-[#176B43]/60 bg-[#E8F5ED]/40">
                    <TimestampedPhoto
                      attachment={resolvedAfterAttachment}
                      timestamp={resolvedAfterAttachment.capturedAt || afterEvidence?.submittedAt || comp.resolvedAt || comp.updatedAt}
                      alt={`After resolution: ${comp.title}`}
                      className="aspect-[16/10] w-full"
                    />
                    <figcaption className="flex items-center justify-between px-3 py-1.5 text-[11px] font-bold text-[#0E4F32]">
                      <span>After (Government Work Done)</span>
                      <span className="rounded-full bg-[#176B43] px-2 py-0.5 text-[10px] text-white">After</span>
                    </figcaption>
                  </figure>
                )}
              </div>
            )}

            <IncidentMap complaints={[comp]} selectedCenter={{ lat: comp.location.lat, lng: comp.location.lng }} heightClass="h-[260px]" />

            {(comp.category === 'public_service_accountability' || comp.category === 'education_welfare') && (
              <div className="rounded-xl border border-[#176B43]/30 bg-[#E8F5ED]/45 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold text-[#0E4F32]">
                    Higher Authority Investigation Workflow
                  </h2>
                  {comp.confidentialIdentity && (
                    <span className="rounded-full bg-[#0E4F32] px-2 py-0.5 text-[10px] font-bold text-white">
                      Confidential Reporter
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#475569]">
                  Reported offices/institutions cannot independently investigate or close their own accountability cases.
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { key: 'acknowledge', label: 'Acknowledge Complaint' },
                    { key: 'start_investigation', label: 'Start Investigation' },
                    { key: 'request_info', label: 'Request Additional Info' },
                    { key: 'record_findings', label: 'Record Findings' },
                    { key: 'assign_corrective_action', label: 'Assign Corrective Action' },
                    { key: 'progress_note', label: 'Update Progress' },
                  ].map((act) => (
                    <button
                      key={act.key}
                      type="button"
                      onClick={() => {
                        const note = window.prompt(`${act.label} — enter brief note (optional):`) ?? '';
                        recordInvestigationAction(
                          comp.id,
                          act.key as 'acknowledge' | 'start_investigation' | 'request_info' | 'record_findings' | 'assign_corrective_action' | 'progress_note',
                          note,
                        );
                      }}
                      className="rounded-lg border border-[#176B43]/40 bg-white px-3 py-1.5 text-[11px] font-bold text-[#0E4F32] hover:bg-[#176B43] hover:text-white transition"
                    >
                      {act.label}
                    </button>
                  ))}
                </div>
                {comp.investigation && comp.investigation.progressNotes.length > 0 && (
                  <div className="space-y-1.5 border-t border-[#176B43]/20 pt-2 text-[11px]">
                    {comp.investigation.progressNotes.slice(0, 4).map((n, i) => (
                      <div key={i} className="rounded-lg bg-white px-3 py-1.5 text-[#172033]">
                        <strong>{n.actorName}:</strong> {n.text}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right column: AI Summary + Separate Notes */}
        <div className="space-y-5 lg:col-span-4">
          <div className="rounded-2xl border border-emerald-200 bg-[#E8F5ED]/65 p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#0E4F32]">
              <Sparkles className="h-4 w-4" /> AI Analysis (Simulated Demo)
            </div>
            <p className="text-xs leading-relaxed text-[#172033]">{comp.aiAnalysis.summary}</p>
            <div className="text-xs">
              <p className="font-bold text-[#0E4F32]">Priority Score: {comp.aiAnalysis.priorityScore}/100</p>
              <ul className="mt-1 list-disc pl-4 space-y-0.5 text-[#334155]">
                {comp.aiAnalysis.priorityExplanation.map((r, i) => <li key={i}>{r}</li>)}
              </ul>
            </div>
            {comp.aiAnalysis.preventiveTip && (
              <div className="rounded-xl bg-white/80 p-3 text-xs text-[#0E4F32]">
                <strong>Preventive Tip:</strong> {comp.aiAnalysis.preventiveTip}
              </div>
            )}
          </div>

          {/* Citizen-facing update */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card space-y-3">
            <h3 className="text-sm font-extrabold text-[#172033]">Citizen-Facing Update</h3>
            <textarea
              rows={2}
              value={publicNote}
              onChange={(e) => setPublicNote(e.target.value)}
              placeholder="Visible to citizen on tracker..."
              className="w-full rounded-xl border border-[#CBD5E1] p-2.5 text-xs focus:border-[#176B43] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                if (!publicNote.trim()) return;
                updateStatus(comp.id, comp.status, publicNote.trim(), false);
                setPublicNote('');
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#176B43] py-2 text-xs font-bold text-white hover:bg-[#0E4F32]"
            >
              <Send className="h-3.5 w-3.5" /> Send Citizen Update
            </button>
          </div>

          {/* Internal officer-only note */}
          <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-amber-950">Internal Department Note</h3>
            <textarea
              rows={2}
              value={internalNote}
              onChange={(e) => setInternalNote(e.target.value)}
              placeholder="Private note hidden from citizen..."
              className="w-full rounded-xl border border-amber-200 bg-white p-2.5 text-xs focus:border-amber-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                if (!internalNote.trim()) return;
                updateStatus(comp.id, comp.status, internalNote.trim(), true);
                setInternalNote('');
              }}
              className="w-full rounded-xl bg-amber-700 py-2 text-xs font-bold text-white hover:bg-amber-800"
            >
              Save Internal Note
            </button>
          </div>
        </div>
      </div>

      {/* Side-by-side full-width row: Multi-Department Tasks & Full Timeline */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Multi-department tasks */}
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-[#172033]">Multi-Department Tasks ({linkedTasks.length})</h2>
            <button
              type="button"
              onClick={() => setTaskModal(true)}
              className="inline-flex items-center gap-1 rounded-xl bg-[#E8F5ED] px-3 py-1.5 text-xs font-bold text-[#0E4F32] hover:bg-[#d5ecdf]"
            >
              <Plus className="h-3.5 w-3.5" /> Add Task
            </button>
          </div>
          {linkedTasks.length === 0 ? (
            <div className="flex min-h-[120px] items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-4 py-6 text-center text-sm text-[#64748B]">
              No cross-department tasks created yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {linkedTasks.map((tk) => {
                const d = departments.find((x) => x.id === tk.departmentId);
                return (
                  <div key={tk.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] p-3">
                    <div>
                      <p className="text-sm font-bold text-[#172033]">{tk.title}</p>
                      <p className="text-xs text-[#64748B]">{d?.name ?? tk.departmentId} · {tk.mandatory ? 'Mandatory' : 'Optional'}</p>
                    </div>
                    <select
                      value={tk.status}
                      aria-label={`Status for ${tk.title}`}
                      onChange={(e) => updateTaskStatus(tk.id, e.target.value as typeof tk.status, `Updated by ${officer?.fullName ?? 'officer'}`)}
                      className="h-9 rounded-lg border border-[#CBD5E1] bg-white px-2.5 text-xs font-bold"
                    >
                      <option value="PENDING">Pending</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="COMPLETED">Completed</option>
                      <option value="BLOCKED">Blocked</option>
                    </select>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Full Timeline */}
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card space-y-4">
          <h2 className="text-base font-extrabold text-[#172033]">Full Timeline</h2>
          <ol className="relative space-y-4 border-l-2 border-[#D1E7DA] pl-5 ml-1.5">
            {[...comp.statusHistory].reverse().slice(0, 8).map((h, idx) => (
              <li key={h.id} className="relative text-xs">
                <span
                  aria-hidden="true"
                  className={`absolute -left-[27px] top-1 h-2.5 w-2.5 rounded-full ring-4 ring-white ${
                    idx === 0 ? 'bg-[#176B43]' : h.internalOnly ? 'bg-amber-600' : 'bg-[#86BFA0]'
                  }`}
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#172033]">
                    {h.actorName}{' '}
                    {h.internalOnly && (
                      <span className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        Internal
                      </span>
                    )}
                  </span>
                  <span className="text-[11px] font-medium text-[#94A3B8]">{formatDateTime(h.createdAt)}</span>
                </div>
                <p className="mt-0.5 text-[#475569] leading-relaxed">{h.message}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* Submit Evidence Modal */}
      <Modal open={evModal} onClose={() => setEvModal(false)} title="Submit Resolution Evidence">
        <form onSubmit={handleSubmitEvidence} className="space-y-4">
          <p className="text-xs text-[#64748B]">
            Submitting sends a verification request to the citizen. Officers cannot directly mark unresolved complaints as citizen-verified.
          </p>
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs font-bold">
              <Camera className="h-4 w-4 text-[#176B43]" /> Upload Photo
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => handleEvFiles(e.target.files)} />
            </label>
            <button
              type="button"
              onClick={handleUseDemoAfterPhoto}
              className="rounded-xl bg-[#E8F5ED] px-3 py-2 text-xs font-bold text-[#0E4F32]"
            >
              Use Demo After Photo
            </button>
          </div>
          {evFiles.length > 0 && (
            <img src={evFiles[0].url} alt="Repair preview" className="h-36 w-full rounded-xl object-cover border border-[#E2E8F0]" />
          )}
          <div className="grid grid-cols-2 gap-2 text-xs">
            {(
              [
                ['areaInspected', 'Area inspected'],
                ['issueResolved', 'Issue repaired'],
                ['debrisCleared', 'Debris cleared'],
                ['afterPhotoCaptured', 'After photo captured'],
              ] as const
            ).map(([k, lbl]) => (
              <label key={k} className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] p-2">
                <input
                  type="checkbox"
                  checked={checklist[k]}
                  onChange={(e) => setChecklist((c) => ({ ...c, [k]: e.target.checked }))}
                  className="accent-[#176B43]"
                />
                <span>{lbl}</span>
              </label>
            ))}
          </div>
          <textarea
            rows={3}
            value={evNote}
            onChange={(e) => setEvNote(e.target.value)}
            placeholder="Describe repair work completed..."
            className="w-full rounded-xl border border-[#CBD5E1] p-3 text-sm"
          />
          {evWarning && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-[#DC2626]">{evWarning}</div>
          )}
          <button
            type="submit"
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#176B43] text-sm font-bold text-white hover:bg-[#0E4F32]"
          >
            <CheckCircle2 className="h-4 w-4" /> Send for Citizen Verification
          </button>
        </form>
      </Modal>

      {/* Add Task Modal */}
      <Modal open={taskModal} onClose={() => setTaskModal(false)} title="Create Department Task">
        <form onSubmit={handleCreateTask} className="space-y-4">
          <select
            value={taskDeptId}
            onChange={(e) => setTaskDeptId(e.target.value)}
            className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm"
          >
            {departments.filter((d) => d.active).map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
          <input
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            placeholder="e.g. Repair eroded road shoulder beside drain"
            className="h-11 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm"
          />
          <button type="submit" className="w-full rounded-xl bg-[#176B43] py-2.5 text-sm font-bold text-white">
            Create Task
          </button>
        </form>
      </Modal>

      {/* Request Transfer Modal */}
      <Modal open={transferModal} onClose={() => setTransferModal(false)} title="Request Department Transfer">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!transferReason.trim()) return;
            requestTransfer(comp.id, transferDept, transferReason.trim());
            setTransferModal(false);
            setTransferReason('');
          }}
          className="space-y-4"
        >
          <select
            value={transferDept}
            onChange={(e) => setTransferDept(e.target.value)}
            className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm"
          >
            {departments.filter((d) => d.id !== comp.departmentId).map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
          <textarea
            rows={3}
            value={transferReason}
            onChange={(e) => setTransferReason(e.target.value)}
            placeholder="Reason for transfer..."
            className="w-full rounded-xl border border-[#CBD5E1] p-3 text-sm"
          />
          <button type="submit" className="w-full rounded-xl bg-[#176B43] py-2.5 text-sm font-bold text-white">
            Submit Transfer Request
          </button>
        </form>
      </Modal>
    </div>
  );
}
