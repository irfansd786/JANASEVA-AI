import { useMemo, useRef, useState } from 'react';
import { Eye, MapPin, Search, X } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { AP_LOCATIONS } from '@/demo/users';
import { CATEGORIES, CATEGORY_MAP } from '@/demo/departments';
import { IncidentMap } from '@/shared/IncidentMap';
import { CategoryIcon } from '@/shared/CategoryIcon';
import { PriorityBadge, StatusBadge } from '@/shared/StatusBadge';
import { Pagination } from '@/shared/Pagination';
import { Modal } from '@/shared/Modal';
import { formatDate } from '@/utils/format';
import type { Complaint, ComplaintCategoryId, ComplaintStatus, PriorityLevel } from '@/types';

const PAGE_SIZE = 8;

export function AdminMapPage() {
  const complaints = useAppStore((s) => s.complaints);
  const departments = useAppStore((s) => s.departments);
  const detailsRef = useRef<HTMLDivElement>(null);

  const [district, setDistrict] = useState('ALL');
  const [category, setCategory] = useState<'ALL' | ComplaintCategoryId>('ALL');
  const [priority, setPriority] = useState<'ALL' | PriorityLevel>('ALL');

  // Map selection state
  const [selectedArea, setSelectedArea] = useState<string | null>(null);
  const [selectionMode, setSelectionMode] = useState<'cluster' | 'heatmap' | 'marker' | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string> | null>(null);

  // Table filter state
  const [tableSearch, setTableSearch] = useState('');
  const [tableCategory, setTableCategory] = useState<'ALL' | ComplaintCategoryId>('ALL');
  const [tablePriority, setTablePriority] = useState<'ALL' | PriorityLevel>('ALL');
  const [tableStatus, setTableStatus] = useState<'ALL' | ComplaintStatus>('ALL');
  const [page, setPage] = useState(1);

  const [activeComplaint, setActiveComplaint] = useState<Complaint | null>(null);

  const mapVisible = useMemo(
    () =>
      complaints.filter((c) => {
        if (district !== 'ALL' && c.location.district !== district) return false;
        if (category !== 'ALL' && c.category !== category) return false;
        if (priority !== 'ALL' && c.priority !== priority) return false;
        return true;
      }),
    [complaints, district, category, priority],
  );

  const scrollToDetails = () => {
    window.setTimeout(() => {
      detailsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleSelectCluster = (areaName: string, items: Complaint[], mode: 'cluster' | 'heatmap') => {
    setSelectedArea(areaName);
    setSelectionMode(mode);
    setSelectedIds(new Set(items.map((i) => i.id)));
    setPage(1);
    scrollToDetails();
  };

  const handleSelectMarker = (complaint: Complaint) => {
    setSelectedArea(`${complaint.location.villageOrWard}, ${complaint.location.district}`);
    setSelectionMode('marker');
    setSelectedIds(new Set([complaint.id]));
    setPage(1);
    scrollToDetails();
  };

  const clearSelection = () => {
    setSelectedArea(null);
    setSelectionMode(null);
    setSelectedIds(null);
    setPage(1);
  };

  // Exact underlying records for the selected area (or all map-visible records when nothing selected)
  const scopedRecords = useMemo(() => {
    if (!selectedIds) return mapVisible;
    return mapVisible.filter((c) => selectedIds.has(c.id));
  }, [mapVisible, selectedIds]);

  const counts = useMemo(() => {
    let registered = 0;
    let inProgress = 0;
    let resolved = 0;
    let reopened = 0;
    for (const c of scopedRecords) {
      if (c.status === 'RESOLVED') resolved += 1;
      else if (c.status === 'REOPENED') reopened += 1;
      else if (c.status === 'IN_PROGRESS' || c.status === 'AWAITING_VERIFICATION' || c.status === 'ESCALATED') {
        inProgress += 1;
      } else {
        registered += 1;
      }
    }
    return { total: scopedRecords.length, registered, inProgress, resolved, reopened };
  }, [scopedRecords]);

  const filteredTable = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    return scopedRecords.filter((c) => {
      if (tableCategory !== 'ALL' && c.category !== tableCategory) return false;
      if (tablePriority !== 'ALL' && c.priority !== tablePriority) return false;
      if (tableStatus !== 'ALL' && c.status !== tableStatus) return false;
      if (q) {
        const hay = `${c.id} ${c.title} ${c.location.district} ${c.location.villageOrWard}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [scopedRecords, tableSearch, tableCategory, tablePriority, tableStatus]);

  const totalPages = Math.max(1, Math.ceil(filteredTable.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedRows = filteredTable.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="w-full space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#172033]">Live Incident Map — Andhra Pradesh</h2>
          <p className="text-sm text-[#64748B]">
            Click any cluster, heatmap hotspot, or marker to inspect its complaints below the map ({mapVisible.length} points).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={district}
            onChange={(e) => {
              setDistrict(e.target.value);
              clearSelection();
            }}
            className="h-10 rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-semibold"
          >
            <option value="ALL">All Districts</option>
            {AP_LOCATIONS.map((d) => (
              <option key={d.district} value={d.district}>
                {d.district}
              </option>
            ))}
          </select>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as typeof category)}
            className="h-10 rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-semibold"
          >
            <option value="ALL">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.shortLabel}
              </option>
            ))}
          </select>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as typeof priority)}
            className="h-10 rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-semibold"
          >
            <option value="ALL">All Priorities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </div>
      </div>

      {/* Full-width Map (compact height so map + summary + table fit cleanly together) */}
      <IncidentMap
        complaints={mapVisible}
        showHeatmapToggle
        selectedAreaName={selectedArea}
        onSelectCluster={handleSelectCluster}
        onSelectComplaint={handleSelectMarker}
        heightClass="h-[340px]"
      />

      {/* Details Section BELOW THE MAP */}
      <div ref={detailsRef} className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F5ED] text-[#176B43]">
              <MapPin className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-base font-extrabold text-[#172033]">
                {selectedArea ? `Selected Area: ${selectedArea}` : 'All Visible Areas on Map'}
              </h3>
              <p className="text-xs text-[#64748B]">
                {selectionMode
                  ? `Showing complaints from selected ${selectionMode} (${counts.total} matching records)`
                  : 'Select a cluster, hotspot, or marker on the map to narrow this table.'}
              </p>
            </div>
          </div>
          {selectedArea && (
            <button
              type="button"
              onClick={clearSelection}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs font-bold text-[#172033] hover:border-[#176B43]"
            >
              <X className="h-3.5 w-3.5" /> Clear Map Selection
            </button>
          )}
        </div>

        {/* Selected Area Counts */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            { label: 'Total in Area', value: counts.total, color: 'text-[#172033]' },
            { label: 'Registered', value: counts.registered, color: 'text-[#2563EB]' },
            { label: 'In Progress', value: counts.inProgress, color: 'text-[#D97706]' },
            { label: 'Resolved', value: counts.resolved, color: 'text-[#176B43]' },
            { label: 'Reopened', value: counts.reopened, color: 'text-[#DC2626]' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-[#E2E8F0] bg-[#FCFBFC] p-3">
              <div className={`text-xl font-extrabold ${stat.color}`}>{stat.value}</div>
              <div className="text-[11px] font-semibold text-[#64748B]">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Table Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
            <input
              value={tableSearch}
              onChange={(e) => {
                setTableSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search ID, title, area..."
              className="h-10 w-full rounded-xl border border-[#CBD5E1] pl-9 pr-3 text-xs focus:border-[#176B43] focus:outline-none"
            />
          </div>
          <select
            value={tableCategory}
            onChange={(e) => {
              setTableCategory(e.target.value as typeof tableCategory);
              setPage(1);
            }}
            className="h-10 rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-semibold"
          >
            <option value="ALL">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.shortLabel}
              </option>
            ))}
          </select>
          <select
            value={tablePriority}
            onChange={(e) => {
              setTablePriority(e.target.value as typeof tablePriority);
              setPage(1);
            }}
            className="h-10 rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-semibold"
          >
            <option value="ALL">All Priorities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
          <select
            value={tableStatus}
            onChange={(e) => {
              setTableStatus(e.target.value as typeof tableStatus);
              setPage(1);
            }}
            className="h-10 rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-semibold"
          >
            <option value="ALL">All Statuses</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="AWAITING_VERIFICATION">Awaiting Verification</option>
            <option value="RESOLVED">Resolved</option>
            <option value="REOPENED">Reopened</option>
            <option value="ESCALATED">Escalated</option>
          </select>
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto rounded-xl border border-[#E2E8F0] md:block">
          <table className="w-full table-fixed text-left text-xs">
            <thead className="border-b border-[#E2E8F0] bg-[#F7F9F8] uppercase text-[#64748B]">
              <tr>
                <th className="w-[82px] px-2.5 py-2.5">ID</th>
                <th className="w-[58px] px-2 py-2.5">Photo</th>
                <th className="px-2.5 py-2.5">Title</th>
                <th className="w-[125px] px-2.5 py-2.5">Category</th>
                <th className="w-[130px] px-2.5 py-2.5">Location</th>
                <th className="w-[92px] px-2.5 py-2.5">Dept</th>
                <th className="w-[92px] px-2 py-2.5">Priority</th>
                <th className="w-[88px] px-2 py-2.5">Date</th>
                <th className="w-[116px] px-2 py-2.5">Status</th>
                <th className="w-[92px] px-2.5 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F3]">
              {pagedRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-sm text-[#64748B]">
                    No complaints match the current selection and filters.
                  </td>
                </tr>
              ) : (
                pagedRows.map((c) => {
                  const photo = c.attachments.find((a) => a.kind === 'photo')?.url;
                  const dept = departments.find((d) => d.id === c.departmentId);
                  return (
                    <tr key={c.id} className="hover:bg-[#F7F9F8]">
                      <td className="px-3 py-2.5 font-extrabold text-[#176B43]">{c.id}</td>
                      <td className="px-3 py-2.5">
                        {photo ? (
                          <img src={photo} alt={c.title} className="h-9 w-12 rounded-lg object-cover border border-[#E2E8F0]" />
                        ) : (
                          <span className="inline-flex h-9 w-12 items-center justify-center rounded-lg bg-[#F1F5F3] text-[10px] text-[#64748B]">
                            N/A
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 font-semibold text-[#172033] max-w-[200px] truncate">{c.title}</td>
                      <td className="px-3 py-2.5">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#334155]">
                          <CategoryIcon category={c.category} className="h-3.5 w-3.5 text-[#176B43]" />
                          {CATEGORY_MAP[c.category].shortLabel}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-[#64748B]">{c.location.villageOrWard}, {c.location.district}</td>
                      <td className="px-3 py-2.5 text-[#334155] font-medium">{dept?.shortName ?? '—'}</td>
                      <td className="px-3 py-2.5"><PriorityBadge priority={c.priority} /></td>
                      <td className="px-3 py-2.5 text-[#64748B]">{formatDate(c.createdAt)}</td>
                      <td className="px-3 py-2.5"><StatusBadge status={c.status} /></td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => setActiveComplaint(c)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-[11px] font-bold text-[#172033] hover:border-[#176B43] hover:text-[#176B43]"
                        >
                          <Eye className="h-3.5 w-3.5" /> View Details
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="space-y-3 md:hidden">
          {pagedRows.map((c) => {
            const dept = departments.find((d) => d.id === c.departmentId);
            return (
              <div key={c.id} className="rounded-xl border border-[#E2E8F0] p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#176B43]">{c.id}</span>
                  <StatusBadge status={c.status} />
                </div>
                <p className="text-sm font-bold text-[#172033]">{c.title}</p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                  <span className="inline-flex items-center gap-1">
                    <CategoryIcon category={c.category} className="h-3.5 w-3.5 text-[#176B43]" />
                    {CATEGORY_MAP[c.category].shortLabel}
                  </span>
                  <span>· {c.location.district}</span>
                  <span>· {dept?.shortName}</span>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <PriorityBadge priority={c.priority} />
                  <button
                    type="button"
                    onClick={() => setActiveComplaint(c)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#E8F5ED] px-3 py-1.5 text-xs font-bold text-[#0E4F32]"
                  >
                    <Eye className="h-3.5 w-3.5" /> View Details
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {totalPages > 1 && (
          <Pagination
            page={safePage}
            totalItems={filteredTable.length}
            pageSize={PAGE_SIZE}
            onChange={setPage}
          />
        )}
      </div>

      {/* Complaint Detail Modal */}
      <Modal
        open={Boolean(activeComplaint)}
        onClose={() => setActiveComplaint(null)}
        title={activeComplaint ? `${activeComplaint.id} · ${activeComplaint.title}` : 'Complaint Details'}
      >
        {activeComplaint && (
          <div className="space-y-4 text-sm">
            {activeComplaint.attachments.find((a) => a.kind === 'photo')?.url && (
              <img
                src={activeComplaint.attachments.find((a) => a.kind === 'photo')!.url}
                alt={activeComplaint.title}
                className="aspect-[16/9] w-full rounded-xl object-cover border border-[#E2E8F0]"
              />
            )}
            <div className="flex flex-wrap gap-2">
              <PriorityBadge priority={activeComplaint.priority} />
              <StatusBadge status={activeComplaint.status} />
            </div>
            <p className="text-[#334155] leading-relaxed">{activeComplaint.description}</p>
            <dl className="grid grid-cols-2 gap-3 rounded-xl bg-[#F7F9F8] p-3 text-xs">
              <div>
                <dt className="text-[#64748B]">Category</dt>
                <dd className="font-bold text-[#172033]">{CATEGORY_MAP[activeComplaint.category].shortLabel}</dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Department</dt>
                <dd className="font-bold text-[#172033]">
                  {departments.find((d) => d.id === activeComplaint.departmentId)?.name ?? '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Location</dt>
                <dd className="font-bold text-[#172033]">
                  {activeComplaint.location.villageOrWard}, {activeComplaint.location.district}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Coordinates</dt>
                <dd className="font-mono text-[11px] font-semibold text-[#172033]">
                  {activeComplaint.location.lat.toFixed(4)}, {activeComplaint.location.lng.toFixed(4)}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Submitted</dt>
                <dd className="font-bold text-[#172033]">{formatDate(activeComplaint.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Reopen Count</dt>
                <dd className="font-bold text-[#172033]">{activeComplaint.reopenCount}</dd>
              </div>
            </dl>
          </div>
        )}
      </Modal>
    </div>
  );
}
