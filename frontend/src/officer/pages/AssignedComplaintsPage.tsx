import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { CATEGORY_MAP } from '@/demo/departments';
import { PriorityBadge, StatusBadge } from '@/shared/StatusBadge';
import { Pagination } from '@/shared/Pagination';
import { EmptyState } from '@/shared/EmptyState';
import { FilterSelect } from '@/shared/FilterSelect';
import type { ComplaintStatus, OfficerUser, PriorityLevel } from '@/types';
import { formatDate } from '@/utils/format';

export function AssignedComplaintsPage({ onlyResolved = false }: { onlyResolved?: boolean }) {
  const [searchParams] = useSearchParams();
  const officer = useAppStore((s) => s.getCurrentUser()) as OfficerUser | null;
  const complaints = useAppStore((s) => s.complaints);
  const updateStatus = useAppStore((s) => s.updateComplaintStatus);

  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ComplaintStatus>(onlyResolved ? 'RESOLVED' : 'ALL');
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | PriorityLevel>('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const filtered = useMemo(() => {
    if (!officer) return [];
    const q = query.trim().toLowerCase();
    return complaints.filter((c) => {
      if (c.status === 'DRAFT') return false;
      if (onlyResolved && c.status !== 'RESOLVED') return false;
      if (!onlyResolved && statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (priorityFilter !== 'ALL' && c.priority !== priorityFilter) return false;
      if (!q) return true;
      return (
        c.id.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.location.district.toLowerCase().includes(q) ||
        c.location.villageOrWard.toLowerCase().includes(q) ||
        CATEGORY_MAP[c.category].shortLabel.toLowerCase().includes(q)
      );
    });
  }, [complaints, officer, query, statusFilter, priorityFilter, onlyResolved]);

  const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[#172033]">
          {onlyResolved ? 'Resolved Complaints' : 'Assigned Complaints'}
        </h1>
        <p className="text-sm text-[#64748B]">
          Showing all citizen grievances across every category and sector ({filtered.length} records).
        </p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search ID, issue, or location..."
            className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-white pl-9 pr-3 text-sm focus:border-[#176B43] focus:outline-none"
          />
        </div>
        {!onlyResolved && (
          <FilterSelect
            ariaLabel="Filter by status"
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val as 'ALL' | ComplaintStatus);
              setPage(1);
            }}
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
        )}
        <FilterSelect
          ariaLabel="Filter by priority"
          value={priorityFilter}
          onChange={(val) => {
            setPriorityFilter(val as 'ALL' | PriorityLevel);
            setPage(1);
          }}
          options={[
            { value: 'ALL', label: 'All Priorities' },
            { value: 'CRITICAL', label: 'Critical' },
            { value: 'HIGH', label: 'High' },
            { value: 'MEDIUM', label: 'Medium' },
            { value: 'LOW', label: 'Low' },
          ]}
        />
      </div>

      {pageItems.length === 0 ? (
        <EmptyState title="No complaints found" description="Try adjusting your search or filter criteria." />
      ) : (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white shadow-card overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E2E8F0] bg-[#F7F9F8] text-xs uppercase text-[#64748B]">
                <tr>
                  <th className="px-4 py-3">Complaint</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Deadline</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F3]">
                {pageItems.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F7F9F8]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={c.attachments[0]?.url || CATEGORY_MAP[c.category].image}
                          alt={c.title}
                          className="h-11 w-11 shrink-0 rounded-lg object-cover bg-[#F1F5F3]"
                        />
                        <div className="min-w-0">
                          <Link to={`/officer/complaints/${c.id}`} className="font-bold text-[#176B43] hover:underline">
                            {c.id}
                          </Link>
                          <p className="max-w-[240px] truncate text-xs font-medium text-[#172033]">{c.title}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#64748B]">
                      {c.location.villageOrWard}<br />{c.location.district}
                    </td>
                    <td className="px-4 py-3"><PriorityBadge priority={c.priority} /></td>
                    <td className={`px-4 py-3 text-xs font-semibold ${c.isOverdue ? 'text-[#DC2626]' : 'text-[#64748B]'}`}>
                      {formatDate(c.deadline)}
                      {c.isOverdue && <span className="block text-[10px]">Overdue</span>}
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                      {c.status === 'ASSIGNED' && (
                        <button
                          type="button"
                          onClick={() => updateStatus(c.id, 'IN_PROGRESS', 'Officer accepted assignment and initiated field inspection.')}
                          className="rounded-lg bg-[#E8F5ED] px-2.5 py-1.5 text-xs font-bold text-[#0E4F32] hover:bg-[#d5ecdf]"
                        >
                          Start Work
                        </button>
                      )}
                      <Link
                        to={`/officer/complaints/${c.id}`}
                        className="inline-flex rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-bold text-[#172033] hover:bg-[#F7F9F8]"
                      >
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="divide-y divide-[#E2E8F0] md:hidden">
            {pageItems.map((c) => (
              <div key={c.id} className="p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <Link to={`/officer/complaints/${c.id}`} className="text-sm font-extrabold text-[#176B43]">{c.id}</Link>
                  <PriorityBadge priority={c.priority} />
                </div>
                <p className="text-sm font-semibold text-[#172033]">{c.title}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
                  <span>{c.location.villageOrWard}, {c.location.district}</span>
                  <StatusBadge status={c.status} />
                </div>
                <div className="flex gap-2 pt-1">
                  {c.status === 'ASSIGNED' && (
                    <button
                      type="button"
                      onClick={() => updateStatus(c.id, 'IN_PROGRESS', 'Started work from mobile officer view.')}
                      className="flex-1 min-h-[40px] rounded-xl bg-[#E8F5ED] text-xs font-bold text-[#0E4F32]"
                    >
                      Start Work
                    </button>
                  )}
                  <Link
                    to={`/officer/complaints/${c.id}`}
                    className="flex-1 min-h-[40px] inline-flex items-center justify-center rounded-xl bg-[#176B43] text-xs font-bold text-white"
                  >
                    View Details
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <div className="px-4 pb-4">
            <Pagination page={page} totalItems={filtered.length} pageSize={pageSize} onChange={setPage} />
          </div>
        </div>
      )}
    </div>
  );
}
