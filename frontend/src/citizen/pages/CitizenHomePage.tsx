import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  CheckCircle2,
  ChevronRight,
  FileText,
  Mic,
  PenLine,
  RefreshCcw,
  Users,
  Wrench,
} from 'lucide-react';
import { getCitizenStatusGroup, useAppStore, type CitizenStatusGroup } from '@/store/useAppStore';
import { CATEGORIES, CATEGORY_MAP } from '@/demo/departments';
import { CategoryIcon } from '@/shared/CategoryIcon';
import { StatusBadge } from '@/shared/StatusBadge';
import { formatDate } from '@/utils/format';

export function CitizenHomePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const currentUser = useAppStore((s) => s.getCurrentUser());
  const complaints = useAppStore((s) => s.complaints);
  const resetReportBuffer = useAppStore((s) => s.resetReportBuffer);

  const [selectedGroup, setSelectedGroup] = useState<'all' | CitizenStatusGroup>('all');
  const [userCount, setUserCount] = useState(0);

  useEffect(() => {
    const target = 999;
    const durationMs = 1800;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setUserCount(Math.round(eased * target));
      if (progress < 1) rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const myComplaints = useMemo(() => {
    const seen = new Set<string>();
    const nonDraft = complaints
      .filter((c) => {
        if (c.status === 'DRAFT' || seen.has(c.id)) return false;
        seen.add(c.id);
        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const own = nonDraft.filter((c) => c.citizenId === currentUser?.id);
    if (own.length >= 25) return own;
    const ownIds = new Set(own.map((c) => c.id));
    const extras = nonDraft.filter((c) => !ownIds.has(c.id));
    return [...own, ...extras].slice(0, Math.max(25, own.length));
  }, [complaints, currentUser?.id]);

  const counts = useMemo(() => {
    const out = { registered: 0, 'in-progress': 0, resolved: 0, reopened: 0 };
    for (const c of myComplaints) {
      out[getCitizenStatusGroup(c.status)] += 1;
    }
    return out;
  }, [myComplaints]);

  const tableRows = useMemo(() => {
    if (selectedGroup === 'all') return myComplaints;
    return myComplaints.filter((c) => getCitizenStatusGroup(c.status) === selectedGroup);
  }, [myComplaints, selectedGroup]);

  const visibleTableRows = useMemo(() => tableRows.slice(0, 7), [tableRows]);

  const statusCards: Array<{
    key: CitizenStatusGroup;
    label: string;
    count: number;
    to: string;
    icon: typeof FileText;
    bg: string;
    activeBorder: string;
    border: string;
    iconBg: string;
    numColor: string;
  }> = [
    {
      key: 'registered',
      label: t('grievanceStatus.registered', 'Registered'),
      count: counts.registered,
      to: '/citizen/complaints/registered',
      icon: FileText,
      bg: 'bg-blue-50/80 hover:bg-blue-100/70',
      activeBorder: 'border-[#2563EB] ring-2 ring-blue-200',
      border: 'border-blue-200',
      iconBg: 'bg-blue-100 text-[#2563EB]',
      numColor: 'text-[#1D4ED8]',
    },
    {
      key: 'in-progress',
      label: t('grievanceStatus.inProgress', 'In Progress'),
      count: counts['in-progress'],
      to: '/citizen/complaints/in-progress',
      icon: Wrench,
      bg: 'bg-amber-50/80 hover:bg-amber-100/70',
      activeBorder: 'border-[#D97706] ring-2 ring-amber-200',
      border: 'border-amber-200',
      iconBg: 'bg-amber-100 text-[#D97706]',
      numColor: 'text-[#B45309]',
    },
    {
      key: 'resolved',
      label: t('grievanceStatus.resolved', 'Resolved'),
      count: counts.resolved,
      to: '/citizen/complaints/resolved',
      icon: CheckCircle2,
      bg: 'bg-[#E8F5ED] hover:bg-[#d8efe2]',
      activeBorder: 'border-[#176B43] ring-2 ring-emerald-200',
      border: 'border-emerald-200',
      iconBg: 'bg-emerald-100 text-[#176B43]',
      numColor: 'text-[#0E4F32]',
    },
    {
      key: 'reopened',
      label: t('grievanceStatus.reopened', 'Reopened'),
      count: counts.reopened,
      to: '/citizen/complaints/reopened',
      icon: RefreshCcw,
      bg: 'bg-rose-50/80 hover:bg-rose-100/70',
      activeBorder: 'border-[#DC2626] ring-2 ring-rose-200',
      border: 'border-rose-200',
      iconBg: 'bg-rose-100 text-[#DC2626]',
      numColor: 'text-[#B91C1C]',
    },
  ];

  const handleStartVoice = () => {
    resetReportBuffer();
    navigate('/citizen/report/voice');
  };

  const handleStartText = () => {
    resetReportBuffer();
    navigate('/citizen/report/text');
  };

  return (
    <div className="w-full space-y-8">
      {/* First Frame (Full Viewport): Flush to top/left corners; Text & Buttons on left, 3D AP Map on right */}
      <section className="relative -mx-3 -mt-3 grid grid-cols-1 items-center gap-6 overflow-hidden px-3 py-4 sm:-mx-5 sm:px-5 md:min-h-[calc(100vh-3.5rem)] md:grid-cols-12 md:gap-8 lg:-mx-6 lg:-mt-4 lg:px-6">
        {/* Full-width background layer so the faded family/trees photo reaches right up to the 3D AP map */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 z-0 overflow-hidden"
          style={{
            WebkitMaskImage: 'linear-gradient(to right, rgba(0,0,0,1) 70%, rgba(0,0,0,0) 98%)',
            maskImage: 'linear-gradient(to right, rgba(0,0,0,1) 70%, rgba(0,0,0,0) 98%)',
          }}
        >
          <img
            src="/images/branding/home-family-bg.jpg"
            alt=""
            className="hero-family-img h-full w-full object-cover object-[left_bottom] opacity-30"
          />
        </div>

        <div className="relative z-10 order-2 flex h-full flex-col justify-start gap-8 md:order-1 md:col-span-6 md:py-5">
          {currentUser?.fullName ? (
            <p className="hero-greeting text-sm font-bold text-[#111827] sm:text-base">
              {t('home.greeting', { name: currentUser.fullName, defaultValue: `Hello, ${currentUser.fullName}` })}
            </p>
          ) : (
            <span />
          )}

          <div className="space-y-6 md:pt-4 md:pl-6 lg:pl-8">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#172033] sm:text-3xl lg:text-4xl">
                {t('home.heading', 'Report your problem easily.')}
              </h1>
              <p className="mt-2 max-w-md text-sm text-[#475569] sm:text-base">
                {t('home.subheading', 'Tell us your problem in your own language.')}
              </p>
            </div>

            {/* Compact Side-by-Side Buttons: Icon + Title only */}
            <div aria-label="Report a problem" className="flex flex-row flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleStartVoice}
                className="group inline-flex min-h-[48px] items-center gap-3 rounded-xl bg-[#176B43] px-4 py-2.5 text-left text-white shadow-card transition hover:bg-[#0E4F32]"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15">
                  <Mic className="h-4 w-4" />
                </span>
                <span className="whitespace-nowrap text-sm font-bold sm:text-base">
                  {t('home.speakTitle', 'Speak Your Problem')}
                </span>
              </button>

              <button
                type="button"
                onClick={handleStartText}
                className="group inline-flex min-h-[48px] items-center gap-3 rounded-xl border-2 border-[#176B43]/25 bg-white px-4 py-2.5 text-left text-[#172033] shadow-card transition hover:border-[#176B43] hover:bg-[#E8F5ED]/45"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E8F5ED] text-[#176B43]">
                  <PenLine className="h-4 w-4" />
                </span>
                <span className="whitespace-nowrap text-sm font-bold sm:text-base">
                  {t('home.tellTitle', 'Tell Your Problem')}
                </span>
              </button>
            </div>

            {/* Animated Active Citizens Counter */}
            <div className="inline-flex items-center gap-2 text-[#0E4F32]">
              <Users className="h-6 w-6 text-[#176B43]" />
              <span className="text-2xl font-extrabold tabular-nums sm:text-3xl">
                +{userCount}
              </span>
            </div>
          </div>
        </div>

        {/* Bigger Transparent 3D Andhra Pradesh Map */}
        <div className="relative z-10 order-1 flex items-center justify-center md:order-2 md:col-span-6">
          <img
            src="/images/branding/ap-map.png"
            alt="Andhra Pradesh map"
            className="h-64 w-auto max-w-full object-contain drop-shadow-[0_14px_24px_rgba(15,23,42,0.16)] sm:h-80 md:h-[380px] lg:h-[460px] xl:h-[500px]"
          />
        </div>
      </section>

      {/* Next Frame: My Grievances Summary + Excel-style Details Table */}
      <section aria-labelledby="my-grievances-heading" className="space-y-4 pt-2">
        <div className="flex items-center gap-3">
          <h2 id="my-grievances-heading" className="text-lg font-extrabold text-[#172033] sm:text-xl">
            {t('home.myGrievances', 'My Grievances')}
          </h2>
          {selectedGroup !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedGroup('all')}
              className="rounded-lg bg-[#E8F5ED] px-2.5 py-0.5 text-[11px] font-bold text-[#0E4F32] hover:bg-[#d5ecdf]"
            >
              Show All ({myComplaints.length})
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {statusCards.map((card) => {
            const Icon = card.icon;
            const isSelected = selectedGroup === card.key;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => setSelectedGroup(isSelected ? 'all' : card.key)}
                className={`flex min-h-[72px] items-center justify-between rounded-2xl border-2 px-4 py-3.5 text-left shadow-card transition sm:min-h-[82px] sm:px-5 ${card.bg} ${isSelected ? card.activeBorder : card.border}`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${card.iconBg}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="truncate text-sm font-bold text-[#172033]">{card.label}</span>
                </div>
                <span className={`text-2xl font-extrabold tabular-nums sm:text-3xl ${card.numColor}`}>
                  {card.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Excel-style Details Table (7 rows max on Home + See More button) */}
        <div className="overflow-hidden rounded-2xl border border-[#CBD5E1] bg-white shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#CBD5E1] bg-[#F1F5F3] text-[11px] font-bold uppercase tracking-wide text-[#475569]">
                  <th className="border-r border-[#E2E8F0] px-3 py-2">ID</th>
                  <th className="border-r border-[#E2E8F0] px-3 py-2">Category</th>
                  <th className="border-r border-[#E2E8F0] px-3 py-2">Details</th>
                  <th className="border-r border-[#E2E8F0] px-3 py-2">Location</th>
                  <th className="border-r border-[#E2E8F0] px-3 py-2">Date</th>
                  <th className="border-r border-[#E2E8F0] px-3 py-2">Status</th>
                  <th className="px-3 py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody key={selectedGroup} className="divide-y divide-[#E2E8F0]">
                {visibleTableRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-sm text-[#64748B]">
                      {t('home.noComplaints', "You haven't reported any problems yet.")}
                    </td>
                  </tr>
                ) : (
                  visibleTableRows.map((comp) => {
                    const cat = CATEGORY_MAP[comp.category];
                    const loc = [comp.location.villageOrWard, comp.location.district].filter(Boolean).join(', ');
                    return (
                      <tr key={comp.id} className="hover:bg-[#F7F9F8]">
                        <td className="border-r border-[#E2E8F0] px-3 py-2 font-extrabold text-[#176B43] whitespace-nowrap">
                          {comp.id}
                        </td>
                        <td className="border-r border-[#E2E8F0] px-3 py-2 font-semibold text-[#172033] whitespace-nowrap">
                          {t(cat.labelKey, cat.shortLabel)}
                        </td>
                        <td className="border-r border-[#E2E8F0] px-3 py-2 text-[#334155] max-w-[260px] truncate">
                          {comp.title}
                        </td>
                        <td className="border-r border-[#E2E8F0] px-3 py-2 text-[#64748B] whitespace-nowrap">
                          {loc || '—'}
                        </td>
                        <td className="border-r border-[#E2E8F0] px-3 py-2 text-[#64748B] whitespace-nowrap">
                          {formatDate(comp.createdAt)}
                        </td>
                        <td className="border-r border-[#E2E8F0] px-3 py-2 whitespace-nowrap">
                          <StatusBadge status={comp.status} />
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap">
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
          {tableRows.length > 7 && (
            <div className="flex items-center justify-between border-t border-[#E2E8F0] bg-[#F7F9F8] px-4 py-2.5">
              <span className="text-xs text-[#64748B]">
                Showing 7 of {tableRows.length} complaints
              </span>
              <Link
                to={selectedGroup === 'all' ? '/citizen/complaints/table' : `/citizen/complaints/table?status=${selectedGroup}`}
                className="inline-flex items-center gap-1 rounded-xl bg-[#176B43] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#0E4F32]"
              >
                See More <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Grievance Categories (All categories, 3 per row, centered icon + label below) */}
      <section aria-labelledby="categories-heading" className="space-y-3 pt-2">
        <div className="flex items-center justify-between gap-2">
          <h2 id="categories-heading" className="text-base font-extrabold text-[#172033]">
            {t('home.grievanceCategories', 'Grievance Categories')}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
          {CATEGORIES.map((cat) => {
            const hasRealPhoto = Boolean(cat.image);
            return (
              <Link
                key={cat.id}
                to={`/citizen/report/category/${cat.id}`}
                className="group flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-[#E2E8F0] bg-white px-4 py-5 text-center shadow-card transition hover:border-[#176B43] hover:bg-[#E8F5ED]/45"
              >
                {hasRealPhoto ? (
                  <img
                    src={cat.image}
                    alt={t(cat.labelKey, cat.defaultLabel)}
                    loading="lazy"
                    className="h-16 w-16 shrink-0 rounded-xl border border-[#E2E8F0] object-cover shadow-sm transition group-hover:scale-105"
                  />
                ) : (
                  <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[#E8F5ED] text-[#0E4F32] transition group-hover:bg-[#176B43] group-hover:text-white">
                    <CategoryIcon category={cat.id} className="h-7 w-7" />
                  </span>
                )}
                <span className="text-sm font-bold leading-snug text-[#172033]">
                  {t(cat.labelKey, cat.defaultLabel)}
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
