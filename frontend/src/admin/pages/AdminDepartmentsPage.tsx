import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Edit2, Plus, Power, Search, Trash2 } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { CATEGORIES, CATEGORY_MAP } from '@/demo/departments';
import { resolveDepartmentCategory } from '@/shared/CategoryIcon';
import { Modal } from '@/shared/Modal';
import { cn } from '@/utils/cn';
import type { ComplaintCategoryId, Department } from '@/types';

export function AdminDepartmentsPage() {
  const departments = useAppStore((s) => s.departments);
  const complaints = useAppStore((s) => s.complaints);
  const officers = useAppStore((s) => s.officers);
  const addDepartment = useAppStore((s) => s.addDepartment);
  const updateDepartment = useAppStore((s) => s.updateDepartment);
  const deleteDepartment = useAppStore((s) => s.deleteDepartment);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Department | null>(null);
  const [confirmDeactivate, setConfirmDeactivate] = useState<Department | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Department | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [primaryCategory, setPrimaryCategory] = useState<ComplaintCategoryId>('roads');
  const [jurisdictionText, setJurisdictionText] = useState('Guntur, Vijayawada, Visakhapatnam');
  const [slaCritical, setSlaCritical] = useState(12);
  const [slaHigh, setSlaHigh] = useState(24);
  const [slaMedium, setSlaMedium] = useState(48);
  const [active, setActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setCode('');
    setDescription('');
    setPrimaryCategory('roads');
    setJurisdictionText('Guntur, Vijayawada, Visakhapatnam');
    setSlaCritical(12);
    setSlaHigh(24);
    setSlaMedium(48);
    setActive(true);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (d: Department) => {
    setEditing(d);
    setName(d.name);
    setCode(d.code);
    setDescription(d.description);
    setPrimaryCategory(resolveDepartmentCategory(d));
    setJurisdictionText(d.jurisdictions.join(', '));
    setSlaCritical(d.slaHours.CRITICAL);
    setSlaHigh(d.slaHours.HIGH);
    setSlaMedium(d.slaHours.MEDIUM);
    setActive(d.active);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedCode = code.trim().toUpperCase();
    if (!trimmedName || !trimmedCode) {
      setFormError('Department name and code are required.');
      return;
    }
    const duplicate = departments.find(
      (d) =>
        d.id !== editing?.id &&
        (d.name.toLowerCase() === trimmedName.toLowerCase() || d.code.toUpperCase() === trimmedCode),
    );
    if (duplicate) {
      setFormError('A department with this name or code already exists.');
      return;
    }
    const jurisdictions = jurisdictionText
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean);

    if (editing) {
      updateDepartment(editing.id, {
        name: trimmedName,
        shortName: trimmedName.split(' ')[0],
        code: trimmedCode,
        description: description.trim() || editing.description,
        primaryCategory,
        categories: editing.categories.includes(primaryCategory)
          ? editing.categories
          : [primaryCategory, ...editing.categories],
        jurisdictions: jurisdictions.length ? jurisdictions : editing.jurisdictions,
        slaHours: { ...editing.slaHours, CRITICAL: slaCritical, HIGH: slaHigh, MEDIUM: slaMedium },
        active,
      });
    } else {
      addDepartment({
        name: trimmedName,
        shortName: trimmedName.split(' ')[0],
        code: trimmedCode,
        description: description.trim() || 'Municipal civic department.',
        primaryCategory,
        categories: [primaryCategory],
        jurisdictions: jurisdictions.length ? jurisdictions : ['Andhra Pradesh'],
        slaHours: { CRITICAL: slaCritical, HIGH: slaHigh, MEDIUM: slaMedium, LOW: 96 },
        active,
        contactEmailDemo: `${trimmedCode.toLowerCase()}@janaseva.example`,
      });
    }
    setModalOpen(false);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return departments.filter((d) => {
      if (statusFilter === 'ACTIVE' && !d.active) return false;
      if (statusFilter === 'INACTIVE' && d.active) return false;
      if (q) {
        const hay = `${d.name} ${d.code} ${d.id} ${d.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [departments, search, statusFilter]);

  return (
    <div className="w-full space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#172033]">Departments &amp; Officer Management</h2>
          <p className="text-sm text-[#64748B]">
            Click any department to view its KPIs and manage its assigned officers.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#176B43] px-4 py-2 text-xs font-bold text-white hover:bg-[#0E4F32]"
        >
          <Plus className="h-4 w-4" /> Add Department
        </button>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search department name or code..."
            className="h-10 w-full rounded-xl border border-[#CBD5E1] bg-white pl-9 pr-3 text-xs focus:border-[#176B43] focus:outline-none"
          />
        </div>
        <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-white p-1">
          {(['ALL', 'ACTIVE', 'INACTIVE'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-bold transition',
                statusFilter === st ? 'bg-[#176B43] text-white' : 'text-[#475569] hover:bg-[#F7F9F8]',
              )}
            >
              {st === 'ALL' ? 'All' : st === 'ACTIVE' ? 'Active' : 'Inactive'}
            </button>
          ))}
        </div>
      </div>

      {/* Department Cards Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((d) => {
          const deptComplaints = complaints.filter((c) => c.departmentId === d.id);
          const totalCount = deptComplaints.length;
          const activeCount = deptComplaints.filter((c) => c.status !== 'RESOLVED').length;
          const resolvedCount = deptComplaints.filter((c) => c.status === 'RESOLVED').length;
          const officerCount = officers.filter((o) => o.departmentId === d.id).length;

          return (
            <div
              key={d.id}
              className={cn(
                'flex flex-col justify-between gap-4 rounded-2xl border bg-white p-5 shadow-card transition hover:border-[#176B43]',
                d.active ? 'border-[#E2E8F0]' : 'border-slate-200 opacity-75',
              )}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <Link to={`/admin/departments/${d.id}`} className="flex items-center gap-3 min-w-0 group">
                    <img
                      src={CATEGORY_MAP[resolveDepartmentCategory(d)]?.image}
                      alt={d.name}
                      className="h-12 w-12 shrink-0 rounded-xl border border-[#E2E8F0] bg-[#F1F5F3] object-cover shadow-sm transition group-hover:scale-105 group-hover:border-[#176B43]"
                    />
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-extrabold text-[#172033] group-hover:text-[#176B43]">
                        {d.name}
                      </h3>
                      <p className="text-[11px] font-semibold text-[#64748B]">
                        {d.code} · {d.id}
                      </p>
                    </div>
                  </Link>
                  <span
                    className={cn(
                      'shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                      d.active ? 'bg-[#E8F5ED] text-[#0E4F32]' : 'bg-slate-100 text-slate-600',
                    )}
                  >
                    {d.active ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <p className="line-clamp-2 text-xs text-[#475569]">{d.description}</p>

                <div className="grid grid-cols-4 gap-2 rounded-xl bg-[#F7F9F8] p-2.5 text-center">
                  <div>
                    <div className="text-sm font-extrabold text-[#172033]">{officerCount}</div>
                    <div className="text-[10px] font-semibold text-[#64748B]">Officers</div>
                  </div>
                  <div>
                    <div className="text-sm font-extrabold text-[#172033]">{totalCount}</div>
                    <div className="text-[10px] font-semibold text-[#64748B]">Total</div>
                  </div>
                  <div>
                    <div className="text-sm font-extrabold text-[#D97706]">{activeCount}</div>
                    <div className="text-[10px] font-semibold text-[#64748B]">Active</div>
                  </div>
                  <div>
                    <div className="text-sm font-extrabold text-[#176B43]">{resolvedCount}</div>
                    <div className="text-[10px] font-semibold text-[#64748B]">Resolved</div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-[#F1F5F3] pt-3">
                <Link
                  to={`/admin/departments/${d.id}`}
                  className="inline-flex flex-1 min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-[#176B43] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0E4F32]"
                >
                  View Department <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => openEdit(d)}
                  aria-label={`Edit ${d.name}`}
                  className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-xl border border-[#CBD5E1] text-[#334155] hover:border-[#176B43] hover:text-[#176B43]"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (d.active) setConfirmDeactivate(d);
                    else updateDepartment(d.id, { active: true });
                  }}
                  title={d.active ? 'Deactivate department' : 'Activate department'}
                  className={cn(
                    'inline-flex h-[38px] w-[38px] items-center justify-center rounded-xl border transition',
                    d.active
                      ? 'border-red-200 text-[#DC2626] hover:bg-red-50'
                      : 'border-emerald-200 text-[#176B43] hover:bg-[#E8F5ED]',
                  )}
                >
                  <Power className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Department Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Add Department'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-[#DC2626]">
              {formError}
            </p>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-bold text-[#172033]">
              Department Name *
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Roads & Engineering"
                className="mt-1 h-10 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm"
                required
              />
            </label>
            <label className="block text-xs font-bold text-[#172033]">
              Department Code *
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. ENG-RD"
                className="mt-1 h-10 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm uppercase"
                required
              />
            </label>
          </div>

          <label className="block text-xs font-bold text-[#172033]">
            Primary Category Icon (Shared Across Portals)
            <select
              value={primaryCategory}
              onChange={(e) => setPrimaryCategory(e.target.value as ComplaintCategoryId)}
              className="mt-1 h-10 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm"
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.shortLabel}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-bold text-[#172033]">
            Description
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#CBD5E1] p-3 text-sm"
            />
          </label>

          <label className="block text-xs font-bold text-[#172033]">
            Jurisdictions (comma-separated districts)
            <input
              value={jurisdictionText}
              onChange={(e) => setJurisdictionText(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm"
            />
          </label>

          <div className="grid grid-cols-3 gap-3">
            <label className="block text-xs font-bold text-[#172033]">
              Critical SLA (h)
              <input
                type="number"
                min={1}
                max={168}
                value={slaCritical}
                onChange={(e) => setSlaCritical(Number(e.target.value))}
                className="mt-1 h-10 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm"
              />
            </label>
            <label className="block text-xs font-bold text-[#172033]">
              High SLA (h)
              <input
                type="number"
                min={1}
                max={240}
                value={slaHigh}
                onChange={(e) => setSlaHigh(Number(e.target.value))}
                className="mt-1 h-10 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm"
              />
            </label>
            <label className="block text-xs font-bold text-[#172033]">
              Medium SLA (h)
              <input
                type="number"
                min={1}
                max={336}
                value={slaMedium}
                onChange={(e) => setSlaMedium(Number(e.target.value))}
                className="mt-1 h-10 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm"
              />
            </label>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-bold text-[#172033]">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
            Active (eligible for automatic complaint routing)
          </label>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="submit"
              className="flex-1 rounded-xl bg-[#176B43] py-2.5 text-sm font-bold text-white hover:bg-[#0E4F32]"
            >
              {editing ? 'Save Changes' : 'Create Department'}
            </button>
            {editing && (
              <button
                type="button"
                onClick={() => setConfirmDelete(editing)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-bold text-[#DC2626] hover:bg-red-100"
              >
                <Trash2 className="h-4 w-4" /> Delete
              </button>
            )}
          </div>
        </form>
      </Modal>

      {/* Delete Department Confirmation Modal */}
      <Modal
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        title="Confirm Department Deletion"
      >
        {confirmDelete && (
          <div className="space-y-4 text-sm">
            <p className="text-[#475569]">
              Are you sure you want to permanently delete <strong>{confirmDelete.name}</strong> ({confirmDelete.code})?
              This action removes the department from the list and cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="rounded-xl border border-[#CBD5E1] px-4 py-2 text-xs font-bold text-[#334155]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteDepartment(confirmDelete.id);
                  setConfirmDelete(null);
                  setModalOpen(false);
                  setEditing(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#DC2626] px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete Permanently
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Deactivation Confirmation Modal */}
      <Modal
        open={Boolean(confirmDeactivate)}
        onClose={() => setConfirmDeactivate(null)}
        title="Confirm Department Deactivation"
      >
        {confirmDeactivate && (
          <div className="space-y-4 text-sm">
            <p className="text-[#475569]">
              Deactivating <strong>{confirmDeactivate.name}</strong> will stop new automatic assignments to this department.
              Existing historical complaints and officers will remain preserved.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeactivate(null)}
                className="rounded-xl border border-[#CBD5E1] px-4 py-2 text-xs font-bold text-[#334155]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  updateDepartment(confirmDeactivate.id, { active: false });
                  setConfirmDeactivate(null);
                }}
                className="rounded-xl bg-[#DC2626] px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
              >
                Deactivate Department
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
