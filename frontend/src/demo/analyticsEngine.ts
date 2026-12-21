import type {
  CitizenFeedback,
  Complaint,
  ComplaintCategoryId,
  Department,
  PortalStatsSummary,
  PreventiveRecommendation,
} from '@/types';
import { hoursBetween } from '@/utils/format';
import { CATEGORY_MAP } from './departments';

export type DateRangeKey = 'today' | '7d' | '30d' | 'all' | 'custom';

export function filterByDateRange(
  complaints: Complaint[],
  range: DateRangeKey,
  customStart?: string,
  customEnd?: string,
): Complaint[] {
  if (range === 'all') return complaints;
  const now = Date.now();
  if (range === 'today') {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    return complaints.filter((c) => new Date(c.createdAt).getTime() >= startOfDay.getTime());
  }
  if (range === '7d') {
    return complaints.filter((c) => now - new Date(c.createdAt).getTime() <= 7 * 86400000);
  }
  if (range === '30d') {
    return complaints.filter((c) => now - new Date(c.createdAt).getTime() <= 30 * 86400000);
  }
  if (range === 'custom') {
    const s = customStart ? new Date(customStart).getTime() : 0;
    const e = customEnd ? new Date(customEnd).getTime() + 86399999 : Infinity;
    return complaints.filter((c) => {
      const t = new Date(c.createdAt).getTime();
      return t >= s && t <= e;
    });
  }
  return complaints;
}

export function computePortalStats(complaints: Complaint[], feedback: CitizenFeedback[]): PortalStatsSummary {
  const nonDraft = complaints.filter((c) => c.status !== 'DRAFT');
  const total = nonDraft.length;
  const resolvedList = nonDraft.filter((c) => c.status === 'RESOLVED');
  const pending = nonDraft.filter((c) => ['SUBMITTED', 'UNDER_REVIEW', 'ASSIGNED'].includes(c.status)).length;
  const inProgress = nonDraft.filter((c) => c.status === 'IN_PROGRESS').length;
  const awaitingVerification = nonDraft.filter((c) => c.status === 'AWAITING_VERIFICATION').length;
  const reopened = nonDraft.filter((c) => c.status === 'REOPENED' || c.reopenCount > 0).length;
  const critical = nonDraft.filter((c) => c.priority === 'CRITICAL' && c.status !== 'RESOLVED').length;
  const overdue = nonDraft.filter((c) => c.isOverdue && c.status !== 'RESOLVED').length;
  const escalated = nonDraft.filter((c) => c.status === 'ESCALATED').length;

  const avgResolutionHours =
    resolvedList.length > 0
      ? Math.round(
          (resolvedList.reduce((sum, c) => sum + hoursBetween(c.createdAt, c.resolvedAt ?? c.updatedAt), 0) /
            resolvedList.length) *
            10,
        ) / 10
      : 0;

  const complaintIds = new Set(nonDraft.map((c) => c.id));
  const relevantFeedback = feedback.filter((f) => complaintIds.has(f.complaintId));
  const solvedFeedback = relevantFeedback.filter((f) => f.solved).length;
  const citizenVerificationRate =
    relevantFeedback.length > 0 ? Math.round((solvedFeedback / relevantFeedback.length) * 100) : 0;

  const rated = relevantFeedback.filter((f) => typeof f.rating === 'number');
  const avgRating =
    rated.length > 0 ? Math.round((rated.reduce((sum, f) => sum + (f.rating ?? 0), 0) / rated.length) * 10) / 10 : 0;

  return {
    total,
    pending,
    inProgress,
    awaitingVerification,
    resolved: resolvedList.length,
    reopened,
    critical,
    overdue,
    escalated,
    avgResolutionHours,
    citizenVerificationRate,
    avgRating,
  };
}

export function buildTrendSeries(complaints: Complaint[], days = 14) {
  const buckets: Array<{ date: string; submitted: number; resolved: number; reopened: number }> = [];
  const now = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    buckets.push({
      date: label,
      submitted: complaints.filter((c) => c.createdAt.slice(0, 10) === key).length,
      resolved: complaints.filter((c) => (c.resolvedAt ?? '').slice(0, 10) === key).length,
      reopened: complaints.filter((c) => c.reopenCount > 0 && c.updatedAt.slice(0, 10) === key).length,
    });
  }
  return buckets;
}

