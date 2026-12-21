import type { Complaint, ComplaintCategoryId, GeoLocation, MasterIncident, SystemSettings } from '@/types';
import { haversineMeters } from '@/utils/cn';

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 2),
  );
}

export function textSimilarity(a: string, b: string): number {
  const ta = tokenize(a);
  const tb = tokenize(b);
  if (ta.size === 0 || tb.size === 0) return 0;
  let overlap = 0;
  for (const tok of ta) {
    if (tb.has(tok)) overlap += 1;
  }
  const union = new Set([...ta, ...tb]).size;
  return union === 0 ? 0 : overlap / union;
}

export interface DuplicateCandidate {
  incidentId: string;
  complaintId: string;
  title: string;
  score: number;
  distanceMeters: number;
  reasons: string[];
  linkedCount: number;
  status: string;
}

export function detectDuplicates(params: {
  category: ComplaintCategoryId;
  description: string;
  location: GeoLocation;
  incidents: MasterIncident[];
  complaints: Complaint[];
  settings: SystemSettings;
}): DuplicateCandidate[] {
  const { category, description, location, incidents, complaints, settings } = params;
  const results: DuplicateCandidate[] = [];
  const now = Date.now();

  for (const inc of incidents) {
    if (inc.status === 'RESOLVED') continue; // Closed incidents are recurring patterns, not active duplicates
    const sameCategory = inc.category === category;
    const distanceMeters = haversineMeters(location.lat, location.lng, inc.location.lat, inc.location.lng);
    const sameDistrict = inc.location.district.toLowerCase() === location.district.toLowerCase();
    const ageDays = (now - new Date(inc.createdAt).getTime()) / (1000 * 60 * 60 * 24);

    if (distanceMeters > settings.duplicateDistanceMeters && !sameDistrict) continue;
    if (ageDays > 45) continue;

    const primary = complaints.find((c) => c.id === inc.primaryComplaintId);
    const sim = primary ? textSimilarity(description, `${primary.title} ${primary.description} ${primary.translatedText ?? ''}`) : 0;

    let score = 0;
    const reasons: string[] = [];

    if (sameCategory) {
      score += 0.42;
      reasons.push('Same civic issue category');
    }
    if (distanceMeters <= settings.duplicateDistanceMeters) {
      const distScore = Math.max(0.15, 0.38 * (1 - distanceMeters / (settings.duplicateDistanceMeters + 1)));
      score += distScore;
      reasons.push(`Within ${distanceMeters < 1000 ? `${distanceMeters} m` : `${(distanceMeters / 1000).toFixed(1)} km`} of active incident`);
    } else if (sameDistrict && inc.location.mandal.toLowerCase() === location.mandal.toLowerCase()) {
      score += 0.2;
      reasons.push(`Same mandal (${inc.location.mandal})`);
    }
    if (sim >= 0.12) {
      score += Math.min(0.28, sim * 0.65);
      reasons.push(`Similar description (${Math.round(sim * 100)}% word overlap)`);
    }

    if (score >= settings.duplicateSimilarityThreshold && (sameCategory || sim >= 0.25)) {
      results.push({
        incidentId: inc.id,
        complaintId: inc.primaryComplaintId,
        title: inc.title,
        score: Math.min(0.98, Math.round(score * 100) / 100),
        distanceMeters,
        reasons,
        linkedCount: inc.linkedComplaintIds.length,
        status: inc.status,
      });
    }
  }

  return results.sort((a, b) => b.score - a.score).slice(0, 3);
}
