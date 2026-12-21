import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRightLeft,
  Edit2,
  Eye,
  Plus,
  Power,
  Search,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { DepartmentIcon } from '@/shared/CategoryIcon';
import { Modal } from '@/shared/Modal';
import { cn } from '@/utils/cn';
import type { OfficerUser } from '@/types';

export function AdminDepartmentDetailPage() {
  const { departmentId } = useParams<{ departmentId: string }>();
  const departments = useAppStore((s) => s.departments);
  const officers = useAppStore((s) => s.officers);
  const complaints = useAppStore((s) => s.complaints);
  const updateDepartment = useAppStore((s) => s.updateDepartment);
  const addOfficer = useAppStore((s) => s.addOfficer);
  const updateOfficer = useAppStore((s) => s.updateOfficer);

  const dept = departments.find((d) => d.id === departmentId);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [officerModalOpen, setOfficerModalOpen] = useState(false);
  const [editingOfficer, setEditingOfficer] = useState<OfficerUser | null>(null);
  const [profileOfficer, setProfileOfficer] = useState<OfficerUser | null>(null);
  const [transferOfficer, setTransferOfficer] = useState<OfficerUser | null>(null);
  const [transferDeptId, setTransferDeptId] = useState('');
  const [removeWarning, setRemoveWarning] = useState<string | null>(null);

  // Officer form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [designation, setDesignation] = useState('Field Engineer');
  const [jurisdiction, setJurisdiction] = useState('Guntur, Vijayawada');

  const deptComplaints = useMemo(
    () => complaints.filter((c) => c.departmentId === dept?.id),
    [complaints, dept],
  );

  const deptOfficers = useMemo(
    () => officers.filter((o) => o.departmentId === dept?.id),
    [officers, dept],
  );

  const filteredOfficers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return deptOfficers.filter((o) => {
      if (statusFilter === 'ACTIVE' && !o.active) return false;
      if (statusFilter === 'INACTIVE' && o.active) return false;
      if (q) {
        const hay = `${o.fullName} ${o.employeeCode} ${o.email} ${o.designation}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [deptOfficers, search, statusFilter]);

  if (!dept) {
    return (
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center space-y-3">
        <h2 className="text-lg font-extrabold text-[#172033]">Department not found</h2>
        <Link to="/admin/departments" className="inline-flex items-center gap-1.5 text-sm font-bold text-[#176B43] hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to Departments
        </Link>
      </div>
    );
  }

  const assignedCount = deptComplaints.length;
  const inProgressCount = deptComplaints.filter(
    (c) => c.status === 'IN_PROGRESS' || c.status === 'AWAITING_VERIFICATION',
  ).length;
  const resolvedCount = deptComplaints.filter((c) => c.status === 'RESOLVED').length;
  const overdueCount = deptComplaints.filter((c) => c.isOverdue && c.status !== 'RESOLVED').length;
  const activeOfficersCount = deptOfficers.filter((o) => o.active).length;

  const openAddOfficer = () => {
    setEditingOfficer(null);
    setFullName('');
    setEmail('');
    setMobile('');
    setDesignation('Field Engineer');
    setJurisdiction(dept.jurisdictions.slice(0, 3).join(', '));
    setOfficerModalOpen(true);
  };

  const openEditOfficer = (o: OfficerUser) => {
    setEditingOfficer(o);
    setFullName(o.fullName);
    setEmail(o.email);
    setMobile(o.mobile ?? '');
    setDesignation(o.designation);
    setJurisdiction(o.jurisdictionDistricts.join(', '));
    setOfficerModalOpen(true);
  };

  const handleSaveOfficer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) return;
    const jurisdictionDistricts = jurisdiction
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean);

    if (editingOfficer) {
      updateOfficer(editingOfficer.id, {
        fullName: fullName.trim(),
        email: email.trim(),
        mobile: mobile.trim() || undefined,
        designation: designation.trim() || editingOfficer.designation,
        jurisdictionDistricts: jurisdictionDistricts.length ? jurisdictionDistricts : editingOfficer.jurisdictionDistricts,
      });
    } else {
      addOfficer({
        fullName: fullName.trim(),
        email: email.trim(),
        mobile: mobile.trim() || undefined,
        passwordDemo: 'Officer@123',
        departmentId: dept.id,
        designation: designation.trim() || 'Field Engineer',
        jurisdictionDistricts: jurisdictionDistricts.length ? jurisdictionDistricts : dept.jurisdictions,
        employeeCode: `${dept.code}-${Math.floor(100 + Math.random() * 899)}`,
        language: 'en',
        active: true,
      });
    }
    setOfficerModalOpen(false);
  };

  const handleTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferOfficer || !transferDeptId || transferDeptId === dept.id) return;
    updateOfficer(transferOfficer.id, { departmentId: transferDeptId });
    setTransferOfficer(null);
    setTransferDeptId('');
  };

  const handleRemoveOfficer = (o: OfficerUser) => {
    const activeLoad = complaints.filter((c) => c.assignedOfficerId === o.id && c.status !== 'RESOLVED').length;
    if (activeLoad > 0) {
      setRemoveWarning(
        `${o.fullName} currently has ${activeLoad} active complaint(s). Reassign or resolve them before removing this officer from the department.`,
      );
      return;
    }
    updateOfficer(o.id, { active: false });
    setRemoveWarning(null);
  };

  return (
    <div className="w-full space-y-5">
      <div>
        <Link
          to="/admin/departments"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-bold text-[#176B43] hover:bg-[#E8F5ED]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Departments
        </Link>
      </div>

      {/* Header Card */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#E8F5ED] text-[#176B43]">
            <DepartmentIcon department={dept} className="h-7 w-7" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold text-[#172033]">{dept.name}</h2>
              <span
                className={cn(
                  'rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                  dept.active ? 'bg-[#E8F5ED] text-[#0E4F32]' : 'bg-slate-100 text-slate-600',
                )}
              >
                {dept.active ? 'Active' : 'Inactive'}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[#64748B]">{dept.code} · {dept.description}</p>
            <p className="mt-1 text-[11px] font-semibold text-[#475569]">
              Jurisdiction: {dept.jurisdictions.join(', ')}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => updateDepartment(dept.id, { active: !dept.active })}
          className={cn(
            'inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold transition',
            dept.active
              ? 'border-red-200 bg-red-50 text-[#DC2626] hover:bg-red-100'
              : 'border-emerald-200 bg-[#E8F5ED] text-[#0E4F32] hover:bg-emerald-100',
          )}
        >
          <Power className="h-3.5 w-3.5" />
          {dept.active ? 'Deactivate Department' : 'Activate Department'}
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Total Officers', value: deptOfficers.length, color: 'text-[#172033]' },
          { label: 'Active Officers', value: activeOfficersCount, color: 'text-[#176B43]' },
          { label: 'Assigned Complaints', value: assignedCount, color: 'text-[#2563EB]' },
          { label: 'In Progress', value: inProgressCount, color: 'text-[#D97706]' },
          { label: 'Resolved', value: resolvedCount, color: 'text-[#0E4F32]' },
          { label: 'Overdue SLA', value: overdueCount, color: 'text-[#DC2626]' },
        ].map((k) => (
          <div key={k.label} className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-card">
            <div className={`text-2xl font-extrabold ${k.color}`}>{k.value}</div>
            <div className="text-[11px] font-semibold text-[#64748B]">{k.label}</div>
          </div>
        ))}
      </div>

      {removeWarning && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs font-semibold text-amber-900">
          {removeWarning}
        </div>
      )}

      {/* DEPARTMENT OFFICERS Section */}
      <div className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-[#176B43]" />
            <h3 className="text-base font-extrabold text-[#172033]">
              Department Officers ({filteredOfficers.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={openAddOfficer}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#176B43] px-4 py-2 text-xs font-bold text-white hover:bg-[#0E4F32]"
          >
            <Plus className="h-4 w-4" /> Add Officer
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search officer name, ID, email..."
              className="h-10 w-full rounded-xl border border-[#CBD5E1] pl-9 pr-3 text-xs focus:border-[#176B43] focus:outline-none"
            />
          </div>
          <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-white p-1">
            {(['ALL', 'ACTIVE', 'INACTIVE'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-bold',
                  statusFilter === st ? 'bg-[#176B43] text-white' : 'text-[#475569] hover:bg-[#F7F9F8]',
                )}
              >
                {st === 'ALL' ? 'All' : st === 'ACTIVE' ? 'Active' : 'Inactive'}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
          <table className="w-full min-w-[860px] text-left text-xs">
            <thead className="border-b border-[#E2E8F0] bg-[#F7F9F8] uppercase text-[#64748B]">
              <tr>
                <th className="px-4 py-3">Officer</th>
                <th className="px-4 py-3">Designation</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Jurisdiction</th>
                <th className="px-4 py-3">Assigned</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F3]">
              {filteredOfficers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-[#64748B]">
                    No officers assigned to this department yet.
                  </td>
                </tr>
              ) : (
                filteredOfficers.map((o) => {
                  const assigned = complaints.filter((c) => c.assignedOfficerId === o.id).length;
                  return (
                    <tr key={o.id} className="hover:bg-[#F7F9F8]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#0E4F32] text-xs font-bold text-white">
                            {o.avatarUrl ? (
                              <img src={o.avatarUrl} alt={o.fullName} className="h-full w-full object-cover" />
                            ) : (
                              o.fullName.slice(0, 1)
                            )}
                          </span>
                          <div>
                            <button
                              type="button"
                              onClick={() => setProfileOfficer(o)}
                              className="font-bold text-[#172033] hover:text-[#176B43] hover:underline"
                            >
                              {o.fullName}
                            </button>
                            <div className="text-[11px] text-[#64748B]">{o.employeeCode}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium text-[#334155]">{o.designation}</td>
                      <td className="px-4 py-3 text-[#64748B]">
                        <div>{o.email}</div>
                        {o.mobile && <div>{o.mobile}</div>}
                      </td>
                      <td className="px-4 py-3 max-w-[160px] truncate text-[#64748B]">
                        {o.jurisdictionDistricts.join(', ')}
                      </td>
                      <td className="px-4 py-3 font-extrabold text-[#172033]">{assigned}</td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            'rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                            o.active ? 'bg-[#E8F5ED] text-[#0E4F32]' : 'bg-slate-100 text-slate-600',
                          )}
                        >
                          {o.active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setProfileOfficer(o)}
                            title="View Profile"
                            className="rounded-lg border border-[#CBD5E1] p-1.5 text-[#334155] hover:border-[#176B43] hover:text-[#176B43]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditOfficer(o)}
                            title="Edit Officer"
                            className="rounded-lg border border-[#CBD5E1] p-1.5 text-[#334155] hover:border-[#176B43] hover:text-[#176B43]"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setTransferOfficer(o);
                              setTransferDeptId(departments.find((d) => d.id !== dept.id)?.id ?? '');
                            }}
                            title="Transfer Officer"
                            className="rounded-lg border border-[#CBD5E1] p-1.5 text-[#334155] hover:border-[#176B43] hover:text-[#176B43]"
                          >
                            <ArrowRightLeft className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => updateOfficer(o.id, { active: !o.active })}
                            title={o.active ? 'Deactivate' : 'Activate'}
                            className="rounded-lg border border-[#CBD5E1] p-1.5 text-[#334155] hover:border-[#176B43]"
                          >
                            <UserCheck className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveOfficer(o)}
                            title="Remove from Department"
                            className="rounded-lg border border-red-200 p-1.5 text-[#DC2626] hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Officer Modal */}
      <Modal
        open={officerModalOpen}
        onClose={() => setOfficerModalOpen(false)}
        title={editingOfficer ? `Edit Officer: ${editingOfficer.fullName}` : `Add Officer to ${dept.name}`}
      >
        <form onSubmit={handleSaveOfficer} className="space-y-4">
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Full Name *"
            className="h-10 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm"
            required
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email Address *"
            className="h-10 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm"
            required
          />
          <input
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            placeholder="Mobile Number (Optional)"
            className="h-10 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm"
          />
          <input
            value={designation}
            onChange={(e) => setDesignation(e.target.value)}
            placeholder="Designation"
            className="h-10 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm"
          />
          <input
            value={jurisdiction}
            onChange={(e) => setJurisdiction(e.target.value)}
            placeholder="Jurisdiction districts (comma-separated)"
            className="h-10 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm"
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-[#176B43] py-2.5 text-sm font-bold text-white hover:bg-[#0E4F32]"
          >
            {editingOfficer ? 'Save Changes' : 'Add Officer'}
          </button>
        </form>
      </Modal>

      {/* Transfer Officer Modal */}
      <Modal
        open={Boolean(transferOfficer)}
        onClose={() => setTransferOfficer(null)}
        title={transferOfficer ? `Transfer ${transferOfficer.fullName}` : 'Transfer Officer'}
      >
        {transferOfficer && (
          <form onSubmit={handleTransfer} className="space-y-4">
            <p className="text-xs text-[#64748B]">
              Move <strong>{transferOfficer.fullName}</strong> from <strong>{dept.name}</strong> to another department.
            </p>
            <select
              value={transferDeptId}
              onChange={(e) => setTransferDeptId(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm"
              required
            >
              {departments
                .filter((d) => d.id !== dept.id)
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.code})
                  </option>
                ))}
            </select>
            <button type="submit" className="w-full rounded-xl bg-[#176B43] py-2.5 text-sm font-bold text-white">
              Confirm Transfer
            </button>
          </form>
        )}
      </Modal>

      {/* Detailed Officer Profile Modal */}
      <Modal
        open={Boolean(profileOfficer)}
        onClose={() => setProfileOfficer(null)}
        title={profileOfficer ? `Officer Profile — ${profileOfficer.fullName}` : 'Officer Profile'}
      >
        {profileOfficer && (() => {
          const mine = complaints.filter((c) => c.assignedOfficerId === profileOfficer.id);
          const resolved = mine.filter((c) => c.status === 'RESOLVED').length;
          const pending = mine.length - resolved;
          return (
            <div className="space-y-4 text-sm">
              <div className="flex items-center gap-4">
                <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#0E4F32] text-2xl font-extrabold text-white">
                  {profileOfficer.avatarUrl ? (
                    <img src={profileOfficer.avatarUrl} alt={profileOfficer.fullName} className="h-full w-full object-cover" />
                  ) : (
                    profileOfficer.fullName.slice(0, 1)
                  )}
                </span>
                <div>
                  <h4 className="text-lg font-extrabold text-[#172033]">{profileOfficer.fullName}</h4>
                  <p className="text-xs text-[#64748B]">{profileOfficer.designation}</p>
                  <p className="text-xs font-bold text-[#176B43]">{profileOfficer.employeeCode}</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#F7F9F8] p-3 text-center">
                <div>
                  <div className="text-lg font-extrabold text-[#172033]">{mine.length}</div>
                  <div className="text-[10px] font-semibold text-[#64748B]">Assigned</div>
                </div>
                <div>
                  <div className="text-lg font-extrabold text-[#176B43]">{resolved}</div>
                  <div className="text-[10px] font-semibold text-[#64748B]">Resolved</div>
                </div>
                <div>
                  <div className="text-lg font-extrabold text-[#D97706]">{pending}</div>
                  <div className="text-[10px] font-semibold text-[#64748B]">Pending</div>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-[#64748B]">Department</dt>
                  <dd className="font-bold text-[#172033]">{dept.name}</dd>
                </div>
                <div>
                  <dt className="text-[#64748B]">Account Status</dt>
                  <dd className="font-bold text-[#172033]">{profileOfficer.active ? 'Active' : 'Inactive'}</dd>
                </div>
                <div>
                  <dt className="text-[#64748B]">Email</dt>
                  <dd className="font-semibold text-[#172033]">{profileOfficer.email}</dd>
                </div>
                <div>
                  <dt className="text-[#64748B]">Mobile</dt>
                  <dd className="font-semibold text-[#172033]">{profileOfficer.mobile || 'Not set'}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-[#64748B]">Jurisdiction</dt>
                  <dd className="font-semibold text-[#172033]">{profileOfficer.jurisdictionDistricts.join(', ')}</dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={() => {
                  const target = profileOfficer;
                  setProfileOfficer(null);
                  openEditOfficer(target);
                }}
                className="w-full rounded-xl bg-[#176B43] py-2.5 text-xs font-bold text-white hover:bg-[#0E4F32]"
              >
                Edit Officer Profile
              </button>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
