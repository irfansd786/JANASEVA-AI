import type { ComplaintCategoryId, PriorityLevel, SystemSettings } from '@/types';

const SEVERITY_TERMS = [
  'overflow',
  'collapse',
  'collapsed',
  'flood',
  'flooding',
  'spark',
  'sparking',
  'shock',
  'live wire',
  'open manhole',
  'sewage',
  'burst',
  'accident',
  'injury',
  'urgent',
  'danger',
  'hazard',
  'emergency',
  'no water',
  'contaminated',
  'foul smell',
  'school',
  'hospital',
  'ambulance',
  'ప్రమాదం',
  'మురుగు',
  'తుఫాను',
  'నీరు లేదు',
  'విద్యుత్ షాక్',
  'खतरा',
  'नाली',
  'पानी नहीं',
  'दुर्घटना',
  'आपात',
];

const ESSENTIAL_SERVICE_CATEGORIES: ComplaintCategoryId[] = ['water', 'drainage', 'electricity'];

export interface PriorityResult {
  priority: PriorityLevel;
  score: number;
  explanation: string[];
  requiresOfficerReview: boolean;
}

export function calculatePriority(params: {
  text: string;
  category: ComplaintCategoryId;
  relatedCount?: number;
  recurrenceCount?: number;
  ageHours?: number;
  settings: SystemSettings;
}): PriorityResult {
  const { text, category, relatedCount = 0, recurrenceCount = 0, ageHours = 0, settings } = params;
  const lower = text.toLowerCase();
  let score = 22;
  const explanation: string[] = ['Base civic grievance score (+22).'];

  if (ESSENTIAL_SERVICE_CATEGORIES.includes(category)) {
    score += 20;
    explanation.push(`Essential civic service disruption category (${category}) (+20).`);
  } else if (category === 'roads' || category === 'streetlights' || category === 'garbage') {
    score += 12;
    explanation.push(`Public safety and hygiene impact category (${category}) (+12).`);
  }

  const hits = SEVERITY_TERMS.filter((term) => lower.includes(term));
  if (hits.length > 0) {
    const bonus = Math.min(30, hits.length * 10);
    score += bonus;
    explanation.push(`Severity/risk indicators detected: ${hits.slice(0, 4).join(', ')} (+${bonus}).`);
  }

  if (lower.includes('school') || lower.includes('hospital') || lower.includes('పాఠశాల') || lower.includes('ఆసుపత్రి') || lower.includes('अस्पताल') || lower.includes('स्कूल')) {
    score += 12;
    explanation.push('Reported near sensitive public facility (school/hospital) (+12).');
  }

  if (recurrenceCount >= 2) {
    const recBonus = Math.min(18, recurrenceCount * 5);
    score += recBonus;
    explanation.push(`Recurring problem pattern at this location (${recurrenceCount} prior reports) (+${recBonus}).`);
  }

  if (relatedCount > 0) {
    const linkBonus = Math.min(12, relatedCount * 3);
    score += linkBonus;
    explanation.push(`Multiple nearby citizens affected (${relatedCount} linked reports, capped so volume alone does not dictate priority) (+${linkBonus}).`);
  }

  if (ageHours > 48) {
    const ageBonus = Math.min(14, Math.floor(ageHours / 24) * 3);
    score += ageBonus;
    explanation.push(`Aging open complaint (${Math.round(ageHours)}h old) (+${ageBonus}).`);
  }

  score = Math.min(100, Math.max(10, score));

  let priority: PriorityLevel = 'LOW';
  if (score >= settings.priorityThresholds.critical) priority = 'CRITICAL';
  else if (score >= settings.priorityThresholds.high) priority = 'HIGH';
  else if (score >= settings.priorityThresholds.medium) priority = 'MEDIUM';

  return {
    priority,
    score,
    explanation,
    requiresOfficerReview: priority === 'CRITICAL',
  };
}
