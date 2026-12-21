import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Download } from 'lucide-react';
import * as XLSX from 'xlsx';
import { useAppStore } from '@/store/useAppStore';
import { buildDepartmentPerformance, buildDistrictBreakdown } from '@/demo/analyticsEngine';
import { AP_LOCATIONS } from '@/demo/users';
import { CATEGORY_MAP } from '@/demo/departments';
import type { ComplaintStatus } from '@/types';

type ReportType =
  | 'all_complaints'
  | 'department_performance'
  | 'officer_performance'
  | 'resolved_complaints'
  | 'pending_complaints'
  | 'reopened_complaints'
  | 'district_complaints'
  | 'recurring_issues'
  | 'citizen_feedback';

const REPORT_META: Record<ReportType, { label: string; sheetName: string; filePrefix: string }> = {
  all_complaints: { label: 'All Complaints', sheetName: 'All Complaints', filePrefix: 'JANASEVA_Complaints_Report' },
  department_performance: { label: 'Department Performance', sheetName: 'Department Performance', filePrefix: 'JANASEVA_Department_Performance' },
  officer_performance: { label: 'Officer Performance', sheetName: 'Officer Performance', filePrefix: 'JANASEVA_Officer_Performance' },
  resolved_complaints: { label: 'Resolved Complaints', sheetName: 'Resolved Complaints', filePrefix: 'JANASEVA_Resolved_Complaints' },
  pending_complaints: { label: 'Pending Complaints', sheetName: 'Pending Complaints', filePrefix: 'JANASEVA_Pending_Complaints' },
  reopened_complaints: { label: 'Reopened Complaints', sheetName: 'Reopened Complaints', filePrefix: 'JANASEVA_Reopened_Complaints' },
  district_complaints: { label: 'District-wise Complaints', sheetName: 'District Breakdown', filePrefix: 'JANASEVA_District_Report' },
  recurring_issues: { label: 'Recurring Issues', sheetName: 'Recurring Issues', filePrefix: 'JANASEVA_Recurring_Issues' },
  citizen_feedback: { label: 'Citizen Feedback', sheetName: 'Citizen Feedback', filePrefix: 'JANASEVA_Citizen_Feedback' },
};

function computeColumnWidths(rows: Array<Record<string, unknown>>): XLSX.ColInfo[] {
  if (rows.length === 0) return [];
  const keys = Object.keys(rows[0]);
  return keys.map((k) => {
    let maxLen = k.length;
    for (const r of rows.slice(0, 200)) {
      const val = r[k] == null ? '' : String(r[k]);
      if (val.length > maxLen) maxLen = val.length;
    }
    return { wch: Math.min(46, Math.max(12, maxLen + 3)) };
  });
}

