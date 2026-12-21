import type { Complaint, ComplaintCategoryId, Department, OfficerUser, SystemSettings } from '@/types';

export interface RoutingDecision {
  departmentId: string;
  assignedOfficerId?: string;
  needsManualReview: boolean;
  reason: string;
}

export function routeComplaint(params: {
  category: ComplaintCategoryId;
  district: string;
  departments: Department[];
  officers: OfficerUser[];
  existingComplaints: Complaint[];
  settings: SystemSettings;
}): RoutingDecision {
  const { category, district, departments, officers, existingComplaints, settings } = params;

  const preferredDeptId = settings.categoryRoutingRules[category];
  const dept =
    departments.find((d) => d.id === preferredDeptId && d.active) ??
    departments.find((d) => d.active && d.categories.includes(category)) ??
    departments.find((d) => d.active);

  if (!dept) {
    return {
      departmentId: 'dept-infra',
      needsManualReview: true,
      reason: 'No active department matched this category; routed to manual administrator review.',
    };
  }

  const eligibleOfficers = officers.filter(
    (o) => o.active && o.departmentId === dept.id && (o.jurisdictionDistricts.includes(district) || o.jurisdictionDistricts.length === 0),
  );

  const fallbackOfficers = officers.filter((o) => o.active && o.departmentId === dept.id);
  const pool = eligibleOfficers.length > 0 ? eligibleOfficers : fallbackOfficers;

  if (pool.length === 0) {
    return {
      departmentId: dept.id,
      needsManualReview: true,
      reason: `${dept.name} has no active officer in ${district}; flagged for manual assignment.`,
    };
  }

  // Pick officer with lowest active workload for balanced routing
  const loadMap = new Map<string, number>();
  for (const o of pool) loadMap.set(o.id, 0);
  for (const c of existingComplaints) {
    if (c.assignedOfficerId && loadMap.has(c.assignedOfficerId) && c.status !== 'RESOLVED' && c.status !== 'DRAFT') {
      loadMap.set(c.assignedOfficerId, (loadMap.get(c.assignedOfficerId) ?? 0) + 1);
    }
  }

  const chosen = [...pool].sort((a, b) => (loadMap.get(a.id) ?? 0) - (loadMap.get(b.id) ?? 0))[0];
  const matchedJurisdiction = eligibleOfficers.length > 0;

  return {
    departmentId: dept.id,
    assignedOfficerId: chosen.id,
    needsManualReview: !matchedJurisdiction,
    reason: matchedJurisdiction
      ? `Matched ${dept.name} rule for "${category}" in ${district}; assigned to ${chosen.fullName} (lowest active load: ${loadMap.get(chosen.id) ?? 0}).`
      : `Matched ${dept.name} for "${category}", but no officer is scoped strictly to ${district}; assigned ${chosen.fullName} pending review.`,
  };
}
