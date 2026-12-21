import type {
  AIAnalysis,
  Complaint,
  ComplaintCategoryId,
  Department,
  GeoLocation,
  MasterIncident,
  OfficerUser,
  SupportedLanguageCode,
  SystemSettings,
} from '@/types';
import { CATEGORY_MAP } from './departments';
import { calculatePriority } from './priorityEngine';
import { detectDuplicates } from './duplicateEngine';
import { routeComplaint } from './routingEngine';

/** Multilingual keyword dictionary covering English, Telugu, Hindi, plus common Tamil/Kannada/Malayalam stems */
const KEYWORD_DICTIONARY: Record<ComplaintCategoryId, string[]> = {
  roads: [
    'road', 'pothole', 'potholes', 'tar', 'asphalt', 'footpath', 'divider', 'speed breaker', 'damaged road', 'broken road',
    'రోడ్డు', 'గుంత', 'గుంతలు', 'దారి', 'రోడ్లు',
    'सड़क', 'गड्ढा', 'गड्ढे', 'रास्ता', 'फुटपाथ',
    'சாலை', 'குழி', 'ರಸ್ತೆ', 'ಗುಂಡಿ', 'റോഡ്',
  ],
  drainage: [
    'drain', 'drainage', 'sewage', 'gutter', 'manhole', 'overflow', 'stagnant', 'waterlogging', 'sewer', 'nala', 'foul smell',
    'కాలువ', 'మురుగు', 'డ్రైనేజీ', 'నీరు నిలిచి', 'దుర్వాసన', 'మ్యాన్ హోల్',
    'नाली', 'नाला', 'सीवर', 'जलभराव', 'बदबू', 'गंदा पानी', 'मैनहोल',
    'சாக்கடை', 'வடிகால்', 'ಚರಂಡಿ', 'ഓട',
  ],
  garbage: [
    'garbage', 'waste', 'trash', 'dustbin', 'bin', 'sanitation', 'sweeping', 'litter', 'dump', 'rubbish', 'cleanliness', 'smell',
    'చెత్త', 'కుప్ప', 'చెత్తబుట్ట', 'పారిశుద్ధ్యం', 'శుభ్రత', 'చెత్తకుప్ప',
    'कचरा', 'कूड़ा', 'गंदगी', 'सफाई', 'डस्टबिन', 'कूड़ेदान',
    'குப்பை', 'ಕಸ', 'മാലിന്യം',
  ],
  water: [
    'water', 'drinking water', 'tap', 'pipeline', 'leak', 'leakage', 'no water', 'borewell', 'contaminated', 'supply', 'tanker',
    'నీరు', 'మంచినీరు', 'తాగునీరు', 'కొళాయి', 'పైపు', 'లీకేజీ', 'నీటి సరఫరా', 'నీళ్లు',
    'पानी', 'पेयजल', 'नल', 'पाइप', 'लीकेज', 'जलापूर्ति', 'दूषित पानी',
    'தண்ணீர்', 'ಕುಡಿಯುವ ನೀರು', 'വെള്ളം',
  ],
  electricity: [
    'electricity', 'power', 'current', 'transformer', 'voltage', 'wire', 'live wire', 'spark', 'blackout', 'shock', 'pole', 'outage',
    'విద్యుత్', 'కరెంట్', 'ట్రాన్స్‌ఫార్మర్', 'వైర్', 'షాక్', 'పవర్',
    'बिजली', 'करंट', 'ट्रांसफार्मर', 'तार', 'चिंगारी', 'वोल्टेज',
    'மின்சாரம்', 'ವಿದ್ಯುತ್', 'വൈദ്യുതി',
  ],
  streetlights: [
    'streetlight', 'street light', 'lamp', 'light not working', 'dark street', 'led light', 'bulb', 'street lamp',
    'వీధి దీపం', 'వీధిలైట్', 'లైటు', 'చీకటి', 'దీపాలు',
    'स्ट्रीट लाइट', 'सड़क बत्ती', 'अंधेरा', 'लाइट', 'बल्ब',
    'தெருவிளக்கு', 'ಬೀದಿ ದೀಪ', 'തെരുവ് വിളക്ക്',
  ],
  transportation: [
    'bus', 'bus stop', 'shelter', 'transport', 'auto', 'crossing', 'zebra', 'traffic', 'signal', 'route',
    'బస్సు', 'బస్టాప్', 'రవాణా', 'సిగ్నల్', 'ట్రాఫిక్',
    'बस', 'बस स्टॉप', 'परिवहन', 'सिग्नल', 'ट्रैफिक',
    'பேருந்து', 'ಬಸ್', 'ബസ്',
  ],
  buildings: [
    'building', 'school', 'community hall', 'toilet', 'public toilet', 'hospital building', 'roof', 'wall', 'ceiling', 'clinic',
    'భవనం', 'పాఠశాల', 'స్కూల్', 'మరుగుదొడ్డి', 'కమ్యూనిటీ హాల్', 'పైకప్పు',
    'भवन', 'स्कूल', 'शौचालय', 'सामुदायिक भवन', 'छत', 'दीवार',
    'கட்டிடம்', 'ಕಟ್ಟಡ', 'കെട്ടിടം',
  ],
  parks: [
    'park', 'garden', 'bench', 'playground', 'tree', 'branch', 'lawn', 'walking track', 'swing',
    'పార్క్', 'తోట', 'చెట్టు', 'కొమ్మ', 'బెంచీ', 'ఆటస్థలం',
    'पार्क', 'बगीचा', 'पेड़', 'बेंच', 'खेल मैदान',
  ],
  public_health: [
    'health', 'mosquito', 'fogging', 'clinic', 'hospital', 'disease', 'epidemic', 'fever', 'hygiene',
    'ఆరోగ్యం', 'దోమలు', 'ఆసుపత్రి', 'ఫాగింగ్', 'జ్వరం',
    'स्वास्थ्य', 'मच्छर', 'फॉगिंग', 'अस्पताल', 'बीमारी', 'क्लीनिक',
  ],
  administration: [
    'office', 'certificate', 'pension', 'ration', 'staff', 'delay', 'service', 'record', 'counter',
    'కార్యాలయం', 'పెన్షన్', 'రేషన్', 'సిబ్బంది', 'ధృవీకరణ',
    'कार्यालय', 'पेंशन', 'राशन', 'प्रमाण पत्र', 'कर्मचारी', 'सेवा',
  ],
  town_planning: [
    'encroachment', 'building permission', 'layout', 'zoning', 'setback', 'illegal construction', 'plot',
    'ఆక్రమణ', 'అనుమతి', 'భవన నిర్మాణం', 'ప్లాట్',
    'अतिक्रमण', 'नक्शा', 'निर्माण अनुमति', 'लेआउट',
  ],
  public_service_accountability: [
    'corruption', 'bribe', 'misconduct', 'unavailability', 'rude', 'poor behaviour', 'repeated visit',
    'application not processed', 'government office', 'service delay', 'lack of guidance',
    'లంచం', 'అవినీతి', 'ప్రభుత్వ కార్యాలయం', 'అలస్యం', 'సిబ్బంది లేరు',
    'रिश्वत', 'भ्रष्टाचार', 'सरकारी कार्यालय', 'दुर्व्यवहार', 'देरी',
  ],
  education_welfare: [
    'mid-day meal', 'hostel food', 'spoiled food', 'food poisoning', 'classroom', 'bench', 'school toilet',
    'junior college', 'degree college', 'polytechnic', 'iti', 'residential school', 'student welfare',
    'మధ్యాహ్న భోజనం', 'హాస్టల్', 'తరగతి గది', 'విద్యార్థి',
    'मिड-डे मील', 'छात्रावास', 'कक्षा', 'छात्र', 'विद्यालय',
  ],
  other: [
    'noise', 'stray', 'encroachment', 'signboard', 'other', 'complaint', 'issue', 'problem',
    'సమస్య', 'ఇతర', 'ఫిర్యాదు',
    'समस्या', 'अन्य', 'शिकायत',
  ],
};