export function buildCategoryBreakdown(complaints: Complaint[]) {
  const map = new Map<ComplaintCategoryId, number>();
  for (const c of complaints) {
    if (c.status === 'DRAFT') continue;
    map.set(c.category, (map.get(c.category) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([id, count]) => ({
      id,
      name: CATEGORY_MAP[id].shortLabel,
      count,
      color: CATEGORY_MAP[id].color,
    }))
    .sort((a, b) => b.count - a.count);
}

export function buildDepartmentPerformance(complaints: Complaint[], departments: Department[], feedback: CitizenFeedback[]) {
  return departments.map((dept) => {
    const items = complaints.filter((c) => c.departmentId === dept.id && c.status !== 'DRAFT');
    const resolved = items.filter((c) => c.status === 'RESOLVED');
    const overdue = items.filter((c) => c.isOverdue && c.status !== 'RESOLVED').length;
    const reopened = items.filter((c) => c.reopenCount > 0).length;
    const deptFb = feedback.filter((f) => f.departmentId === dept.id);
    const rated = deptFb.filter((f) => typeof f.rating === 'number');
    const avgRating =
      rated.length > 0 ? Math.round((rated.reduce((s, f) => s + (f.rating ?? 0), 0) / rated.length) * 10) / 10 : 0;
    const avgHours =
      resolved.length > 0
        ? Math.round(
            (resolved.reduce((s, c) => s + hoursBetween(c.createdAt, c.resolvedAt ?? c.updatedAt), 0) / resolved.length) *
              10,
          ) / 10
        : 0;
    const slaCompliance =
      items.length > 0 ? Math.round(((items.length - overdue) / items.length) * 100) : 100;

    return {
      id: dept.id,
      name: dept.shortName,
      fullName: dept.name,
      total: items.length,
      resolved: resolved.length,
      pending: items.length - resolved.length,
      overdue,
      reopened,
      avgHours,
      slaCompliance,
      avgRating,
      reopenRate: items.length > 0 ? Math.round((reopened / items.length) * 100) : 0,
    };
  });
}

export function buildDistrictBreakdown(complaints: Complaint[]) {
  const map = new Map<string, { district: string; total: number; resolved: number; critical: number; reopened: number }>();
  for (const c of complaints) {
    if (c.status === 'DRAFT') continue;
    const key = c.location.district;
    const entry = map.get(key) ?? { district: key, total: 0, resolved: 0, critical: 0, reopened: 0 };
    entry.total += 1;
    if (c.status === 'RESOLVED') entry.resolved += 1;
    if (c.priority === 'CRITICAL') entry.critical += 1;
    if (c.reopenCount > 0) entry.reopened += 1;
    map.set(key, entry);
  }
  return [...map.values()].sort((a, b) => b.total - a.total);
}

/** Rule-based recurrence analysis distinguishing repeated closures/history from single active duplicates. */
export function computePreventiveRecommendations(
  complaints: Complaint[],
  existingStatuses: Record<string, PreventiveRecommendation['status']> = {},
): PreventiveRecommendation[] {
  const groups = new Map<string, Complaint[]>();
  for (const c of complaints) {
    if (c.status === 'DRAFT') continue;
    const key = `${c.location.district}|${c.location.mandal}|${c.category}`;
    const arr = groups.get(key) ?? [];
    arr.push(c);
    groups.set(key, arr);
  }

  const recommendations: PreventiveRecommendation[] = [];
  for (const [key, items] of groups.entries()) {
    const resolvedOrReopened = items.filter((c) => c.status === 'RESOLVED' || c.reopenCount > 0);
    if (items.length < 3 && resolvedOrReopened.length < 2) continue;
    const sorted = [...items].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    const spanDays =
      (new Date(sorted[sorted.length - 1].createdAt).getTime() - new Date(sorted[0].createdAt).getTime()) / 86400000;
    const avgDaysBetween = Math.max(1, Math.round(spanDays / Math.max(1, sorted.length - 1)));
    const first = sorted[0];
    const id = `PREV-${key.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 14)}`;
    const reopenBonus = items.reduce((s, c) => s + c.reopenCount, 0) * 10;
    const riskScore = Math.min(99, Math.round(items.length * 14 + reopenBonus + (avgDaysBetween < 10 ? 15 : 5)));

    const actionByCategory: Record<ComplaintCategoryId, string> = {
      drainage: 'Full pre-monsoon desilting, silt-trap installation, and culvert gradient inspection.',
      roads: 'Core base strength audit, waterproofing seal coat, and permanent pothole resurfacing.',
      water: 'Pressure testing of feeder lines, valve gasket replacement, and leak audit.',
      garbage: 'Increase collection frequency, add segregated covered bins, and assign morning supervisor check.',
      streetlights: 'Replace aging drivers/timers with weatherproof LED fixtures and inspect feeder cables.',
      electricity: 'Thermographic load balancing check on local transformer and insulation replacement.',
      transportation: 'Shelter structural safety check, timetable display update, and lighting audit.',
      buildings: 'Structural seepage inspection, drainage slope check, and electrical safety audit.',
      parks: 'Tree canopy pruning, drainage check along walking paths, and bench repair cycle.',
      public_health: 'Vector control fogging schedule and sanitation audit near affected wards.',
      administration: 'Review counter staffing, pending citizen files, and SLA turnaround time.',
      town_planning: 'Field boundary survey and encroachment compliance inspection.',
      public_service_accountability: 'Independent supervisory inspection of office staffing, application backlog, and citizen service guidance.',
      education_welfare: 'Higher education/school administration audit of infrastructure, drinking water, nutrition hygiene, and student safety.',
      other: 'Joint ward-level engineering walkthrough and citizen feedback check.',
    };

    recommendations.push({
      id,
      locationKey: key,
      district: first.location.district,
      mandal: first.location.mandal,
      category: first.category,
      recurrenceCount: items.length,
      avgDaysBetween,
      lastIncidentDate: sorted[sorted.length - 1].createdAt,
      evidenceComplaintIds: sorted.map((c) => c.id),
      suggestedInspection: actionByCategory[first.category],
      recommendedDepartmentId: CATEGORY_MAP[first.category].departmentId,
      riskScore,
      status: existingStatuses[id] ?? 'proposed',
      updatedAt: new Date().toISOString(),
    });
  }

  return recommendations.sort((a, b) => b.riskScore - a.riskScore);
}
