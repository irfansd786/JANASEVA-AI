import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertOctagon,
  CheckCircle2,
  ClipboardList,
  Clock,
  Layers,
  RefreshCcw,
  ShieldCheck,
  Timer,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppStore } from '@/store/useAppStore';
import {
  buildCategoryBreakdown,
  buildDepartmentPerformance,
  buildDistrictBreakdown,
  buildTrendSeries,
  computePortalStats,
  filterByDateRange,
  type DateRangeKey,
} from '@/demo/analyticsEngine';
import { IncidentMap } from '@/shared/IncidentMap';
import { PriorityBadge, StatusBadge } from '@/shared/StatusBadge';
import { CATEGORY_MAP } from '@/demo/departments';

export function AdminDashboardPage() {
  const complaints = useAppStore((s) => s.complaints);
  const incidents = useAppStore((s) => s.incidents);
  const departments = useAppStore((s) => s.departments);
  const feedback = useAppStore((s) => s.feedback);

  const [range, setRange] = useState<DateRangeKey>('30d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const filtered = useMemo(
    () => filterByDateRange(complaints, range, customStart, customEnd),
    [complaints, range, customStart, customEnd],
  );
  const stats = useMemo(() => computePortalStats(filtered, feedback), [filtered, feedback]);
  const trendData = useMemo(() => buildTrendSeries(filtered, range === '7d' ? 7 : 14), [filtered, range]);
  const categoryData = useMemo(() => buildCategoryBreakdown(filtered), [filtered]);
  const deptData = useMemo(() => buildDepartmentPerformance(filtered, departments, feedback), [filtered, departments, feedback]);
  const districtData = useMemo(() => buildDistrictBreakdown(filtered), [filtered]);

  const criticalList = useMemo(
    () => filtered.filter((c) => c.priority === 'CRITICAL' && c.status !== 'RESOLVED').slice(0, 6),
    [filtered],
  );

  const kpis = [
    { label: 'Total Complaints', value: stats.total, icon: ClipboardList, tint: 'bg-[#E8F5ED] text-[#176B43]' },
    { label: 'Unique Incidents', value: incidents.length, icon: Layers, tint: 'bg-blue-50 text-[#2563EB]' },
    { label: 'Pending / Active', value: stats.pending + stats.inProgress, icon: Clock, tint: 'bg-amber-50 text-[#D97706]' },
    { label: 'Critical Open', value: stats.critical, icon: AlertOctagon, tint: 'bg-red-50 text-[#DC2626]' },
    { label: 'Resolved', value: stats.resolved, icon: CheckCircle2, tint: 'bg-emerald-50 text-[#0E4F32]' },
    { label: 'Citizen Verified', value: `${stats.citizenVerificationRate}%`, icon: ShieldCheck, tint: 'bg-teal-50 text-teal-700' },
    { label: 'Reopened', value: stats.reopened, icon: RefreshCcw, tint: 'bg-rose-50 text-[#DC2626]' },
    { label: 'Avg Resolution', value: `${stats.avgResolutionHours}h`, icon: Timer, tint: 'bg-indigo-50 text-indigo-700' },
  ];

  return (
    <div className="w-full space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#172033]">Overview</h2>
          <p className="text-sm text-[#64748B]">Dynamic KPIs and analytics calculated from current platform records.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(['today', '7d', '30d', 'all', 'custom'] as DateRangeKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setRange(key)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                range === key ? 'border-[#176B43] bg-[#176B43] text-white' : 'border-[#CBD5E1] bg-white text-[#475569] hover:border-[#176B43]'
              }`}
            >
              {key === 'today' ? 'Today' : key === '7d' ? 'Last 7d' : key === '30d' ? 'Last 30d' : key === 'all' ? 'All Time' : 'Custom'}
            </button>
          ))}
        </div>
      </div>

      {range === 'custom' && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white p-3 text-xs">
          <label>From <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className="ml-1 rounded-lg border border-[#CBD5E1] px-2 py-1" /></label>
          <label>To <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className="ml-1 rounded-lg border border-[#CBD5E1] px-2 py-1" /></label>
        </div>
      )}

      {/* 8 Dynamic KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-card">
              <div className="flex items-center justify-between">
                <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${k.tint}`}>
                  <Icon className="h-4.5 w-4.5" />
                </span>
              </div>
              <div className="mt-2 text-2xl font-extrabold text-[#172033]">{k.value}</div>
              <div className="text-xs font-semibold text-[#64748B]">{k.label}</div>
            </div>
          );
        })}
      </div>

      {/* Trends + Category Donut + Map */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card lg:col-span-5">
          <h2 className="mb-3 text-sm font-extrabold text-[#172033]">Complaint Trends</h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#64748B' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Area type="monotone" dataKey="submitted" name="Submitted" stroke="#2563EB" fill="#DBEAFE" />
                <Area type="monotone" dataKey="resolved" name="Resolved" stroke="#176B43" fill="#E8F5ED" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card lg:col-span-3">
          <h2 className="mb-3 text-sm font-extrabold text-[#172033]">By Category</h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categoryData} dataKey="count" nameKey="name" innerRadius={44} outerRadius={78} paddingAngle={2}>
                  {categoryData.map((entry) => <Cell key={entry.id} fill={entry.color} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-card lg:col-span-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[#172033]">Andhra Pradesh Map</h2>
            <Link to="/admin/map" className="text-xs font-bold text-[#176B43] hover:underline">Expand</Link>
          </div>
          <IncidentMap complaints={filtered} heightClass="h-60" />
        </div>
      </div>

      {/* Department Performance & District Breakdown */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card lg:col-span-7">
          <h2 className="mb-3 text-sm font-extrabold text-[#172033]">Department Workload &amp; Resolution</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#64748B' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="resolved" name="Resolved" stackId="a" fill="#176B43" />
                <Bar dataKey="pending" name="Pending" stackId="a" fill="#D97706" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card lg:col-span-5">
          <h2 className="mb-3 text-sm font-extrabold text-[#172033]">District-Wise Comparison</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2E8F0] uppercase text-[#64748B]">
                <tr>
                  <th className="py-2">District</th>
                  <th className="py-2">Total</th>
                  <th className="py-2">Resolved</th>
                  <th className="py-2">Critical</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F3]">
                {districtData.map((d) => (
                  <tr key={d.district}>
                    <td className="py-2 font-bold text-[#172033]">{d.district}</td>
                    <td className="py-2">{d.total}</td>
                    <td className="py-2 text-[#176B43] font-semibold">{d.resolved}</td>
                    <td className="py-2 text-[#DC2626] font-semibold">{d.critical}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Critical Incidents Table */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-[#172033]">Recent Critical Incidents</h2>
          <Link to="/admin/complaints" className="text-xs font-bold text-[#176B43] hover:underline">Manage All</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-[#E2E8F0] text-xs uppercase text-[#64748B]">
              <tr>
                <th className="py-2 pr-3">ID</th>
                <th className="py-2 pr-3">Issue</th>
                <th className="py-2 pr-3">District</th>
                <th className="py-2 pr-3">Department</th>
                <th className="py-2 pr-3">Priority</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F3]">
              {criticalList.map((c) => (
                <tr key={c.id} className="hover:bg-[#F7F9F8]">
                  <td className="py-2.5 pr-3 font-bold text-[#176B43]">{c.id}</td>
                  <td className="py-2.5 pr-3 font-medium text-[#172033] max-w-[260px] truncate">{CATEGORY_MAP[c.category].shortLabel}: {c.title}</td>
                  <td className="py-2.5 pr-3 text-[#64748B]">{c.location.district}</td>
                  <td className="py-2.5 pr-3 text-xs font-semibold text-[#334155]">{departments.find((d) => d.id === c.departmentId)?.shortName}</td>
                  <td className="py-2.5 pr-3"><PriorityBadge priority={c.priority} /></td>
                  <td className="py-2.5"><StatusBadge status={c.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