const MULTI_DEPT_RULES: Array<{
  triggerCategory: ComplaintCategoryId;
  keywords: string[];
  extraDepartments: string[];
  tip: string;
}> = [
  {
    triggerCategory: 'drainage',
    keywords: ['road', 'pothole', 'damaged', 'mud', 'రోడ్డు', 'सड़क'],
    extraDepartments: ['dept-sanitation', 'dept-roads'],
    tip: 'Schedule pre-monsoon desilting and inspect sub-surface road base after drain clearance.',
  },
  {
    triggerCategory: 'drainage',
    keywords: ['garbage', 'plastic', 'waste', 'చెత్త', 'कचरा'],
    extraDepartments: ['dept-sanitation'],
    tip: 'Install mesh silt traps and add twice-daily waste pickup near the culvert mouth.',
  },
  {
    triggerCategory: 'water',
    keywords: ['road', 'dug', 'pothole', 'రోడ్డు', 'सड़क'],
    extraDepartments: ['dept-roads'],
    tip: 'Coordinate trench backfilling and patch asphalt within 24 hours of pipe repair.',
  },
  {
    triggerCategory: 'electricity',
    keywords: ['streetlight', 'dark', 'lamp', 'వీధి', 'लाइट'],
    extraDepartments: ['dept-streetlights'],
    tip: 'Inspect feeder junction box together with the LED timer circuit.',
  },
];

