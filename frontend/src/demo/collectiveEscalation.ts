import type {
  CollectiveEscalationRules,
  Complaint,
  MasterIncident,
} from '@/types';
import { textSimilarity } from './duplicateEngine';

export const DEFAULT_COLLECTIVE_RULES: CollectiveEscalationRules = {
  publicServiceThreshold: 10,
  educationThreshold: 100,
  matchingPeriodDays: 30,
  requireUniqueContributors: true,
  urgentIssueEscalationEnabled: true,
  manualEscalationReviewEnabled: true,
};

export const PUBLIC_SERVICE_SUBCATEGORIES = [
  'Staff unavailability',
  'Unnecessary service delays',
  'Applications not processed',
  'Poor behaviour towards citizens',
  'Repeated visits without resolution',
  'Lack of proper guidance',
  'Poor office management',
  'Suspected corruption or misconduct',
  'Other service issues',
] as const;

export const GOVERNMENT_DEPARTMENTS_LIST = [
  'Revenue Department (MRO / Tahsildar)',
  'Municipal Administration',
  'Panchayat Raj & Rural Development',
  'Civil Supplies (Ration)',
  'Transport (RTA)',
  'Registration & Stamps',
  'Electricity Distribution',
  'Water Supply Board',
  'Social Welfare',
  'Health & Medical Office',
  'Other Government Department',
] as const;

export const EDUCATION_INSTITUTION_TYPES = [
  'Government primary school',
  'Government high school',
  'Government junior college',
  'Government degree college',
  'Government polytechnic',
  'Government ITI',
  'Government residential school',
  'Government student hostel',
  'Other government educational institution',
] as const;

export const EDUCATION_SUBCATEGORIES = {
  infrastructure: [
    'Damaged classrooms',
    'Damaged roofs and walls',
    'Insufficient benches and desks',
    'Poor toilet facilities',
    'Drinking water problems',
    'Electricity problems',
    'Poor classroom ventilation',
    'Laboratory equipment problems',
    'Library facility problems',
    'Playground maintenance',
    'Hostel infrastructure problems',
    'Accessibility problems',
  ],
  food_nutrition: [
    'Poor food quality',
    'Insufficient food quantity',
    'Unhygienic cooking facilities',
    'Irregular food distribution',
    'Suspected spoiled food',
    'Mid-day meal problems',
    'Hostel food problems',
    'Poor drinking water quality',
  ],
  educational_service: [
    'Staff unavailability',
    'Insufficient teaching facilities',
    'Lack of learning materials',
    'Poor institution maintenance',
    'Other student welfare issues',
  ],
} as const;

const URGENT_SAFETY_KEYWORDS = [
  'food poisoning',
  'spoiled food',
  'contaminated food',
  'unsafe building',
  'collapsing',
  'collapsed roof',
  'falling ceiling',
  'serious sanitation',
  'mistreatment',
  'abuse',
  'harassment',
  'electric shock',
  'exposed live wire',
  'hospitalized',
  'vomiting',
  'unconscious',
  'ఫుడ్ పాయిజనింగ్',
  'కలుషిత ఆహారం',
  'కూలిపోతున్న భవనం',
  'వేధింపు',
  'फूड पॉइजनिंग',
  'खराब भोजन',
  'असुरक्षित भवन',
  'दुर्व्यवहार',
];

/** Normalizes an office or institution name + location into a deterministic entity identifier. */
export function buildNormalizedEntityId(
  prefix: 'OFF' | 'EDU',
  name: string,
  mandal: string,
  district: string,
): string {
  const clean = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9\p{L}]+/gu, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 28);
  return `${prefix}-${clean(district || 'ap')}-${clean(mandal || 'area')}-${clean(name || 'entity')}`;
}

/**
 * Rule-based urgent safety exception check (no external AI call).
 * Urgent student welfare issues bypass the 100-person automatic threshold for immediate confidential review.
 */
export function detectUrgentSafetyException(params: {
  subcategory: string;
  description: string;
}): { isUrgent: boolean; reason?: string } {
  const hay = `${params.subcategory} ${params.description}`.toLowerCase();
  if (params.subcategory.toLowerCase().includes('spoiled food')) {
    return { isUrgent: true, reason: 'Suspected spoiled food flagged for immediate confidential safety review.' };
  }
  const matched = URGENT_SAFETY_KEYWORDS.find((kw) => hay.includes(kw.toLowerCase()));
  if (matched) {
    return {
      isUrgent: true,
      reason: `Urgent safety keyword detected ("${matched}") — eligible for immediate confidential review without waiting for collective threshold.`,
    };
  }
  return { isUrgent: false };
}

/**
 * Checks for suspicious repeated reporting from the same citizen account within 24 hours.
 * Never auto-rejects complaints; flags for human administrative review only.
 */
export function detectSuspiciousReportingPattern(params: {
  citizenId: string;
  entityId: string;
  existingComplaints: Complaint[];
  nowIso: string;
}): { flagged: boolean; reason: string } {
  const nowMs = new Date(params.nowIso).getTime();
  const dayMs = 24 * 60 * 60 * 1000;
  const recentSameEntity = params.existingComplaints.filter((c) => {
    if (c.citizenId !== params.citizenId) return false;
    const cEntity = c.publicServiceDetails?.officeId ?? c.educationDetails?.institutionId;
    if (cEntity !== params.entityId) return false;
    return Math.abs(nowMs - new Date(c.createdAt).getTime()) <= dayMs;
  });

  if (recentSameEntity.length >= 2) {
    return {
      flagged: true,
      reason: `${recentSameEntity.length + 1} reports from the same account for this office/institution within 24h. Flagged for human review; unique contributor count is unaffected.`,
    };
  }
  return { flagged: false, reason: '' };
}

