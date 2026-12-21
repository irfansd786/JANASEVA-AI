import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, MapPin, Search, X } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { CATEGORIES, CATEGORY_MAP } from '@/demo/departments';
import { IncidentMap } from '@/shared/IncidentMap';
import { CategoryIcon } from '@/shared/CategoryIcon';
import { PriorityBadge, StatusBadge } from '@/shared/StatusBadge';
import { TimestampedPhoto } from '@/shared/TimestampedPhoto';
import { Pagination } from '@/shared/Pagination';
import { FilterSelect } from '@/shared/FilterSelect';
import { formatDate } from '@/utils/format';
import type { Complaint, ComplaintCategoryId, ComplaintStatus, OfficerUser, PriorityLevel } from '@/types';

const PAGE_SIZE = 8;

export function OfficerMapPage() {
  const officer = useAppStore((s) => s.getCurrentUser()) as OfficerUser | null;
  const complaints = useAppStore((s) => s.complaints);
  const detailsRef = useRef<HTMLDivElement>(null);

  // Top map filters
  const [catFilter, setCatFilter] = useState<'ALL' | ComplaintCategoryId>('ALL');
  const [prioFilter, setPrioFilter] = useState<'ALL' | PriorityLevel>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ComplaintStatus>('ALL');

  // Map selection state
  const [selectedArea, setSelectedArea] = useState<string | null>(null);
  const [selectionMode, setSelectionMode] = useState<'cluster' | 'heatmap' | 'marker' | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string> | null>(null);

  // Table search/filter state
  const [tableSearch, setTableSearch] = useState('');
  const [page, setPage] = useState(1);

  // Scope strictly to officer's assigned complaints or authorized department/jurisdiction
  const scopedToOfficer = useMemo(() => {
    return complaints.filter((c) => {
      if (!officer) return true;
      const inDept = c.departmentId === officer.departmentId;
      const directlyAssigned = c.assignedOfficerId === officer.id;
      const inJurisdiction =
        !officer.jurisdictionDistricts?.length ||
        officer.jurisdictionDistricts.includes(c.location.district);
      return directlyAssigned || (inDept && inJurisdiction);
    });
  }, [complaints, officer]);

  const mapVisible = useMemo(() => {
    return scopedToOfficer.filter((c) => {
      if (catFilter !== 'ALL' && c.category !== catFilter) return false;
      if (prioFilter !== 'ALL' && c.priority !== prioFilter) return false;
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      return true;
    });
  }, [scopedToOfficer, catFilter, prioFilter, statusFilter]);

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

  const scopedRecords = useMemo(() => {
    if (!selectedIds) return mapVisible;
    return mapVisible.filter((c) => selectedIds.has(c.id));
  }, [mapVisible, selectedIds]);

  const filteredTable = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    return scopedRecords.filter((c) => {
      if (!q) return true;
      const hay = `${c.id} ${c.title} ${c.location.district} ${c.location.villageOrWard} ${CATEGORY_MAP[c.category]?.shortLabel ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [scopedRecords, tableSearch]);

  const totalPages = Math.max(1, Math.ceil(filteredTable.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedRows = filteredTable.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="w-full space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#172033]">Incident Map</h2>
          <p className="text-xs text-[#64748B]">
            Click any cluster, heatmap hotspot, or marker to view assigned complaints below the map ({mapVisible.length} points).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <FilterSelect
            ariaLabel="Filter by category"
            value={catFilter}
            onChange={(val) => {
              setCatFilter(val as typeof catFilter);
              clearSelection();
            }}
            className="w-44"
            options={[
              { value: 'ALL', label: 'All Categories' },
              ...CATEGORIES.map((c) => ({ value: c.id, label: c.shortLabel })),
            ]}
          />
          <FilterSelect
            ariaLabel="Filter by priority"
            value={prioFilter}
            onChange={(val) => {
              setPrioFilter(val as typeof prioFilter);
              clearSelection();
            }}
            className="w-36"
            options={[
              { value: 'ALL', label: 'All Priorities' },
              { value: 'CRITICAL', label: 'Critical' },
              { value: 'HIGH', label: 'High' },
              { value: 'MEDIUM', label: 'Medium' },
              { value: 'LOW', label: 'Low' },
            ]}
          />
          <FilterSelect
            ariaLabel="Filter by status"
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val as typeof statusFilter);
              clearSelection();
            }}
            className="w-44"
            options={[
              { value: 'ALL', label: 'All Statuses' },
              { value: 'SUBMITTED', label: 'Submitted' },
              { value: 'ASSIGNED', label: 'Assigned' },
              { value: 'IN_PROGRESS', label: 'In Progress' },
              { value: 'AWAITING_VERIFICATION', label: 'Awaiting Verification' },
              { value: 'RESOLVED', label: 'Resolved' },
              { value: 'REOPENED', label: 'Reopened' },
              { value: 'ESCALATED', label: 'Escalated' },
            ]}
          />
        </div>
      </div>

      {/* Full-width Map reusing the shared IncidentMap component */}
      <IncidentMap
        complaints={mapVisible}
        showHeatmapToggle
        selectedAreaName={selectedArea}
        onSelectCluster={handleSelectCluster}
        onSelectComplaint={handleSelectMarker}
        heightClass="h-[480px]"
      />

      {/* Complaint Details BELOW THE MAP */}
      <div ref={detailsRef} className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-card sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8F5ED] text-[#176B43]">
              <MapPin className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-extrabold text-[#172033]">
                {selectedArea ? `Selected Area: ${selectedArea}` : 'All Assigned Area Complaints'}
              </h3>
              <p className="text-[11px] text-[#64748B]">
                {selectionMode
                  ? `Showing ${scopedRecords.length} complaints from selected ${selectionMode}`
                  : `${scopedRecords.length} matching records in your department / jurisdiction`}
              </p>
            </div>
          </div>
          {selectedArea && (
            <button
              type="button"
              onClick={clearSelection}
              className="inline-flex items-center gap-1 rounded-xl border border-[#CBD5E1] px-3 py-1.5 text-xs font-bold text-[#172033] hover:border-[#176B43]"
            >
              <X className="h-3.5 w-3.5" /> Clear Selection
            </button>
          )}
        </div>

        {/* Search bar */}
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
          <input
            value={tableSearch}
            onChange={(e) => {
              setTableSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search complaint ID, title, area..."
            className="h-9 w-full rounded-xl border border-[#CBD5E1] bg-white pl-9 pr-3 text-xs focus:border-[#176B43] focus:outline-none"
          />
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto rounded-xl border border-[#E2E8F0] md:block">
          <table className="w-full min-w-[900px] text-left text-xs">
            <thead className="border-b border-[#E2E8F0] bg-[#F7F9F8] uppercase text-[#64748B]">
              <tr>
                <th className="px-3 py-2.5">ID</th>
                <th className="px-3 py-2.5">Photo</th>
                <th className="px-3 py-2.5">Title</th>
                <th className="px-3 py-2.5">Category</th>
                <th className="px-3 py-2.5">Location</th>
                <th className="px-3 py-2.5">Priority</th>
                <th className="px-3 py-2.5">Date</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F3]">
              {pagedRows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-xs text-[#64748B]">
                    No assigned complaints match the current selection and filters.
                  </td>
                </tr>
              ) : (
                pagedRows.map((c) => {
                  const photo = c.attachments.find((a) => a.kind === 'photo');
                  return (
                    <tr key={c.id} className="hover:bg-[#F7F9F8]">
                      <td className="px-3 py-2 font-extrabold text-[#176B43]">{c.id}</td>
                      <td className="px-3 py-2">
                        {photo ? (
                          <TimestampedPhoto
                            attachment={photo}
                            alt={c.title}
                            compact
                            className="h-9 w-12 rounded-lg border border-[#E2E8F0]"
                          />
                        ) : (
                          <span className="inline-flex h-9 w-12 items-center justify-center rounded-lg bg-[#F1F5F3] text-[10px] text-[#64748B]">
                            N/A
                          </span>
                        )}
                      </td>
                      <td className="max-w-[210px] truncate px-3 py-2 font-semibold text-[#172033]">{c.title}</td>
                      <td className="px-3 py-2">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#334155]">
                          <CategoryIcon category={c.category} className="h-3.5 w-3.5 text-[#176B43]" />
                          {CATEGORY_MAP[c.category]?.shortLabel ?? c.category}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-[#64748B]">
                        {c.location.villageOrWard}, {c.location.district}
                      </td>
                      <td className="px-3 py-2">
                        <PriorityBadge priority={c.priority} />
                      </td>
                      <td className="px-3 py-2 text-[#64748B]">{formatDate(c.createdAt)}</td>
                      <td className="px-3 py-2">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="px-3 py-2 text-right">
                        <Link
                          to={`/officer/complaints/${c.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] px-2.5 py-1 text-[11px] font-bold text-[#172033] hover:border-[#176B43] hover:text-[#176B43]"
                        >
                          <Eye className="h-3.5 w-3.5" /> View Details
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="space-y-2.5 md:hidden">
          {pagedRows.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#64748B]">
              No assigned complaints match the current selection.
            </p>
          ) : (
            pagedRows.map((c) => (
              <div key={c.id} className="rounded-xl border border-[#E2E8F0] p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#176B43]">{c.id}</span>
                  <StatusBadge status={c.status} />
                </div>
                <p className="text-sm font-bold text-[#172033]">{c.title}</p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                  <span className="inline-flex items-center gap-1">
                    <CategoryIcon category={c.category} className="h-3.5 w-3.5 text-[#176B43]" />
                    {CATEGORY_MAP[c.category]?.shortLabel}
                  </span>
                  <span>· {c.location.villageOrWard}, {c.location.district}</span>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <PriorityBadge priority={c.priority} />
                  <Link
                    to={`/officer/complaints/${c.id}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#E8F5ED] px-2.5 py-1 text-xs font-bold text-[#0E4F32]"
                  >
                    <Eye className="h-3.5 w-3.5" /> View Details
                  </Link>
                </div>
              </div>
            ))
          )}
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
    </div>
  );
}
