import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Search } from 'lucide-react';
import { getCitizenStatusGroup, useAppStore, type CitizenStatusGroup } from '@/store/useAppStore';
import { CATEGORIES, CATEGORY_MAP } from '@/demo/departments';
import { StatusBadge } from '@/shared/StatusBadge';
import { CategoryIcon } from '@/shared/CategoryIcon';
import { EmptyState } from '@/shared/EmptyState';
import { StoredImage } from '@/citizen/components/StoredMedia';
import { formatDate } from '@/utils/format';
import type { ComplaintCategoryId, MediaAttachment } from '@/types';

interface MyComplaintsPageProps {
  statusGroup?: CitizenStatusGroup;
}

const GROUP_TITLES: Record<CitizenStatusGroup, string> = {
  registered: 'grievanceStatus.registered',
  'in-progress': 'grievanceStatus.inProgress',
  resolved: 'grievanceStatus.resolved',
  reopened: 'grievanceStatus.reopened',
};

export function MyComplaintsPage({ statusGroup }: MyComplaintsPageProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const currentUser = useAppStore((s) => s.getCurrentUser());
  const complaints = useAppStore((s) => s.complaints);
  const evidence = useAppStore((s) => s.evidence);

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | ComplaintCategoryId>('ALL');
  const [dateFilter, setDateFilter] = useState<'ALL' | 'today' | '7d' | '30d'>('ALL');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const now = Date.now();
    return complaints
      .filter((c) => {
        if (c.citizenId !== currentUser?.id || c.status === 'DRAFT') return false;
        if (statusGroup && getCitizenStatusGroup(c.status) !== statusGroup) return false;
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
          (c.location.district || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [complaints, currentUser?.id, statusGroup, categoryFilter, dateFilter, query]);

  const heading = statusGroup
    ? t(GROUP_TITLES[statusGroup], statusGroup)
    : t('complaints.title', 'My Complaints');

  return (
    <div className="w-full space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/citizen')}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm font-bold text-[#176B43] hover:bg-[#E8F5ED]"
          >
            <ArrowLeft className="h-4 w-4" />
            {t('common.back', 'Back')}
          </button>
          <div>
            <h1 className="text-2xl font-extrabold text-[#172033]">{heading}</h1>
            <p className="text-xs text-[#64748B]">{filtered.length}</p>
          </div>
        </div>
        <Link
          to="/citizen/report/text"
          className="inline-flex min-h-[44px] items-center rounded-2xl bg-[#176B43] px-5 py-2 text-sm font-bold text-white hover:bg-[#0E4F32]"
        >
          {t('home.reportProblem', 'Report a Problem')}
        </Link>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('complaints.searchPlaceholder', 'Search by ID, title, or location...')}
            className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-white pl-10 pr-4 text-sm focus:border-[#176B43] focus:outline-none"
          />
        </div>
        <select
          aria-label={t('complaints.allCategories', 'All Categories')}
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'ALL' | ComplaintCategoryId)}
          className="h-11 rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm font-medium text-[#172033]"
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
          className="h-11 rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm font-medium text-[#172033]"
        >
          <option value="ALL">{t('complaints.allDates', 'All Dates')}</option>
          <option value="today">{t('complaints.today', 'Today')}</option>
          <option value="7d">{t('complaints.last7d', 'Last 7 Days')}</option>
          <option value="30d">{t('complaints.last30d', 'Last 30 Days')}</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={t('complaints.emptyTitle', 'No complaints found')}
          description={t('complaints.emptyDesc', 'No complaints match this status or filter yet.')}
          action={
            <Link
              to="/citizen/report/text"
              className="inline-flex min-h-[46px] items-center rounded-2xl bg-[#176B43] px-6 py-2.5 text-sm font-bold text-white"
            >
              {t('home.reportProblem', 'Report a Problem')}
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((comp) => {
            const cat = CATEGORY_MAP[comp.category];
            const rawPhoto = comp.attachments.find((a) => a.kind === 'photo' || a.kind === 'video');
            const photo: MediaAttachment = rawPhoto ?? {
              id: `BEFORE-FALLBACK-${comp.id}`,
              name: `${comp.category}-before.jpg`,
              mimeType: 'image/jpeg',
              sizeBytes: 64000,
              url: cat.image,
              fingerprint: `fp-before-fallback-${comp.id}`,
              capturedAt: comp.createdAt,
              persisted: true,
              isDemoAsset: true,
              kind: 'photo',
            };
            const isDoneOrPendingVerify = comp.status === 'RESOLVED' || comp.status === 'AWAITING_VERIFICATION';
            const afterEv = isDoneOrPendingVerify
              ? evidence.find((e) => e.complaintId === comp.id && e.type === 'officer_after' && e.attachments[0])
              : undefined;
            const uploadedAfter = afterEv?.attachments[0];
            const afterPhoto: MediaAttachment | null = isDoneOrPendingVerify
              ? (uploadedAfter && !uploadedAfter.isDemoAsset
                  ? uploadedAfter
                  : {
                      id: `AFTER-SECTOR-${comp.id}`,
                      name: `${comp.category}-after.jpg`,
                      mimeType: 'image/jpeg',
                      sizeBytes: 86000,
                      url: cat.afterImage || cat.image,
                      fingerprint: `fp-after-sector-${comp.id}`,
                      capturedAt: uploadedAfter?.capturedAt || comp.resolvedAt || comp.updatedAt || comp.createdAt,
                      persisted: true,
                      isDemoAsset: true,
                      kind: 'photo',
                    })
              : null;
            const loc = [comp.location.villageOrWard, comp.location.district].filter(Boolean).join(', ');
            return (
              <Link
                key={comp.id}
                to={`/citizen/track/${comp.id}`}
                className="flex flex-col gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-card transition hover:border-[#176B43] sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  {photo && afterPhoto ? (
                    <div className="flex shrink-0 items-center gap-1.5">
                      <figure className="relative h-16 w-16 overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F1F5F3]">
                        <StoredImage
                          attachment={photo}
                          alt={`Before: ${comp.title}`}
                          className="h-full w-full object-cover"
                        />
                        <figcaption className="absolute inset-x-0 bottom-0 bg-black/60 py-0.5 text-center text-[9px] font-bold text-white">
                          Before
                        </figcaption>
                      </figure>
                      <figure className="relative h-16 w-16 overflow-hidden rounded-xl border-2 border-[#176B43] bg-[#E8F5ED]">
                        <StoredImage
                          attachment={afterPhoto}
                          alt={`After: ${comp.title}`}
                          className="h-full w-full object-cover"
                        />
                        <figcaption className="absolute inset-x-0 bottom-0 bg-[#176B43]/90 py-0.5 text-center text-[9px] font-bold text-white">
                          After
                        </figcaption>
                      </figure>
                    </div>
                  ) : photo ? (
                    <StoredImage
                      attachment={photo}
                      alt={comp.title}
                      className="h-18 w-18 shrink-0 rounded-xl object-cover bg-[#F1F5F3]"
                    />
                  ) : (
                    <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[#E8F5ED] text-[#176B43]">
                      <CategoryIcon category={comp.category} className="h-7 w-7" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-extrabold text-[#176B43]">{comp.id}</span>
                      <StatusBadge status={comp.status} />
                    </div>
                    <h2 className="truncate text-base font-bold text-[#172033]">{comp.title}</h2>
                    <p className="truncate text-xs text-[#64748B]">
                      {t(cat.labelKey, cat.defaultLabel)}
                      {loc ? ` · ${loc}` : ''}
                      {` · ${formatDate(comp.createdAt)}`}
                    </p>
                  </div>
                </div>
                <span className="inline-flex min-h-[42px] shrink-0 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-bold text-[#172033]">
                  {t('complaints.viewDetails', 'View Details')}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