export function detectLanguageHeuristic(text: string, fallback: SupportedLanguageCode = 'en'): SupportedLanguageCode {
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  return fallback;
}

export interface ClassificationResult {
  category: ComplaintCategoryId;
  confidence: number;
  matchedKeywords: string[];
  detectedLanguage: SupportedLanguageCode;
}

/** Rule-based transparent demonstration classifier (zero external AI calls). */
export function classifyComplaintText(text: string, hintLanguage: SupportedLanguageCode = 'en'): ClassificationResult {
  const lower = text.toLowerCase();
  const detectedLanguage = detectLanguageHeuristic(text, hintLanguage);
  let bestCategory: ComplaintCategoryId = 'other';
  let bestScore = 0;
  let bestKeywords: string[] = [];

  for (const [cat, words] of Object.entries(KEYWORD_DICTIONARY) as Array<[ComplaintCategoryId, string[]]>) {
    const matched = words.filter((w) => lower.includes(w.toLowerCase()));
    const score = matched.reduce((sum, w) => sum + (w.length > 5 ? 1.5 : 1), 0);
    if (score > bestScore && cat !== 'other') {
      bestScore = score;
      bestCategory = cat;
      bestKeywords = matched;
    }
  }

  const confidence = bestScore === 0 ? 0.35 : Math.min(0.94, Math.round((0.58 + bestScore * 0.1) * 100) / 100);
  return {
    category: bestCategory,
    confidence,
    matchedKeywords: bestKeywords.slice(0, 6),
    detectedLanguage,
  };
}

