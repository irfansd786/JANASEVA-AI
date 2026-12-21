import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, RotateCcw, Search } from 'lucide-react';
import { getCitizenStatusGroup, useAppStore, type CitizenStatusGroup } from '@/store/useAppStore';
import { CATEGORIES, CATEGORY_MAP } from '@/demo/departments';
import { StatusBadge } from '@/shared/StatusBadge';
import { formatDate } from '@/utils/format';
import type { ComplaintCategoryId } from '@/types';

export function CitizenTablePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const currentUser = useAppStore((s) => s.getCurrentUser());
  const complaints = useAppStore((s) => s.complaints);

  const initialStatus = (searchParams.get('status') as 'all' | CitizenStatusGroup) || 'all';

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CitizenStatusGroup>(
    ['all', 'registered', 'in-progress', 'resolved', 'reopened'].includes(initialStatus) ? initialStatus : 'all',
  );
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | ComplaintCategoryId>('ALL');
  const [dateFilter, setDateFilter] = useState<'ALL' | 'today' | '7d' | '30d'>('ALL');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest'>('newest');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const now = Date.now();
    const nonDraft = complaints.filter((c) => c.status !== 'DRAFT');
    const own = nonDraft.filter((c) => c.citizenId === currentUser?.id);
    const base =
      own.length >= 25
        ? own
        : [...own, ...nonDraft.filter((c) => c.citizenId !== currentUser?.id)].slice(0, Math.max(25, own.length));
    const filtered = base.filter((c) => {
      if (statusFilter !== 'all' && getCitizenStatusGroup(c.status) !== statusFilter) return false;
      if (categoryFilter !== 'ALL' && c.category !== categoryFilter) return false;
      if (dateFilter === 'today') {
        const start = new Date();
        start.setHours(0, 0, 0, 0);
        if (new Date(c.createdAt).getTime() < start.getTime()) return false;
      } else if (dateFilter === '7d' && now - new Date(c.createdAt).getTime() > 7 * 86400000) {
        return false;
      } else if (dateFilter === '30d' && now - new Date(c.createdAt).getTime() > 30 * 86400000) {
        return false;
      }
      if (!q) return true;
      return (
        c.id.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        (c.location.villageOrWard || '').toLowerCase().includes(q) ||
        (c.location.district || '').toLowerCase().includes(q) ||
        CATEGORY_MAP[c.category].defaultLabel.toLowerCase().includes(q)
      );
    });
    return filtered.sort((a, b) =>
      sortBy === 'oldest'
        ? new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [complaints, currentUser?.id, statusFilter, categoryFilter, dateFilter, query, sortBy]);

  const hasActiveFilters = query !== '' || statusFilter !== 'all' || categoryFilter !== 'ALL' || dateFilter !== 'ALL';

  const clearFilters = () => {
    setQuery('');
    setStatusFilter('all');
    setCategoryFilter('ALL');
    setDateFilter('ALL');
    setSortBy('newest');
  };

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/citizen')}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm font-bold text-[#176B43] hover:bg-[#E8F5ED]"
          >
            <ArrowLeft className="h-4 w-4" />
            {t('common.back', 'Back')}
          </button>
          <div>
            <h1 className="text-xl font-extrabold text-[#172033]">All Grievances Table</h1>
          </div>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3.5 text-xs font-bold text-[#475569] hover:bg-[#F7F9F8]"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Filters
          </button>
        )}
      </div>

      {/* Filters Toolbar */}
      <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-[#E2E8F0] bg-white p-3 shadow-card sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('complaints.searchPlaceholder', 'Search by ID, title, or location...')}
            className="h-10 w-full rounded-xl border border-[#CBD5E1] bg-[#F7F9F8] pl-9 pr-3 text-sm focus:border-[#176B43] focus:bg-white focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="h-10 rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#172033]"
        >
          <option value="all">All Statuses</option>
          <option value="registered">{t('grievanceStatus.registered', 'Registered')}</option>
          <option value="in-progress">{t('grievanceStatus.inProgress', 'In Progress')}</option>
          <option value="resolved">{t('grievanceStatus.resolved', 'Resolved')}</option>
          <option value="reopened">{t('grievanceStatus.reopened', 'Reopened')}</option>
        </select>

        <select
          aria-label={t('complaints.allCategories', 'All Categories')}
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as typeof categoryFilter)}
          className="h-10 rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#172033]"
        >
          <option value="ALL">{t('complaints.allCategories', 'All Categories')}</option>
          {CATEGORIES.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {t(cat.labelKey, cat.defaultLabel)}
            </option>
          ))}
        </select>

        <select
          aria-label={t('complaints.allDates', 'All Dates')}
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value as typeof dateFilter)}
          className="h-10 rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#172033]"
        >
          <option value="ALL">{t('complaints.allDates', 'All Dates')}</option>
          <option value="today">{t('complaints.today', 'Today')}</option>
          <option value="7d">{t('complaints.last7d', 'Last 7 Days')}</option>
          <option value="30d">{t('complaints.last30d', 'Last 30 Days')}</option>
        </select>

        <select
          aria-label="Sort order"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          className="h-10 rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#172033]"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
        </select>
      </div>

      {/* Dedicated Excel-Style Table */}
      <div className="overflow-hidden rounded-2xl border border-[#CBD5E1] bg-white shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#CBD5E1] bg-[#F1F5F3] text-[11px] font-bold uppercase tracking-wide text-[#475569]">
                <th className="border-r border-[#E2E8F0] px-3 py-2.5">ID</th>
                <th className="border-r border-[#E2E8F0] px-3 py-2.5">Category</th>
                <th className="border-r border-[#E2E8F0] px-3 py-2.5">Details</th>
                <th className="border-r border-[#E2E8F0] px-3 py-2.5">Location</th>
                <th className="border-r border-[#E2E8F0] px-3 py-2.5">Date</th>
                <th className="border-r border-[#E2E8F0] px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-[#64748B]">
                    {t('complaints.emptyDesc', 'No complaints match this status or filter yet.')}
                  </td>
                </tr>
              ) : (
                rows.map((comp) => {
                  const cat = CATEGORY_MAP[comp.category];
                  const loc = [comp.location.villageOrWard, comp.location.district].filter(Boolean).join(', ');
                  return (
                    <tr key={comp.id} className="hover:bg-[#F7F9F8]">
                      <td className="border-r border-[#E2E8F0] px-3 py-2.5 font-extrabold text-[#176B43] whitespace-nowrap">
                        {comp.id}
                      </td>
                      <td className="border-r border-[#E2E8F0] px-3 py-2.5 font-semibold text-[#172033] whitespace-nowrap">
                        {t(cat.labelKey, cat.shortLabel)}
                      </td>
                      <td className="border-r border-[#E2E8F0] px-3 py-2.5 text-[#334155] max-w-[300px] truncate">
                        {comp.title}
                      </td>
                      <td className="border-r border-[#E2E8F0] px-3 py-2.5 text-[#64748B] whitespace-nowrap">
                        {loc || '—'}
                      </td>
                      <td className="border-r border-[#E2E8F0] px-3 py-2.5 text-[#64748B] whitespace-nowrap">
                        {formatDate(comp.createdAt)}
                      </td>
                      <td className="border-r border-[#E2E8F0] px-3 py-2.5 whitespace-nowrap">
                        <StatusBadge status={comp.status} />
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <Link
                          to={`/citizen/track/${comp.id}`}
                          className="inline-flex rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1 text-[11px] font-bold text-[#172033] hover:bg-[#E8F5ED]"
                        >
                          {t('complaints.viewDetails', 'View Details')}
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
