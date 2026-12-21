import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppStore } from '@/store/useAppStore';
import { buildDepartmentPerformance, computePortalStats } from '@/demo/analyticsEngine';

export function AdminAnalyticsPage() {
  const complaints = useAppStore((s) => s.complaints);
  const departments = useAppStore((s) => s.departments);
  const feedback = useAppStore((s) => s.feedback);

  const stats = useMemo(() => computePortalStats(complaints, feedback), [complaints, feedback]);
  const deptPerf = useMemo(() => buildDepartmentPerformance(complaints, departments, feedback), [complaints, departments, feedback]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#172033]">Performance Analytics</h1>
        <p className="text-sm text-[#64748B]">SLA compliance, resolution speed, verification rate, and reopening benchmarks.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4"><div className="text-xs text-[#64748B]">Avg Resolution Time</div><div className="text-2xl font-extrabold text-[#172033]">{stats.avgResolutionHours}h</div></div>
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4"><div className="text-xs text-[#64748B]">Verification Rate</div><div className="text-2xl font-extrabold text-[#176B43]">{stats.citizenVerificationRate}%</div></div>
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4"><div className="text-xs text-[#64748B]">Avg Citizen Rating</div><div className="text-2xl font-extrabold text-[#D97706]">{stats.avgRating} / 5</div></div>
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4"><div className="text-xs text-[#64748B]">Reopened Cases</div><div className="text-2xl font-extrabold text-[#DC2626]">{stats.reopened}</div></div>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card">
        <h2 className="mb-3 text-sm font-extrabold text-[#172033]">SLA Compliance (%) &amp; Reopen Rate (%) by Department</h2>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={deptPerf}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="slaCompliance" name="SLA Compliance %" fill="#176B43" radius={[6, 6, 0, 0]} />
              <Bar dataKey="reopenRate" name="Reopen Rate %" fill="#DC2626" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
