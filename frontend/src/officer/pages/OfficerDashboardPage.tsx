import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertOctagon,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  Inbox,
  Wrench,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppStore } from '@/store/useAppStore';
import { buildCategoryBreakdown, buildTrendSeries, computePortalStats } from '@/demo/analyticsEngine';
import { CATEGORY_MAP } from '@/demo/departments';
import { PriorityBadge, StatusBadge } from '@/shared/StatusBadge';
import type { OfficerUser } from '@/types';
import { formatDate, formatRelativeTime } from '@/utils/format';
import { cn } from '@/utils/cn';

type TimeRange = 'today' | '1w' | '1m' | 'all';

const TIME_RANGES: Array<{ id: TimeRange; label: string; days: number; title: string }> = [
  { id: 'today', label: 'Today', days: 1, title: 'Today' },
  { id: '1w', label: '1W', days: 7, title: 'Last 7 Days' },
  { id: '1m', label: '1M', days: 30, title: 'Last 30 Days' },
  { id: 'all', label: 'All', days: 30, title: 'All Time' },
];

export function OfficerDashboardPage() {
  const officer = useAppStore((s) => s.getCurrentUser()) as OfficerUser | null;
  const complaints = useAppStore((s) => s.complaints);
  const feedback = useAppStore((s) => s.feedback);
  const escalations = useAppStore((s) => s.escalations);
  const [range, setRange] = useState<TimeRange>('all');

  const activeRange = TIME_RANGES.find((r) => r.id === range) ?? TIME_RANGES[3];

  const cutoffMs = useMemo(() => {
    if (range === 'all') return 0;
    const now = new Date();
    if (range === 'today') {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      return start.getTime();
    }
    const days = range === '1w' ? 7 : 30;
    return now.getTime() - days * 24 * 60 * 60 * 1000;
  }, [range]);

  const scopedComplaints = useMemo(() => {
    if (!officer) return [];
    return complaints.filter((c) => {
      if (c.status === 'DRAFT') return false;
      const ts = new Date(c.createdAt).getTime();
      return Number.isNaN(ts) || ts >= cutoffMs;
    });
  }, [complaints, officer, cutoffMs]);

  const stats = useMemo(() => computePortalStats(scopedComplaints, feedback), [scopedComplaints, feedback]);
  const categoryData = useMemo(() => buildCategoryBreakdown(scopedComplaints), [scopedComplaints]);
  const trendData = useMemo(
    () => buildTrendSeries(scopedComplaints, activeRange.days),
    [scopedComplaints, activeRange.days],
  );

  const priorityQueue = useMemo(() => {
    const rank = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
    return scopedComplaints
      .filter((c) => c.status !== 'RESOLVED' && c.status !== 'DRAFT')
      .sort((a, b) => rank[a.priority] - rank[b.priority] || new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
      .slice(0, 6);
  }, [scopedComplaints]);

  const deptEscalations = useMemo(
    () =>
      escalations
        .filter((e) => {
          if (e.departmentId !== officer?.departmentId || e.status !== 'open') return false;
          const ts = new Date(e.createdAt).getTime();
          return Number.isNaN(ts) || ts >= cutoffMs;
        })
        .slice(0, 4),
    [escalations, officer, cutoffMs],
  );

  const kpis = [
    { label: 'Total Assigned', value: stats.total, icon: ClipboardList, tint: 'bg-[#E8F5ED] text-[#176B43]' },
    { label: 'New / Assigned', value: stats.pending, icon: Inbox, tint: 'bg-blue-50 text-[#2563EB]' },
    { label: 'Work in Progress', value: stats.inProgress, icon: Wrench, tint: 'bg-amber-50 text-[#D97706]' },
    { label: 'Critical Active', value: stats.critical, icon: AlertOctagon, tint: 'bg-red-50 text-[#DC2626]' },
    { label: 'Overdue SLA', value: stats.overdue, icon: Clock, tint: 'bg-rose-50 text-[#DC2626]' },
    { label: 'Resolved', value: stats.resolved, icon: CheckCircle2, tint: 'bg-emerald-50 text-[#0E4F32]' },
  ];

  return (
    <div className="w-full space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold text-[#172033]">Overview</h2>
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label="Filter dashboard by time range"
            className="inline-flex h-[42px] items-center rounded-xl border border-[#E2E8F0] bg-white p-1 shadow-sm"
          >
            {TIME_RANGES.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                aria-pressed={range === opt.id}
                className={cn(
                  'h-full rounded-lg px-3.5 text-xs font-bold transition',
                  range === opt.id
                    ? 'bg-[#176B43] text-white shadow-sm'
                    : 'text-[#475569] hover:bg-[#F1F5F3] hover:text-[#0E4F32]',
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <Link
            to="/officer/complaints"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#176B43] px-4 py-2 text-sm font-bold text-white hover:bg-[#0E4F32]"
          >
            Manage Queue <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-card">
              <div className={`mb-2 inline-flex h-10 w-10 items-center justify-center rounded-xl ${k.tint}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div className="text-2xl font-extrabold text-[#172033]">{k.value}</div>
              <div className="text-xs font-semibold text-[#64748B]">{k.label}</div>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card lg:col-span-7">
          <h2 className="mb-3 text-base font-extrabold text-[#172033]">Resolution Performance ({activeRange.title})</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Bar dataKey="submitted" name="Received" fill="#2563EB" radius={[6, 6, 0, 0]} />
                <Bar dataKey="resolved" name="Resolved" fill="#176B43" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card lg:col-span-5">
          <h2 className="mb-3 text-base font-extrabold text-[#172033]">Department Category Mix</h2>
          <div className="h-64 w-full">
            {categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={categoryData} dataKey="count" nameKey="name" innerRadius={52} outerRadius={86} paddingAngle={3}>
                    {categoryData.map((entry) => (
                      <Cell key={entry.id} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-[#64748B]">No data yet</div>
            )}
          </div>
        </div>
      </div>

      {/* Priority Queue & Escalations */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card lg:col-span-8">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#172033]">Priority Complaint Queue</h2>
            <Link to="/officer/complaints" className="text-xs font-bold text-[#176B43] hover:underline">View All</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="border-b border-[#E2E8F0] text-xs uppercase text-[#64748B]">
                <tr>
                  <th className="py-2.5 pr-3">ID</th>
                  <th className="py-2.5 pr-3">Issue</th>
                  <th className="py-2.5 pr-3">Location</th>
                  <th className="py-2.5 pr-3">Priority</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5">Deadline</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F3]">
                {priorityQueue.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-sm text-[#64748B]">
                      No complaints found for {activeRange.title.toLowerCase()}.
                    </td>
                  </tr>
                ) : (
                  priorityQueue.map((c) => (
                    <tr key={c.id} className="hover:bg-[#F7F9F8]">
                      <td className="py-3 pr-3 font-bold text-[#176B43]">
                        <Link to={`/officer/complaints/${c.id}`} className="hover:underline">{c.id}</Link>
                      </td>
                      <td className="py-3 pr-3 font-medium text-[#172033] max-w-[200px] truncate">{CATEGORY_MAP[c.category].shortLabel}: {c.title}</td>
                      <td className="py-3 pr-3 text-[#64748B]">{c.location.district}</td>
                      <td className="py-3 pr-3"><PriorityBadge priority={c.priority} /></td>
                      <td className="py-3 pr-3"><StatusBadge status={c.status} /></td>
                      <td className={`py-3 text-xs font-semibold ${c.isOverdue ? 'text-[#DC2626]' : 'text-[#64748B]'}`}>
                        {formatDate(c.deadline)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card lg:col-span-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#172033]">Escalation Alerts</h2>
            <Link to="/officer/escalations" className="text-xs font-bold text-[#176B43] hover:underline">Manage</Link>
          </div>
          {deptEscalations.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#64748B]">No open escalations for your department.</p>
          ) : (
            <div className="space-y-2.5">
              {deptEscalations.map((esc) => (
                <Link
                  key={esc.id}
                  to={`/officer/complaints/${esc.complaintId}`}
                  className="block rounded-xl border border-red-200 bg-red-50/70 p-3 hover:bg-red-50"
                >
                  <div className="flex items-center justify-between text-xs font-bold text-[#DC2626]">
                    <span>{esc.complaintId} · {esc.level}</span>
                    <span>{formatRelativeTime(esc.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-xs text-red-900 line-clamp-2">{esc.message}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