export function buildSimulatedAnalysis(params: {
  description: string;
  selectedCategory?: ComplaintCategoryId;
  language: SupportedLanguageCode;
  location: GeoLocation;
  departments: Department[];
  officers: OfficerUser[];
  complaints: Complaint[];
  incidents: MasterIncident[];
  settings: SystemSettings;
}): AIAnalysis {
  const { description, selectedCategory, language, location, departments, officers, complaints, incidents, settings } = params;
  const cls = classifyComplaintText(description, language);
  const effectiveCategory = selectedCategory ?? cls.category;
  const lower = description.toLowerCase();

  // Check recurrence in same district+mandal+category
  const priorSame = complaints.filter(
    (c) =>
      c.category === effectiveCategory &&
      c.location.district.toLowerCase() === location.district.toLowerCase() &&
      c.location.mandal.toLowerCase() === location.mandal.toLowerCase(),
  );

  const duplicateCandidates = detectDuplicates({
    category: effectiveCategory,
    description,
    location,
    incidents,
    complaints,
    settings,
  });

  const priorityRes = calculatePriority({
    text: description,
    category: effectiveCategory,
    relatedCount: duplicateCandidates[0]?.linkedCount ?? 0,
    recurrenceCount: priorSame.length,
    settings,
  });

  const routing = routeComplaint({
    category: effectiveCategory,
    district: location.district,
    departments,
    officers,
    existingComplaints: complaints,
    settings,
  });

  const recommendedDepartments = [routing.departmentId];
  let preventiveTip = `Verify repair durability for ${CATEGORY_MAP[effectiveCategory].shortLabel.toLowerCase()} issues in ${location.mandal} during next monthly inspection.`;
  for (const rule of MULTI_DEPT_RULES) {
    if (rule.triggerCategory === effectiveCategory && rule.keywords.some((k) => lower.includes(k.toLowerCase()))) {
      for (const extra of rule.extraDepartments) {
        if (!recommendedDepartments.includes(extra)) recommendedDepartments.push(extra);
      }
      preventiveTip = rule.tip;
    }
  }

  const catLabel = CATEGORY_MAP[effectiveCategory].defaultLabel;
  const cleanSnippet = description.trim().slice(0, 140);
  const summary =
    cleanSnippet.length > 0
      ? `[Demo AI Summary] ${catLabel} reported in ${location.villageOrWard || location.mandal}, ${location.district}. Key detail: "${cleanSnippet}${description.length > 140 ? '…' : ''}"`
      : `[Demo AI Summary] ${catLabel} issue flagged at ${location.villageOrWard || location.mandal}, ${location.district} with photographic evidence.`;

  const translatedSummary =
    cls.detectedLanguage !== 'en'
      ? `Translated preview (demo): Citizen reported a ${catLabel.toLowerCase()} problem in ${location.villageOrWard || location.mandal}, ${location.district}. Please confirm exact site details with citizen.`
      : undefined;

  return {
    suggestedCategory: cls.category === 'other' && selectedCategory ? selectedCategory : cls.category,
    categoryConfidence: cls.category === 'other' && selectedCategory ? 0.6 : cls.confidence,
    matchedKeywords: cls.matchedKeywords,
    suggestedDepartmentId: routing.departmentId,
    suggestedPriority: priorityRes.priority,
    priorityScore: priorityRes.score,
    priorityExplanation: priorityRes.explanation,
    summary,
    translatedSummary,
    detectedLanguage: cls.detectedLanguage,
    isSimulated: true,
    duplicateCandidates: duplicateCandidates.map((d) => ({
      incidentId: d.incidentId,
      complaintId: d.complaintId,
      score: d.score,
      distanceMeters: d.distanceMeters,
      reasons: d.reasons,
    })),
    preventiveTip,
    recommendedDepartments,
  };
}