export function AdminReportsPage() {
  const complaints = useAppStore((s) => s.complaints);
  const incidents = useAppStore((s) => s.incidents);
  const departments = useAppStore((s) => s.departments);
  const officers = useAppStore((s) => s.officers);
  const feedback = useAppStore((s) => s.feedback);

  const [reportType, setReportType] = useState<ReportType>('all_complaints');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [districtFilter, setDistrictFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ComplaintStatus>('ALL');
  const [message, setMessage] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);

  const filteredComplaints = useMemo(
    () =>
      complaints.filter((c) => {
        const d = c.createdAt.slice(0, 10);
        if (dateFrom && d < dateFrom) return false;
        if (dateTo && d > dateTo) return false;
        if (deptFilter !== 'ALL' && c.departmentId !== deptFilter) return false;
        if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
        if (districtFilter !== 'ALL' && c.location.district !== districtFilter) return false;
        return true;
      }),
    [complaints, dateFrom, dateTo, deptFilter, statusFilter, districtFilter],
  );

  const reportRows = useMemo<Array<Record<string, string | number>>>(() => {
    const deptName = (id: string) => departments.find((d) => d.id === id)?.name ?? id;

    switch (reportType) {
      case 'all_complaints':
        return filteredComplaints.map((c) => ({
          'Complaint ID': c.id,
          Title: c.title,
          Category: CATEGORY_MAP[c.category]?.shortLabel ?? c.category,
          Department: deptName(c.departmentId),
          District: c.location.district,
          Location: c.location.villageOrWard,
          Priority: c.priority,
          Status: c.status,
          'Created Date': c.createdAt.slice(0, 10),
          'Resolved Date': c.resolvedAt ? c.resolvedAt.slice(0, 10) : '',
          'Reopen Count': c.reopenCount,
        }));

      case 'resolved_complaints':
        return filteredComplaints
          .filter((c) => c.status === 'RESOLVED')
          .map((c) => ({
            'Complaint ID': c.id,
            Title: c.title,
            Category: CATEGORY_MAP[c.category]?.shortLabel ?? c.category,
            Department: deptName(c.departmentId),
            District: c.location.district,
            'Created Date': c.createdAt.slice(0, 10),
            'Resolved Date': c.resolvedAt ? c.resolvedAt.slice(0, 10) : '',
            'Reopen Count': c.reopenCount,
          }));

      case 'pending_complaints':
        return filteredComplaints
          .filter((c) => c.status !== 'RESOLVED')
          .map((c) => ({
            'Complaint ID': c.id,
            Title: c.title,
            Category: CATEGORY_MAP[c.category]?.shortLabel ?? c.category,
            Department: deptName(c.departmentId),
            District: c.location.district,
            Priority: c.priority,
            Status: c.status,
            'Created Date': c.createdAt.slice(0, 10),
            Deadline: c.deadline.slice(0, 10),
            Overdue: c.isOverdue ? 'Yes' : 'No',
          }));

      case 'reopened_complaints':
        return filteredComplaints
          .filter((c) => c.status === 'REOPENED' || c.reopenCount > 0)
          .map((c) => ({
            'Complaint ID': c.id,
            Title: c.title,
            Category: CATEGORY_MAP[c.category]?.shortLabel ?? c.category,
            Department: deptName(c.departmentId),
            District: c.location.district,
            Status: c.status,
            'Reopen Count': c.reopenCount,
            'Updated Date': c.updatedAt.slice(0, 10),
          }));

      case 'department_performance':
        return buildDepartmentPerformance(filteredComplaints, departments, feedback).map((p) => ({
          Department: p.fullName,
          Total: p.total,
          Resolved: p.resolved,
          Pending: p.pending,
          Overdue: p.overdue,
          'SLA Compliance %': p.slaCompliance,
          'Avg Resolution (hrs)': p.avgHours,
          'Avg Rating': p.avgRating,
        }));

      case 'officer_performance':
        return officers
          .filter((o) => deptFilter === 'ALL' || o.departmentId === deptFilter)
          .map((o) => {
            const mine = filteredComplaints.filter((c) => c.assignedOfficerId === o.id);
            const resolved = mine.filter((c) => c.status === 'RESOLVED').length;
            return {
              'Officer ID': o.employeeCode,
              Name: o.fullName,
              Designation: o.designation,
              Department: deptName(o.departmentId),
              Status: o.active ? 'Active' : 'Inactive',
              'Assigned Complaints': mine.length,
              Resolved: resolved,
              Pending: mine.length - resolved,
            };
          });

      case 'district_complaints':
        return buildDistrictBreakdown(filteredComplaints).map((g) => ({
          District: g.district,
          Total: g.total,
          Resolved: g.resolved,
          Critical: g.critical,
          Reopened: g.reopened,
        }));

      case 'recurring_issues':
        return incidents
          .filter((inc) => inc.isRecurringPattern || inc.linkedComplaintIds.length > 1)
          .filter((inc) => districtFilter === 'ALL' || inc.location.district === districtFilter)
          .map((inc) => ({
            'Incident ID': inc.id,
            Title: inc.title,
            Category: CATEGORY_MAP[inc.category]?.shortLabel ?? inc.category,
            District: inc.location.district,
            'Linked Complaints': inc.linkedComplaintIds.length,
            'Previous Closures': inc.previousClosureCount,
            Priority: inc.priority,
            Status: inc.status,
            'Created Date': inc.createdAt.slice(0, 10),
          }));

      case 'citizen_feedback':
        return feedback
          .filter((f) => {
            if (deptFilter !== 'ALL' && f.departmentId !== deptFilter) return false;
            const d = f.createdAt.slice(0, 10);
            if (dateFrom && d < dateFrom) return false;
            if (dateTo && d > dateTo) return false;
            return true;
          })
          .map((f) => ({
            'Complaint ID': f.complaintId,
            Department: deptName(f.departmentId),
            Solved: f.solved ? 'Yes' : 'No',
            Rating: f.rating ?? 0,
            Comment: f.comment,
            'Reopen Reason': f.reopenReason ?? '',
            Date: f.createdAt.slice(0, 10),
          }));
    }
  }, [reportType, filteredComplaints, departments, officers, incidents, feedback, deptFilter, dateFrom, dateTo, districtFilter]);

  const handleDownloadExcel = () => {
    setMessage(null);
    if (dateFrom && dateTo && dateFrom > dateTo) {
      setMessage({ kind: 'error', text: 'Start date cannot be later than end date.' });
      return;
    }
    if (reportRows.length === 0) {
      setMessage({ kind: 'error', text: 'No matching records are available for the selected filters.' });
      return;
    }

    const meta = REPORT_META[reportType];
    const ws = XLSX.utils.json_to_sheet(reportRows);
    ws['!cols'] = computeColumnWidths(reportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, meta.sheetName.slice(0, 31));
    const dateStamp = new Date().toISOString().slice(0, 10);
    const filename = `${meta.filePrefix}_${dateStamp}.xlsx`;
    XLSX.writeFile(wb, filename);
    setMessage({ kind: 'success', text: `Downloaded ${filename} (${reportRows.length} rows).` });
  };

  return (
    <div className="w-full space-y-4">
      <h2 className="text-xl font-extrabold text-[#172033]">Reports</h2>

      <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-card">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6 lg:items-end">
          <label className="block text-xs font-semibold text-[#334155]">
            Report Type
            <select
              value={reportType}
              onChange={(e) => {
                setReportType(e.target.value as ReportType);
                setMessage(null);
              }}
              className="mt-1 h-10 w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 text-xs font-medium text-[#172033] focus:border-[#176B43] focus:outline-none"
            >
              {(Object.keys(REPORT_META) as ReportType[]).map((key) => (
                <option key={key} value={key}>
                  {REPORT_META[key].label}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-semibold text-[#334155]">
            From Date
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setMessage(null);
              }}
              className="mt-1 h-10 w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 text-xs text-[#172033] focus:border-[#176B43] focus:outline-none"
            />
          </label>

          <label className="block text-xs font-semibold text-[#334155]">
            To Date
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setMessage(null);
              }}
              className="mt-1 h-10 w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 text-xs text-[#172033] focus:border-[#176B43] focus:outline-none"
            />
          </label>

          <label className="block text-xs font-semibold text-[#334155]">
            Department
            <select
              value={deptFilter}
              onChange={(e) => {
                setDeptFilter(e.target.value);
                setMessage(null);
              }}
              className="mt-1 h-10 w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 text-xs font-medium text-[#172033] focus:border-[#176B43] focus:outline-none"
            >
              <option value="ALL">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-semibold text-[#334155]">
            District
            <select
              value={districtFilter}
              onChange={(e) => {
                setDistrictFilter(e.target.value);
                setMessage(null);
              }}
              className="mt-1 h-10 w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 text-xs font-medium text-[#172033] focus:border-[#176B43] focus:outline-none"
            >
              <option value="ALL">All Districts</option>
              {AP_LOCATIONS.map((d) => (
                <option key={d.district} value={d.district}>
                  {d.district}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-semibold text-[#334155]">
            Complaint Status
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as typeof statusFilter);
                setMessage(null);
              }}
              className="mt-1 h-10 w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 text-xs font-medium text-[#172033] focus:border-[#176B43] focus:outline-none"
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
          </label>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#F1F5F3] pt-3">
          <span className="text-xs font-semibold text-[#475569]">
            Matching records: <strong className="text-[#172033]">{reportRows.length}</strong>
          </span>
          <button
            type="button"
            onClick={handleDownloadExcel}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#176B43] px-5 text-xs font-bold text-white transition hover:bg-[#0E4F32] sm:w-auto"
          >
            <Download className="h-4 w-4" /> Download Excel
          </button>
        </div>

        {message && (
          <div
            role="status"
            className={`mt-3 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold ${
              message.kind === 'error'
                ? 'border border-amber-200 bg-amber-50 text-amber-900'
                : 'border border-emerald-200 bg-[#E8F5ED] text-[#0E4F32]'
            }`}
          >
            {message.kind === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
        )}
      </div>

      {/* Live Preview Table of All Matching Report Rows */}
      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-card">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F7F9F8] px-4 py-2.5">
          <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#334155]">
            {REPORT_META[reportType].label} ({reportRows.length})
          </h3>
        </div>
        {reportRows.length === 0 ? (
          <p className="p-8 text-center text-sm text-[#64748B]">
            No matching records found for the selected filters.
          </p>
        ) : (
          <div className="overflow-x-auto max-h-[480px]">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 z-10 border-b border-[#E2E8F0] bg-[#F1F5F3] uppercase text-[#64748B]">
                <tr>
                  {Object.keys(reportRows[0]).map((col) => (
                    <th key={col} className="whitespace-nowrap px-3.5 py-2.5 font-bold">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F3]">
                {reportRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[#F7F9F8]">
                    {Object.values(row).map((val, cIdx) => (
                      <td key={cIdx} className="whitespace-nowrap px-3.5 py-2 text-[#172033]">
                        {val === '' || val == null ? '—' : String(val)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
