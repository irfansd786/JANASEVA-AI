import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { Modal } from '@/shared/Modal';
import { FilterSelect } from '@/shared/FilterSelect';
import { formatDate } from '@/utils/format';

export function OfficerTasksPage() {
  const tasks = useAppStore((s) => s.tasks);
  const departments = useAppStore((s) => s.departments);
  const complaints = useAppStore((s) => s.complaints);
  const officers = useAppStore((s) => s.officers);
  const updateTaskStatus = useAppStore((s) => s.updateTaskStatus);
  const createTask = useAppStore((s) => s.createDepartmentTask);

  const [open, setOpen] = useState(false);
  const [complaintId, setComplaintId] = useState(complaints[0]?.id ?? 'JS-1001');
  const [departmentId, setDepartmentId] = useState('dept-sanitation');
  const [title, setTitle] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const assigned = officers.find((o) => o.active && o.departmentId === departmentId);
    createTask({
      complaintId,
      departmentId,
      assignedOfficerId: assigned?.id,
      title: title.trim(),
      description: `Multi-department task linked to ${complaintId}.`,
      mandatory: true,
      deadline: new Date(Date.now() + 2 * 86400000).toISOString(),
    });
    setTitle('');
    setOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#172033]">Multi-Department Tasks</h1>
          <p className="text-sm text-[#64748B]">Master incidents cannot be resolved until all mandatory tasks are completed.</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#176B43] px-4 py-2 text-sm font-bold text-white hover:bg-[#0E4F32]"
        >
          <Plus className="h-4 w-4" /> New Task
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {tasks.map((tk) => {
          const dept = departments.find((d) => d.id === tk.departmentId);
          return (
            <div key={tk.id} className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-card space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <Link to={`/officer/complaints/${tk.complaintId}`} className="font-extrabold text-[#176B43] hover:underline">
                  {tk.complaintId}
                </Link>
                <span className={`rounded-full px-2 py-0.5 font-bold ${tk.mandatory ? 'bg-amber-50 text-amber-800' : 'bg-slate-100 text-slate-600'}`}>
                  {tk.mandatory ? 'Mandatory' : 'Optional'}
                </span>
              </div>
              <h2 className="text-sm font-bold text-[#172033]">{tk.title}</h2>
              <p className="text-xs text-[#64748B]">{tk.description}</p>
              <div className="flex items-center justify-between text-xs text-[#475569]">
                <span className="font-semibold">{dept?.shortName ?? tk.departmentId}</span>
                <span>Due {formatDate(tk.deadline)}</span>
              </div>
              <FilterSelect
                ariaLabel={`Status for ${tk.title}`}
                value={tk.status}
                onChange={(val) => updateTaskStatus(tk.id, val as typeof tk.status, 'Updated via Department Tasks board.')}
                options={[
                  { value: 'PENDING', label: 'Pending' },
                  { value: 'IN_PROGRESS', label: 'In Progress' },
                  { value: 'COMPLETED', label: 'Completed' },
                  { value: 'BLOCKED', label: 'Blocked' },
                ]}
              />
            </div>
          );
        })}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create Coordinated Task">
        <form onSubmit={handleCreate} className="space-y-4">
          <select value={complaintId} onChange={(e) => setComplaintId(e.target.value)} className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm">
            {complaints.slice(0, 30).map((c) => (
              <option key={c.id} value={c.id}>{c.id} — {c.title}</option>
            ))}
          </select>
          <select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm">
            {departments.filter((d) => d.active).map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Task description..." className="h-11 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm" />
          <button type="submit" className="w-full rounded-xl bg-[#176B43] py-2.5 text-sm font-bold text-white">Create Task</button>
        </form>
      </Modal>
    </div>
  );
}