/** Transparent rule-based assistant reply generator grounded strictly in live store state. */
export function generateAssistantReply(params: {
  query: string;
  complaints: Complaint[];
  language: SupportedLanguageCode;
}): { text: string; actionRoute?: string; actionLabel?: string } {
  const { query, complaints } = params;
  const q = query.trim().toLowerCase();

  // Check if citizen typed a complaint ID like JS-1001 or JS1001
  const idMatch = q.match(/js[- ]?\d{3,6}/i);
  if (idMatch) {
    const normalized = idMatch[0].toUpperCase().replace(/\s+/g, '').replace(/^(JS)(\d)/, '$1-$2');
    const found = complaints.find(
      (c) => c.id.toUpperCase() === normalized || c.id.replace('-', '').toUpperCase() === normalized.replace('-', ''),
    );
    if (found) {
      return {
        text: `Complaint ${found.id} (${CATEGORY_MAP[found.category].shortLabel}) in ${found.location.villageOrWard}, ${found.location.district} is currently "${found.status.replace(/_/g, ' ')}". Priority: ${found.priority}.`,
        actionRoute: `/citizen/track/${found.id}`,
        actionLabel: 'Open Complaint Tracker',
      };
    }
    return {
      text: `I could not find a complaint matching ${normalized} in your account. You can browse all your reports on My Complaints.`,
      actionRoute: '/citizen/complaints',
      actionLabel: 'View My Complaints',
    };
  }

  if (q.includes('track') || q.includes('status') || q.includes('స్థితి') || q.includes('स्थिति')) {
    const latest = complaints[0];
    if (latest) {
      return {
        text: `Your most recent report is ${latest.id} (${CATEGORY_MAP[latest.category].shortLabel}) — Status: ${latest.status.replace(/_/g, ' ')}. You have ${complaints.length} total reports in this demo account.`,
        actionRoute: `/citizen/track/${latest.id}`,
        actionLabel: 'Track Latest Complaint',
      };
    }
    return {
      text: 'You have not submitted any complaints yet. Tap Report a Problem to get started with voice, photo, or text.',
      actionRoute: '/citizen/report/voice',
      actionLabel: 'Speak Your Problem',
    };
  }

  if (q.includes('language') || q.includes('telugu') || q.includes('hindi') || q.includes('భాష') || q.includes('भाषा')) {
    return {
      text: 'You can change your interface language anytime across 23 Indian languages without losing your progress. Use the Language option in the top bar or Profile settings.',
      actionRoute: '/language',
      actionLabel: 'Open Language Selector',
    };
  }

  if (q.includes('reopen') || q.includes('not solved') || q.includes('verify') || q.includes('తిరిగి') || q.includes('हल नहीं')) {
    const awaiting = complaints.find((c) => c.status === 'AWAITING_VERIFICATION');
    if (awaiting) {
      return {
        text: `Complaint ${awaiting.id} is waiting for your verification! Open it to compare before and after photos, then choose Solved or Not Solved to reopen.`,
        actionRoute: `/citizen/verify/${awaiting.id}`,
        actionLabel: 'Verify Resolution',
      };
    }
    return {
      text: 'Whenever an officer submits repair evidence, the status changes to "Awaiting Verification". You can inspect before/after photos and tap "Not Solved" to reopen it with your reason.',
      actionRoute: '/citizen/complaints',
      actionLabel: 'Go to My Complaints',
    };
  }

  if (q.includes('location') || q.includes('map') || q.includes('gps') || q.includes('స్థలం') || q.includes('स्थान')) {
    return {
      text: 'Location permission is always optional! When confirming a complaint, you can use GPS, click on the map, or simply pick your District, Mandal, and Village manually.',
      actionRoute: '/citizen/report/categories',
      actionLabel: 'Start a Report',
    };
  }

  if (q.includes('report') || q.includes('how') || q.includes('photo') || q.includes('voice') || q.includes('ఫిర్యాదు') || q.includes('शिकायत')) {
    return {
      text: 'Reporting is simple in 3 steps: (1) Speak, take a photo, or type your issue, (2) Review the suggested category and location, (3) Submit to receive a unique tracking ID. Offline drafts are saved automatically.',
      actionRoute: '/citizen/report/voice',
      actionLabel: 'Report by Voice',
    };
  }

  if (q.includes('offline') || q.includes('internet') || q.includes('draft')) {
    return {
      text: 'If you lose internet connectivity, your complaint is safely stored as a local draft or queued on your device. It will never be falsely marked as submitted until synced.',
      actionRoute: '/citizen/profile',
      actionLabel: 'Manage Saved Drafts',
    };
  }

  return {
    text: 'I am the rule-based JANASEVA AI demonstration assistant. I can help you check complaint status (try typing a complaint ID), start a voice/photo/text report, change language, pick a location, or reopen an unresolved issue.',
    actionRoute: '/citizen/report/categories',
    actionLabel: 'Browse Problem Categories',
  };
}
