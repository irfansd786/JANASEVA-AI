import { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { CATEGORY_MAP } from '@/demo/departments';
import { PriorityBadge, StatusBadge } from '@/shared/StatusBadge';
import { Pagination } from '@/shared/Pagination';
import { Modal } from '@/shared/Modal';
import { FilterSelect } from '@/shared/FilterSelect';
import { downloadCsv, formatDate } from '@/utils/format';
import type { Complaint, ComplaintStatus, PriorityLevel } from '@/types';

export function AdminComplaintsPage() {
  const complaints = useAppStore((s) => s.complaints);
  const departments = useAppStore((s) => s.departments);
  const officers = useAppStore((s) => s.officers);
  const assignComplaint = useAppStore((s) => s.assignComplaint);
  const updatePriority = useAppStore((s) => s.updateComplaintPriority);

  const [query, setQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | 'public_service_accountability' | 'education_welfare'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ComplaintStatus>('ALL');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Complaint | null>(null);
  const [editDept, setEditDept] = useState('');
  const [editOfficer, setEditOfficer] = useState('');
  const [editPriority, setEditPriority] = useState<PriorityLevel>('MEDIUM');
  const [editNote, setEditNote] = useState('');

  const pageSize = 12;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return complaints.filter((c) => {
      if (deptFilter !== 'ALL' && c.departmentId !== deptFilter) return false;
      if (categoryFilter !== 'ALL' && c.category !== categoryFilter) return false;
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.id.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.location.district.toLowerCase().includes(q) ||
        c.citizenName.toLowerCase().includes(q)
      );
    });
  }, [complaints, query, deptFilter, categoryFilter, statusFilter]);

  const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleExport = () => {
    downloadCsv(
      'janaseva-complaints-export.csv',
      ['ID', 'Category', 'Title', 'District', 'Mandal', 'Department', 'Priority', 'Status', 'Created'],
      filtered.map((c) => [
        c.id,
        CATEGORY_MAP[c.category].shortLabel,
        c.title,
        c.location.district,
        c.location.mandal,
        departments.find((d) => d.id === c.departmentId)?.name ?? c.departmentId,
        c.priority,
        c.status,
        c.createdAt.slice(0, 10),
      ]),
    );
  };

  const openEdit = (c: Complaint) => {
    setEditing(c);
    setEditDept(c.departmentId);
    setEditOfficer(c.assignedOfficerId ?? '');
    setEditPriority(c.priority);
    setEditNote('');
  };

  const saveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (editDept !== editing.departmentId || editOfficer !== (editing.assignedOfficerId ?? '')) {
      assignComplaint(editing.id, editDept, editOfficer || undefined, editNote || 'Reassigned by Super Admin.');
    }
    if (editPriority !== editing.priority) {
      updatePriority(editing.id, editPriority, editNote || 'Priority adjusted by Super Admin.');
    }
    setEditing(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#172033]">All Complaints</h1>
          <p className="text-sm text-[#64748B]">Full cross-department registry ({filtered.length} matching records).</p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#176B43] px-4 py-2 text-xs font-bold text-white hover:bg-[#0E4F32]"
        >
          <Download className="h-4 w-4" /> Export CSV
        </button>
      </div>

      {/* Dedicated Collective Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'ALL', label: 'All Complaints' },
          { key: 'public_service_accountability', label: 'Public Service Accountability' },
          { key: 'education_welfare', label: 'Education & Student Welfare' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => { setCategoryFilter(tab.key as typeof categoryFilter); setPage(1); }}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
              categoryFilter === tab.key
                ? 'bg-[#176B43] text-white'
                : 'border border-[#CBD5E1] bg-white text-[#475569] hover:border-[#176B43] hover:text-[#0E4F32]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="search"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            placeholder="Search ID, title, citizen, district..."
            className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-white pl-9 pr-3 text-sm"
          />
        </div>
        <FilterSelect
          ariaLabel="Filter by department"
          value={deptFilter}
          onChange={(val) => { setDeptFilter(val); setPage(1); }}
          options={[
            { value: 'ALL', label: 'All Departments' },
            ...departments.map((d) => ({ value: d.id, label: d.name })),
          ]}
        />
        <FilterSelect
          ariaLabel="Filter by status"
          value={statusFilter}
          onChange={(val) => { setStatusFilter(val as typeof statusFilter); setPage(1); }}
          options={[
            { value: 'ALL', label: 'All Statuses' },
            { value: 'SUBMITTED', label: 'Submitted' },
            { value: 'ASSIGNED', label: 'Assigned' },
            { value: 'IN_PROGRESS', label: 'In Progress' },
            { value: 'AWAITING_VERIFICATION', label: 'Awaiting Verification' },
            { value: 'REOPENED', label: 'Reopened' },
            { value: 'ESCALATED', label: 'Escalated' },
            { value: 'RESOLVED', label: 'Resolved' },
          ]}
        />
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] bg-white shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-[#E2E8F0] bg-[#F7F9F8] text-xs uppercase text-[#64748B]">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Issue</th>
                <th className="px-4 py-3">District</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F3]">
              {pageItems.map((c) => (
                <tr key={c.id} className="hover:bg-[#F7F9F8]">
                  <td className="px-4 py-3 font-bold text-[#176B43]">{c.id}</td>
                  <td className="px-4 py-3 max-w-[230px] truncate text-xs font-medium text-[#172033]">{c.title}</td>
                  <td className="px-4 py-3 text-xs text-[#64748B]">{c.location.district}</td>
                  <td className="px-4 py-3 text-xs font-semibold text-[#334155]">
                    {departments.find((d) => d.id === c.departmentId)?.shortName}
                  </td>
                  <td className="px-4 py-3"><PriorityBadge priority={c.priority} /></td>
                  <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                  <td className="px-4 py-3 text-xs text-[#64748B]">{formatDate(c.createdAt)}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openEdit(c)}
                      className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-bold text-[#172033] hover:bg-[#E8F5ED]"
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 pb-4">
          <Pagination page={page} totalItems={filtered.length} pageSize={pageSize} onChange={setPage} />
        </div>
      </div>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={`Manage Complaint ${editing?.id ?? ''}`}>
        {editing && (
          <form onSubmit={saveEdit} className="space-y-4">
            <div className="rounded-xl bg-[#F7F9F8] p-3 text-xs text-[#475569]">
              <strong className="text-[#172033]">{editing.title}</strong><br />
              {editing.location.villageOrWard}, {editing.location.district}
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#172033]">Department</label>
              <select value={editDept} onChange={(e) => setEditDept(e.target.value)} className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm">
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#172033]">Assigned Officer</label>
              <select value={editOfficer} onChange={(e) => setEditOfficer(e.target.value)} className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm">
                <option value="">Unassigned</option>
                {officers.filter((o) => o.departmentId === editDept && o.active).map((o) => (
                  <option key={o.id} value={o.id}>{o.fullName} ({o.employeeCode})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#172033]">Priority Level</label>
              <select value={editPriority} onChange={(e) => setEditPriority(e.target.value as PriorityLevel)} className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm">
                <option value="CRITICAL">Critical</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#172033]">Audit Note</label>
              <input value={editNote} onChange={(e) => setEditNote(e.target.value)} placeholder="Reason for administrative change..." className="h-11 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm" />
            </div>
            <button type="submit" className="w-full rounded-xl bg-[#176B43] py-2.5 text-sm font-bold text-white hover:bg-[#0E4F32]">
              Save &amp; Record Audit Log
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
