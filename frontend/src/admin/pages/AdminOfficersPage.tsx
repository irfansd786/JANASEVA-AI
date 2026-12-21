import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { Modal } from '@/shared/Modal';

export function AdminOfficersPage() {
  const officers = useAppStore((s) => s.officers);
  const departments = useAppStore((s) => s.departments);
  const complaints = useAppStore((s) => s.complaints);
  const addOfficer = useAppStore((s) => s.addOfficer);
  const updateOfficer = useAppStore((s) => s.updateOfficer);

  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [deptId, setDeptId] = useState(departments[0]?.id ?? 'dept-roads');
  const [designation, setDesignation] = useState('Field Engineer (Demo)');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) return;
    addOfficer({
      fullName: fullName.trim(),
      email: email.trim(),
      passwordDemo: 'Officer@123',
      departmentId: deptId,
      designation,
      jurisdictionDistricts: ['Guntur', 'Vijayawada'],
      employeeCode: `AP-DM-${Math.floor(100 + Math.random() * 899)}`,
      language: 'en',
      active: true,
    });
    setFullName(''); setEmail(''); setOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#172033]">Officers</h1>
          <p className="text-sm text-[#64748B]">Fictional demonstration officers ({officers.length} total).</p>
        </div>
        <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#176B43] px-4 py-2 text-xs font-bold text-white">
          <Plus className="h-4 w-4" /> Add Officer
        </button>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] bg-white shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-[#E2E8F0] bg-[#F7F9F8] text-xs uppercase text-[#64748B]">
              <tr>
                <th className="px-4 py-3">Officer</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Jurisdiction</th>
                <th className="px-4 py-3">Active Load</th>
                <th className="px-4 py-3">Resolved</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F3]">
              {officers.map((o) => {
                const activeLoad = complaints.filter((c) => c.assignedOfficerId === o.id && c.status !== 'RESOLVED').length;
                const resolved = complaints.filter((c) => c.assignedOfficerId === o.id && c.status === 'RESOLVED').length;
                return (
                  <tr key={o.id} className="hover:bg-[#F7F9F8]">
                    <td className="px-4 py-3">
                      <div className="font-bold text-[#172033]">{o.fullName}</div>
                      <div className="text-xs text-[#64748B]">{o.employeeCode} · {o.email}</div>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-[#334155]">
                      {departments.find((d) => d.id === o.departmentId)?.shortName ?? o.departmentId}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#64748B] max-w-[180px] truncate">{o.jurisdictionDistricts.join(', ')}</td>
                    <td className="px-4 py-3 font-bold text-[#D97706]">{activeLoad}</td>
                    <td className="px-4 py-3 font-bold text-[#176B43]">{resolved}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${o.active ? 'bg-[#E8F5ED] text-[#0E4F32]' : 'bg-slate-100 text-slate-600'}`}>
                        {o.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => updateOfficer(o.id, { active: !o.active })}
                        className="rounded-lg border border-[#CBD5E1] px-2.5 py-1 text-xs font-bold hover:bg-[#F7F9F8]"
                      >
                        {o.active ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Add Demonstration Officer">
        <form onSubmit={handleAdd} className="space-y-4">
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Officer Full Name" className="h-11 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm" required />
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@janaseva.example" className="h-11 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm" required />
          <input value={designation} onChange={(e) => setDesignation(e.target.value)} placeholder="Designation" className="h-11 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm" />
          <select value={deptId} onChange={(e) => setDeptId(e.target.value)} className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm">
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <p className="text-[11px] text-[#64748B]">Default demo login password: <strong>Officer@123</strong></p>
          <button type="submit" className="w-full rounded-xl bg-[#176B43] py-2.5 text-sm font-bold text-white">Create Officer</button>
        </form>
      </Modal>
    </div>
  );
}