export interface CollectiveGroupingResult {
  matchedIncident: MasterIncident | null;
  uniqueContributorIds: string[];
  threshold: number;
  thresholdReached: boolean;
  newlyReachedThreshold: boolean;
  isUrgentSafetyException: boolean;
  assignedHigherAuthority: string;
  entityType: 'government_office' | 'educational_institution';
  entityId: string;
  entityName: string;
  subcategory: string;
  matchingMechanism: 'rule_based_entity_location_keyword';
}

/**
 * Transparent rule-based collective grouping & escalation engine.
 * - Matches strictly by normalized office/institution ID (never merges different schools/colleges just because they share a district).
 * - Uses configurable matching period (default 30 days).
 * - Counts distinct contributing citizen IDs (repeated reports from the same account never inflate the count).
 */
export function evaluateCollectiveEscalation(params: {
  newComplaint: Complaint;
  existingComplaints: Complaint[];
  existingIncidents: MasterIncident[];
  rules?: CollectiveEscalationRules;
}): CollectiveGroupingResult | null {
  const { newComplaint, existingComplaints, existingIncidents } = params;
  const rules = params.rules ?? DEFAULT_COLLECTIVE_RULES;

  const isPublicService = newComplaint.category === 'public_service_accountability';
  const isEducation = newComplaint.category === 'education_welfare';
  if (!isPublicService && !isEducation) return null;

  const entityType = isPublicService ? 'government_office' : 'educational_institution';
  const entityId = isPublicService
    ? newComplaint.publicServiceDetails?.officeId ??
      buildNormalizedEntityId(
        'OFF',
        newComplaint.publicServiceDetails?.officeName ?? newComplaint.location.landmark ?? 'office',
        newComplaint.location.mandal,
        newComplaint.location.district,
      )
    : newComplaint.educationDetails?.institutionId ??
      buildNormalizedEntityId(
        'EDU',
        newComplaint.educationDetails?.institutionName ?? newComplaint.location.landmark ?? 'institution',
        newComplaint.location.mandal,
        newComplaint.location.district,
      );

  const entityName = isPublicService
    ? newComplaint.publicServiceDetails?.officeName ?? 'Government Office'
    : newComplaint.educationDetails?.institutionName ?? 'Educational Institution';

  const subcategory = isPublicService
    ? newComplaint.publicServiceDetails?.subcategory ?? 'Other service issues'
    : newComplaint.educationDetails?.subcategory ?? 'Other student welfare issues';

  const threshold = isPublicService ? rules.publicServiceThreshold : rules.educationThreshold;
  const assignedHigherAuthority = isPublicService
    ? 'District Vigilance & Accountability Supervisory Officer (Independent)'
    : 'District Education & Student Welfare Supervisory Authority';

  const windowMs = Math.max(1, rules.matchingPeriodDays) * 86400000;
  const nowMs = new Date(newComplaint.createdAt).getTime();

  // Match only existing collective incidents with the EXACT same entityId within the 30-day window
  // (never combines unrelated institutions just because they share a district).
  const candidateIncidents = existingIncidents.filter((inc) => {
    if (inc.status === 'RESOLVED') return false;
    if (inc.category !== newComplaint.category) return false;
    if (inc.collective?.entityId !== entityId) return false;
    const latestMs = new Date(inc.collective.latestReportedAt || inc.updatedAt).getTime();
    if (nowMs - latestMs > windowMs) return false;
    // Match by same subcategory or rule-based description similarity
    if (inc.collective.subcategory.toLowerCase() === subcategory.toLowerCase()) return true;
    const sim = textSimilarity(
      newComplaint.description,
      `${inc.title} ${inc.collective.subcategory} ${inc.collective.recurringSummary}`,
    );
    return sim >= 0.2;
  });

  const matchedIncident = candidateIncidents[0] ?? null;

  // Gather distinct verified citizen IDs across all linked complaints in the matched incident + this complaint
  const linkedIds = new Set<string>(matchedIncident ? matchedIncident.linkedComplaintIds : []);
  linkedIds.add(newComplaint.id);

  const uniqueSet = new Set<string>();
  for (const c of existingComplaints) {
    if (linkedIds.has(c.id)) {
      uniqueSet.add(c.citizenId);
    }
  }
  uniqueSet.add(newComplaint.citizenId);

  const uniqueContributorIds = [...uniqueSet];
  const previouslyReached = Boolean(matchedIncident?.collective?.thresholdReached);
  const thresholdReached = uniqueContributorIds.length >= threshold;
  const newlyReachedThreshold = thresholdReached && !previouslyReached;

  const isUrgentSafetyException =
    rules.urgentIssueEscalationEnabled &&
    Boolean(newComplaint.isUrgentSafetyCase || newComplaint.educationDetails?.urgentSafetyException);

  return {
    matchedIncident,
    uniqueContributorIds,
    threshold,
    thresholdReached,
    newlyReachedThreshold,
    isUrgentSafetyException,
    assignedHigherAuthority,
    entityType,
    entityId,
    entityName,
    subcategory,
    matchingMechanism: 'rule_based_entity_location_keyword',
  };
}
