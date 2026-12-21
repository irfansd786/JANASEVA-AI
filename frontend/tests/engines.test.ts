import { describe, expect, it } from 'vitest';
import { classifyComplaintText, generateAssistantReply } from '@/demo/mockAI';
import { calculatePriority } from '@/demo/priorityEngine';
import { detectDuplicates } from '@/demo/duplicateEngine';
import { routeComplaint } from '@/demo/routingEngine';
import { DEFAULT_SYSTEM_SETTINGS, generateSeedDataset } from '@/demo/complaints';
import { INITIAL_DEPARTMENTS } from '@/demo/departments';
import { INITIAL_OFFICERS } from '@/demo/officers';
import { computePreventiveRecommendations } from '@/demo/analyticsEngine';
import { verifyDemoOtp } from '@/demo/mockAuth';
import { SUPPORTED_LANGUAGES } from '@/i18n/languages';
import { getCitizenStatusGroup } from '@/store/useAppStore';
import { matchAndStripStopCommand } from '@/hooks/useVoiceRecorder';

describe('JANASEVA AI simulated intelligence engines', () => {
  it('classifies English, Telugu, and Hindi civic complaints accurately', () => {
    expect(classifyComplaintText('Huge pothole on the asphalt road near bus stop', 'en').category).toBe('roads');
    expect(classifyComplaintText('మా వీధిలో కాలువ మురుగునీరు పొంగి ప్రవహిస్తోంది', 'te').category).toBe('drainage');
    expect(classifyComplaintText('हमारे मोहल्ले में कचरा नहीं उठाया गया', 'hi').category).toBe('garbage');
    expect(classifyComplaintText('Drinking water pipeline leakage near tap', 'en').category).toBe('water');
  });

  it('scores critical priority with human-readable explanation', () => {
    const res = calculatePriority({
      text: 'Urgent sewage overflow near primary school with foul smell',
      category: 'drainage',
      recurrenceCount: 3,
      settings: DEFAULT_SYSTEM_SETTINGS,
    });
    expect(res.priority).toBe('CRITICAL');
    expect(res.requiresOfficerReview).toBe(true);
    expect(res.explanation.length).toBeGreaterThanOrEqual(3);
  });

  it('detects active nearby duplicate drainage incident in Kothapeta', () => {
    const seed = generateSeedDataset();
    expect(seed.complaints.length).toBeGreaterThanOrEqual(100);
    const matches = detectDuplicates({
      category: 'drainage',
      description: 'Drainage overflow and sewage foul smell near ZP school',
      location: {
        lat: 16.3148,
        lng: 80.4474,
        state: 'Andhra Pradesh',
        district: 'Guntur',
        mandal: 'Guntur East',
        villageOrWard: 'Kothapeta',
        landmark: 'School gate',
        source: 'gps',
      },
      incidents: seed.incidents,
      complaints: seed.complaints,
      settings: DEFAULT_SYSTEM_SETTINGS,
    });
    expect(matches.length).toBeGreaterThanOrEqual(1);
    expect(matches[0].incidentId).toBe('INC-1001');
  });

  it('routes complaints to matching active department and officer', () => {
    const seed = generateSeedDataset();
    const decision = routeComplaint({
      category: 'drainage',
      district: 'Guntur',
      departments: INITIAL_DEPARTMENTS,
      officers: INITIAL_OFFICERS,
      existingComplaints: seed.complaints,
      settings: DEFAULT_SYSTEM_SETTINGS,
    });
    expect(decision.departmentId).toBe('dept-drainage');
    expect(decision.assignedOfficerId).toBeTruthy();
  });

  it('identifies recurring preventive maintenance recommendations', () => {
    const seed = generateSeedDataset();
    const recs = computePreventiveRecommendations(seed.complaints);
    expect(recs.length).toBeGreaterThanOrEqual(3);
    expect(recs[0].riskScore).toBeGreaterThan(0);
  });

  it('answers assistant queries using live complaint records', () => {
    const seed = generateSeedDataset();
    const reply = generateAssistantReply({
      query: 'Status of JS-1001',
      complaints: seed.complaints,
      language: 'en',
    });
    expect(reply.text).toContain('JS-1001');
    expect(reply.actionRoute).toBe('/citizen/track/JS-1001');
  });

  it('verifies only demo OTP 123456', () => {
    expect(verifyDemoOtp('123456')).toBe(true);
    expect(verifyDemoOtp('000000')).toBe(false);
  });

  it('keeps exactly three supported languages (te, hi, en)', () => {
    expect(SUPPORTED_LANGUAGES.map((l) => l.code)).toEqual(['te', 'hi', 'en']);
    expect(SUPPORTED_LANGUAGES.map((l) => l.speechLang)).toEqual(['te-IN', 'hi-IN', 'en-IN']);
  });

  it('starts default citizen cit-01 with zero dummy complaints and zero notifications', () => {
    const seed = generateSeedDataset();
    expect(seed.complaints.filter((c) => c.citizenId === 'cit-01')).toHaveLength(0);
    expect(seed.notifications.filter((n) => n.recipientRole === 'citizen' && n.recipientId === 'cit-01')).toHaveLength(0);
  });

  it('maps every complaint status into a mutually exclusive citizen status group', () => {
    expect(getCitizenStatusGroup('SUBMITTED')).toBe('registered');
    expect(getCitizenStatusGroup('UNDER_REVIEW')).toBe('registered');
    expect(getCitizenStatusGroup('ASSIGNED')).toBe('registered');
    expect(getCitizenStatusGroup('IN_PROGRESS')).toBe('in-progress');
    expect(getCitizenStatusGroup('AWAITING_VERIFICATION')).toBe('in-progress');
    expect(getCitizenStatusGroup('ESCALATED')).toBe('in-progress');
    expect(getCitizenStatusGroup('RESOLVED')).toBe('resolved');
    expect(getCitizenStatusGroup('REOPENED')).toBe('reopened');
  });

  it('matches and strips standalone voice stop commands in en, te, and hi', () => {
    const en = matchAndStripStopCommand('There is a pothole near school stop recording', 'en');
    expect(en.matched).toBe(true);
    expect(en.cleaned).toBe('There is a pothole near school');

    const te = matchAndStripStopCommand('మా వీధిలో కాలువ పొంగుతోంది ఆపు', 'te');
    expect(te.matched).toBe(true);
    expect(te.cleaned).toBe('మా వీధిలో కాలువ పొంగుతోంది');

    const hi = matchAndStripStopCommand('हमारे मोहल्ले में कचरा है रुको', 'hi');
    expect(hi.matched).toBe(true);
    expect(hi.cleaned).toBe('हमारे मोहल्ले में कचरा है');

    // Should NOT match when stop is embedded inside a normal word/complaint
    const normal = matchAndStripStopCommand('Please fix the bus stop shelter roof', 'en');
    expect(normal.matched).toBe(false);
  });
});
