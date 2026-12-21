import { useState } from 'react';
import { Camera, Check, LogOut, ShieldCheck } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { processImageFile } from '@/utils/file';
import type { OfficerUser } from '@/types';

export function OfficerProfilePage() {
  const officer = useAppStore((s) => s.getCurrentUser()) as OfficerUser | null;
  const departments = useAppStore((s) => s.departments);
  const updateOfficer = useAppStore((s) => s.updateOfficer);
  const startLogout = useAppStore((s) => s.startLogout);
  const dept = departments.find((d) => d.id === officer?.departmentId);

  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(officer?.fullName ?? '');
  const [designation, setDesignation] = useState(officer?.designation ?? '');
  const [mobile, setMobile] = useState(officer?.mobile ?? '');
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(officer?.avatarUrl);
  const [saved, setSaved] = useState(false);

  const handlePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const { attachment } = await processImageFile(file);
    if (attachment?.url) setAvatarUrl(attachment.url);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!officer) return;
    updateOfficer(officer.id, {
      fullName: fullName.trim() || officer.fullName,
      designation: designation.trim() || officer.designation,
      mobile: mobile.trim() || undefined,
      avatarUrl,
    });
    setSaved(true);
    setEditing(false);
    window.setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="w-full max-w-3xl space-y-5">
      <div className="space-y-5 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <label
              title="Click to change profile photo"
              className="group relative flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-[#0E4F32] text-2xl font-extrabold text-white ring-2 ring-[#E8F5ED]"
            >
              {avatarUrl ? (
                <img src={avatarUrl} alt={officer?.fullName} className="h-full w-full object-cover" />
              ) : (
                officer?.fullName.slice(0, 1) ?? 'O'
              )}
              <span className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition group-hover:opacity-100">
                <Camera className="h-5 w-5 text-white" />
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file || !officer) return;
                  const { attachment } = await processImageFile(file);
                  if (attachment?.url) {
                    setAvatarUrl(attachment.url);
                    updateOfficer(officer.id, { avatarUrl: attachment.url });
                    setSaved(true);
                    window.setTimeout(() => setSaved(false), 2000);
                  }
                }}
                className="sr-only"
              />
            </label>
            <div>
              <h2 className="text-xl font-extrabold text-[#172033]">{officer?.fullName}</h2>
              <p className="text-sm text-[#64748B]">{officer?.designation}</p>
              <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#E8F5ED] px-2.5 py-0.5 text-xs font-bold text-[#0E4F32]">
                <ShieldCheck className="h-3.5 w-3.5" /> {officer?.employeeCode}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="rounded-xl border border-[#CBD5E1] px-4 py-2 text-xs font-bold text-[#172033] hover:border-[#176B43]"
          >
            {editing ? 'Cancel' : 'Edit Profile'}
          </button>
        </div>

        {saved && (
          <p className="inline-flex items-center gap-1.5 rounded-xl bg-[#E8F5ED] px-3 py-2 text-xs font-bold text-[#0E4F32]">
            <Check className="h-4 w-4" /> Profile updated successfully.
          </p>
        )}

        {editing ? (
          <form onSubmit={handleSave} className="space-y-4 border-t border-[#E2E8F0] pt-4">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#CBD5E1] px-3.5 py-2 text-xs font-bold text-[#172033] hover:bg-[#F7F9F8]">
              <Camera className="h-4 w-4 text-[#176B43]" />
              <span>Change Profile Photo</span>
              <input type="file" accept="image/*" onChange={handlePhoto} className="sr-only" />
            </label>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-xs font-bold text-[#172033]">
                Full Name
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm"
                  required
                />
              </label>
              <label className="block text-xs font-bold text-[#172033]">
                Designation
                <input
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm"
                />
              </label>
              <label className="block text-xs font-bold text-[#172033]">
                Mobile Number
                <input
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="Optional"
                  className="mt-1 h-11 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm"
                />
              </label>
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#176B43] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0E4F32]"
            >
              Save Changes
            </button>
          </form>
        ) : (
          <dl className="grid grid-cols-1 gap-3 border-t border-[#E2E8F0] pt-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-[#64748B]">Department</dt>
              <dd className="font-bold text-[#172033]">{dept?.name}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B]">Email</dt>
              <dd className="font-semibold text-[#172033]">{officer?.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B]">Mobile Number</dt>
              <dd className="font-semibold text-[#172033]">{officer?.mobile || 'Not set'}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-[#64748B]">Jurisdiction Districts</dt>
              <dd className="mt-1 flex flex-wrap gap-1.5">
                {officer?.jurisdictionDistricts.map((d) => (
                  <span key={d} className="rounded-lg bg-[#F1F5F3] px-2.5 py-1 text-xs font-semibold text-[#334155]">
                    {d}
                  </span>
                ))}
              </dd>
            </div>
          </dl>
        )}

        <div className="border-t border-[#E2E8F0] pt-4">
          <button
            type="button"
            onClick={() => startLogout('/officer/login')}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-5 py-2 text-sm font-bold text-[#DC2626] hover:bg-red-100"
          >
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
      </div>
    </div>
  );
}
