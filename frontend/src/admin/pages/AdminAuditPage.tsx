import { useState } from 'react';
import { Camera, Check, RotateCcw } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { Modal } from '@/shared/Modal';
import { processImageFile } from '@/utils/file';
import { formatDateTime } from '@/utils/format';
import type { AdminUser } from '@/types';

export function AdminAuditPage() {
  const auditLogs = useAppStore((s) => s.auditLogs);
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[#172033]">Audit Logs</h1>
        <p className="text-sm text-[#64748B]">Read-only chronological trail of system, citizen, officer, and admin actions.</p>
      </div>
      <div className="rounded-2xl border border-[#E2E8F0] bg-white shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead className="border-b border-[#E2E8F0] bg-[#F7F9F8] uppercase text-[#64748B]">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Affected ID</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F3]">
              {auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-[#F7F9F8]">
                  <td className="px-4 py-3 whitespace-nowrap text-[#64748B]">{formatDateTime(log.createdAt)}</td>
                  <td className="px-4 py-3 font-semibold text-[#172033]">{log.actorName} <span className="text-[#64748B]">({log.actorRole})</span></td>
                  <td className="px-4 py-3 font-bold text-[#0E4F32]">{log.action}</td>
                  <td className="px-4 py-3 font-mono text-[#176B43]">{log.entityId}</td>
                  <td className="px-4 py-3 text-[#475569]">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminSettingsPage() {
  const admin = useAppStore((s) => s.getCurrentUser()) as AdminUser | null;
  const updateAdminProfile = useAppStore((s) => s.updateAdminProfile);
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSystemSettings);
  const resetDemoData = useAppStore((s) => s.resetDemoData);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  const [adminName, setAdminName] = useState(admin?.fullName ?? '');
  const [adminDesignation, setAdminDesignation] = useState(admin?.designation ?? '');
  const [adminAvatar, setAdminAvatar] = useState<string | undefined>(admin?.avatarUrl);

  const [dist, setDist] = useState(settings.duplicateDistanceMeters);
  const [sim, setSim] = useState(settings.duplicateSimilarityThreshold);
  const [critThresh, setCritThresh] = useState(settings.priorityThresholds.critical);
  const [critSla, setCritSla] = useState(settings.defaultSlaHours.CRITICAL);

  const colRules = settings.collectiveEscalationRules ?? {
    publicServiceThreshold: 10,
    educationThreshold: 100,
    matchingPeriodDays: 30,
    requireUniqueContributors: true,
    urgentIssueEscalationEnabled: true,
    manualEscalationReviewEnabled: true,
  };
  const [psThreshold, setPsThreshold] = useState(colRules.publicServiceThreshold);
  const [eduThreshold, setEduThreshold] = useState(colRules.educationThreshold);
  const [matchDays, setMatchDays] = useState(colRules.matchingPeriodDays);
  const [requireUnique, setRequireUnique] = useState(colRules.requireUniqueContributors);
  const [urgentEnabled, setUrgentEnabled] = useState(colRules.urgentIssueEscalationEnabled);
  const [manualEnabled, setManualEnabled] = useState(colRules.manualEscalationReviewEnabled);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!admin) return;
    updateAdminProfile(admin.id, {
      fullName: adminName.trim() || admin.fullName,
      designation: adminDesignation.trim() || admin.designation,
      avatarUrl: adminAvatar,
    });
    setProfileSaved(true);
    window.setTimeout(() => setProfileSaved(false), 2500);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      duplicateDistanceMeters: dist,
      duplicateSimilarityThreshold: sim,
      priorityThresholds: { ...settings.priorityThresholds, critical: critThresh },
      defaultSlaHours: { ...settings.defaultSlaHours, CRITICAL: critSla },
      collectiveEscalationRules: {
        publicServiceThreshold: Math.max(1, psThreshold),
        educationThreshold: Math.max(1, eduThreshold),
        matchingPeriodDays: Math.max(1, matchDays),
        requireUniqueContributors: requireUnique,
        urgentIssueEscalationEnabled: urgentEnabled,
        manualEscalationReviewEnabled: manualEnabled,
      },
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="w-full max-w-3xl space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[#172033]">Settings &amp; Profile</h1>
        <p className="text-sm text-[#64748B]">Manage your admin profile photo, system thresholds, and demo dataset.</p>
      </div>

      {/* Admin Profile Card */}
      <form onSubmit={handleSaveProfile} className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-card space-y-4">
        <h2 className="text-base font-extrabold text-[#172033]">Admin Profile</h2>
        <div className="flex flex-wrap items-center gap-4">
          <label
            title="Click to upload profile photo"
            className="group relative flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-[#0E4F32] text-2xl font-extrabold text-white ring-2 ring-[#E8F5ED]"
          >
            {adminAvatar ? (
              <img src={adminAvatar} alt={adminName} className="h-full w-full object-cover" />
            ) : (
              admin?.fullName.slice(0, 1) ?? 'A'
            )}
            <span className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition group-hover:opacity-100">
              <Camera className="h-5 w-5 text-white" />
            </span>
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const { attachment } = await processImageFile(file);
                if (attachment?.url) setAdminAvatar(attachment.url);
              }}
              className="sr-only"
            />
          </label>
          <div className="grid flex-1 min-w-[220px] grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-xs font-bold text-[#172033]">
              Full Name
              <input
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm"
                required
              />
            </label>
            <label className="text-xs font-bold text-[#172033]">
              Designation
              <input
                value={adminDesignation}
                onChange={(e) => setAdminDesignation(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm"
              />
            </label>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button type="submit" className="rounded-xl bg-[#176B43] px-5 py-2 text-xs font-bold text-white hover:bg-[#0E4F32]">
            Save Profile
          </button>
          {profileSaved && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#176B43]">
              <Check className="h-3.5 w-3.5" /> Saved!
            </span>
          )}
        </div>
      </form>

      <form onSubmit={handleSave} className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-card space-y-4">
        <h2 className="text-base font-extrabold text-[#172033]">System Configuration</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="text-xs font-bold text-[#172033]">
            Duplicate Proximity (meters)
            <input type="number" min={100} max={10000} value={dist} onChange={(e) => setDist(Number(e.target.value))} className="mt-1 h-11 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm" />
          </label>
          <label className="text-xs font-bold text-[#172033]">
            Duplicate Similarity Threshold (0.1–0.9)
            <input type="number" step="0.05" min={0.1} max={0.95} value={sim} onChange={(e) => setSim(Number(e.target.value))} className="mt-1 h-11 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm" />
          </label>
          <label className="text-xs font-bold text-[#172033]">
            Critical Priority Threshold Score
            <input type="number" min={40} max={95} value={critThresh} onChange={(e) => setCritThresh(Number(e.target.value))} className="mt-1 h-11 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm" />
          </label>
          <label className="text-xs font-bold text-[#172033]">
            Default Critical SLA (hours)
            <input type="number" min={2} max={72} value={critSla} onChange={(e) => setCritSla(Number(e.target.value))} className="mt-1 h-11 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm" />
          </label>
        </div>

        <div className="border-t border-[#E2E8F0] pt-4 space-y-3">
          <h3 className="text-sm font-extrabold text-[#172033]">Collective Escalation Rules</h3>
          <p className="text-[11px] text-[#64748B]">
            Only Super Admin can change system-wide escalation thresholds. Rule-based matching groups reports strictly by office/institution identity within the configured period.
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="text-xs font-bold text-[#172033]">
              Public Service Accountability Threshold
              <input type="number" min={1} max={1000} value={psThreshold} onChange={(e) => setPsThreshold(Number(e.target.value))} className="mt-1 h-11 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm" />
            </label>
            <label className="text-xs font-bold text-[#172033]">
              Education &amp; Student Welfare Threshold
              <input type="number" min={1} max={5000} value={eduThreshold} onChange={(e) => setEduThreshold(Number(e.target.value))} className="mt-1 h-11 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm" />
            </label>
            <label className="text-xs font-bold text-[#172033]">
              Complaint Matching Period (days)
              <input type="number" min={1} max={365} value={matchDays} onChange={(e) => setMatchDays(Number(e.target.value))} className="mt-1 h-11 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm" />
            </label>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 text-xs font-semibold text-[#172033]">
            <label className="flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F7F9F8] px-3 py-2.5">
              <input type="checkbox" checked={requireUnique} onChange={(e) => setRequireUnique(e.target.checked)} className="h-4 w-4 accent-[#176B43]" />
              Unique contributor counting
            </label>
            <label className="flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F7F9F8] px-3 py-2.5">
              <input type="checkbox" checked={urgentEnabled} onChange={(e) => setUrgentEnabled(e.target.checked)} className="h-4 w-4 accent-[#176B43]" />
              Urgent issue escalation
            </label>
            <label className="flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F7F9F8] px-3 py-2.5">
              <input type="checkbox" checked={manualEnabled} onChange={(e) => setManualEnabled(e.target.checked)} className="h-4 w-4 accent-[#176B43]" />
              Manual escalation review
            </label>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button type="submit" className="rounded-xl bg-[#176B43] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0E4F32]">
            Save Configuration
          </button>
          {savedNotice && <span className="text-xs font-bold text-[#176B43]">Saved!</span>}
        </div>
      </form>

      <div className="rounded-2xl border border-red-200 bg-red-50/70 p-5 space-y-3">
        <h2 className="text-sm font-extrabold text-[#DC2626]">Demo Data Management</h2>
        <p className="text-xs text-red-900">
          Resetting restores all 108 seeded Andhra Pradesh complaints, officers, departments, and clears local user modifications.
        </p>
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#DC2626] px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
        >
          <RotateCcw className="h-4 w-4" /> Reset Demonstration Data
        </button>
      </div>

      <Modal open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Confirm Demo Data Reset">
        <p className="text-sm text-[#475569]">Are you sure you want to reset all local complaints, tasks, evidence, and feedback back to the initial competition dataset?</p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setConfirmOpen(false)} className="rounded-xl border border-[#CBD5E1] px-4 py-2 text-sm font-semibold">Cancel</button>
          <button
            type="button"
            onClick={() => {
              resetDemoData();
              setConfirmOpen(false);
            }}
            className="rounded-xl bg-[#DC2626] px-5 py-2 text-sm font-bold text-white"
          >
            Yes, Reset Data
          </button>
        </div>
      </Modal>
    </div>
  );
}
