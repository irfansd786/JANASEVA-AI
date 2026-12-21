import type { SupportedLanguageCode } from '@/types';

export type NavigationActionType = 'route' | 'open_notifications';

export interface NavigationIntentResult {
  matched: true;
  type: NavigationActionType;
  /** Strictly allow-listed Citizen Portal route */
  route?: string;
  label: Record<SupportedLanguageCode, string>;
  confirmation: Record<SupportedLanguageCode, string>;
  requiresComplaintHint?: boolean;
}

/**
 * Centralized allow-list of valid Citizen Portal routes.
 * Officer and Super Admin routes are strictly forbidden here.
 */
export const ALLOWED_CITIZEN_ROUTES = new Set<string>([
  '/citizen',
  '/citizen/complaints',
  '/citizen/complaints/table',
  '/citizen/complaints/registered',
  '/citizen/complaints/in-progress',
  '/citizen/complaints/resolved',
  '/citizen/complaints/reopened',
  '/citizen/profile',
  '/citizen/profile?tab=edit',
  '/citizen/profile?tab=drafts',
  '/citizen/notifications',
  '/citizen/help',
  '/citizen/report/voice',
  '/citizen/report/text',
  '/citizen/report/photo',
  '/citizen/report/categories',
  '/citizen/report/category/roads',
  '/citizen/report/category/water',
  '/citizen/report/category/drainage',
  '/citizen/report/category/garbage',
  '/citizen/report/category/electricity',
  '/citizen/report/category/streetlights',
  '/citizen/report/category/public_health',
  '/citizen/report/category/administration',
  '/citizen/report/category/town_planning',
  '/citizen/report/category/transportation',
  '/citizen/report/category/buildings',
  '/citizen/report/category/parks',
  '/citizen/report/category/other',
]);

export function isSafeCitizenRoute(route: string): boolean {
  if (ALLOWED_CITIZEN_ROUTES.has(route)) return true;
  // Allow complaint tracking links like /citizen/track/JS-1201
  if (/^\/citizen\/track\/JS-\d{3,6}$/i.test(route)) return true;
  if (/^\/citizen\/verify\/JS-\d{3,6}$/i.test(route)) return true;
  return false;
}

interface IntentRule {
  id: string;
  type: NavigationActionType;
  route?: string;
  patterns: RegExp[];
  label: Record<SupportedLanguageCode, string>;
  confirmation: Record<SupportedLanguageCode, string>;
}

/** Reject sensitive or restricted actions so navigation never triggers them */
const BLOCKED_ACTION_PATTERN =
  /\b(admin|super\s*admin|officer\s*portal|delete\s+(my\s+)?(account|data|complaint|profile)|submit\s+automatically|execute|script|javascript|eval|drop\s+table)\b|అడ్మిన్|ఆఫీసర్\s*పోర్టల్|తొలగించు|एडमिन|अधिकारी\s*पोर्टल|हटा\s*दो|डिलीट/i;

const INTENT_RULES: IntentRule[] = [
  {
    id: 'notifications',
    type: 'open_notifications',
    patterns: [
      /\b(open|show|view|check)\s+(my\s+)?notifications?\b/i,
      /\bnotifications?\b/i,
      /నోటిఫికేషన్(?:లు|స్)?(?:\s*(?:తెరవండి|చూపించు|చూడండి|ఓపెన్))?/i,
      /नोटिफिकेशन|सूचना(?:एँ|एं|ओं)?(?:\s*(?:खोलो|खोलें|दिखाओ|दिखाएं|देखो|देखें))?/i,
    ],
    label: { en: 'Notifications', te: 'నోటిఫికేషన్లు', hi: 'सूचनाएँ' },
    confirmation: {
      en: 'Opening your notifications panel.',
      te: 'మీ నోటిఫికేషన్లను తెరుస్తున్నాను.',
      hi: 'आपकी सूचनाएँ खोल रहा हूँ।',
    },
  },
  {
    id: 'profile',
    type: 'route',
    route: '/citizen/profile',
    patterns: [
      /\b(open|show|go\s+to|view|edit)\s+(my\s+)?profile\b/i,
      /\bmy\s+profile\b/i,
      /ప్రొఫైల్(?:\s*(?:తెరవండి|చూపించు|చూడండి|ఓపెన్|మార్చు))?/i,
      /प्रोफ़ाइल|प्रोफाइल(?:\s*(?:खोलो|खोलें|दिखाओ|देखें|संपादित))?/i,
    ],
    label: { en: 'My Profile', te: 'నా ప్రొఫైల్', hi: 'मेरी प्रोफ़ाइल' },
    confirmation: {
      en: 'Opening your profile.',
      te: 'మీ ప్రొఫైల్‌ను తెరుస్తున్నాను.',
      hi: 'आपकी प्रोफ़ाइल खोल रहा हूँ।',
    },
  },
  {
    id: 'track',
    type: 'route',
    route: '/citizen/complaints/table',
    patterns: [
      /\b(track|check\s+status\s+of|follow)\s+(my\s+)?complaint\b/i,
      /\btrack\s+complaint\b/i,
      /ఫిర్యాదు(?:ను)?\s*ట్రాక్|నా\s*ఫిర్యాదు\s*స్థితి/i,
      /शिकायत\s*ट्रैक|मेरी\s*शिकायत\s*ट्रैक/i,
    ],
    label: { en: 'Track Complaint', te: 'ఫిర్యాదు ట్రాక్', hi: 'शिकायत ट्रैक करें' },
    confirmation: {
      en: 'Opening complaint tracking so you can select your complaint.',
      te: 'మీ ఫిర్యాదును ఎంచుకుని ట్రాక్ చేయడానికి ఫిర్యాదుల పేజీని తెరుస్తున్నాను.',
      hi: 'आपकी शिकायत ट्रैक करने के लिए शिकायत सूची खोल रहा हूँ।',
    },
  },
  {
    id: 'my_complaints',
    type: 'route',
    route: '/citizen/complaints/table',
    patterns: [
      /\b(open|show|go\s+to|view|see)\s+(my\s+)?complaints?\b/i,
      /\bmy\s+complaints?\b/i,
      /నా\s*ఫిర్యాదులు(?:\s*(?:తెరవండి|చూపించు|చూడండి|ఓపెన్))?/i,
      /मेरी\s*शिकायतें(?:\s*(?:खोलो|खोलें|दिखाओ|दिखाएं|देखो|देखें))?/i,
    ],
    label: { en: 'My Complaints', te: 'నా ఫిర్యాదులు', hi: 'मेरी शिकायतें' },
    confirmation: {
      en: 'Opening My Complaints.',
      te: 'నా ఫిర్యాదులు పేజీని తెరుస్తున్నాను.',
      hi: 'मेरी शिकायतें पेज खोल रहा हूँ।',
    },
  },
  {
    id: 'cat_roads',
    type: 'route',
    route: '/citizen/report/category/roads',
    patterns: [
      /\b(open|report|go\s+to|file|register)\s+(a\s+)?(road|roads|pothole)\b/i,
      /\broad\s+(problem|issue|damage|complaint|repair)\b/i,
      /రోడ్డు(?:\s*(?:సమస్య|ఫిర్యాదు|నమోదు|తెరవండి|ఓపెన్))?/i,
      /సడక్|రోడ్ల/i,
      /सड़क(?:\s*(?:समस्या|शिकायत|खराब|गड्ढा|खोलो|खोलें|दर्ज))?/i,
    ],
    label: { en: 'Roads Complaint', te: 'రోడ్ల ఫిర్యాదు', hi: 'सड़क शिकायत' },
    confirmation: {
      en: 'Opening Roads complaint registration.',
      te: 'రోడ్ల ఫిర్యాదు నమోదు పేజీని తెరుస్తున్నాను.',
      hi: 'सड़क शिकायत पंजीकरण पेज खोल रहा हूँ।',
    },
  },
  {
    id: 'cat_water',
    type: 'route',
    route: '/citizen/report/category/water',
    patterns: [
      /\b(open|report|go\s+to|file|register)\s+(a\s+)?water(\s+supply)?\b/i,
      /\bwater\s+(supply|problem|issue|leak|complaint|shortage)\b/i,
      /నీటి\s*సరఫరా|నీళ్ల\s*సమస్య|తాగునీరు|నీరు(?:\s*(?:తెరవండి|ఫిర్యాదు|సమస్య|ఓపెన్))/i,
      /जल\s*आपूर्ति|पानी(?:\s*(?:की\s*समस्या|सप्लाई|शिकायत|खोलो|खोलें|दर्ज))/i,
    ],
    label: { en: 'Water Supply', te: 'నీటి సరఫరా', hi: 'जल आपूर्ति' },
    confirmation: {
      en: 'Opening Water Supply complaint registration.',
      te: 'నీటి సరఫరా ఫిర్యాదు నమోదు పేజీని తెరుస్తున్నాను.',
      hi: 'जल आपूर्ति शिकायत पंजीकरण पेज खोल रहा हूँ।',
    },
  },
  {
    id: 'cat_drainage',
    type: 'route',
    route: '/citizen/report/category/drainage',
    patterns: [
      /\b(open|report|go\s+to|file)\s+(a\s+)?(drainage|sewage|drain)\b/i,
      /\bdrainage\s+(problem|issue|block|overflow|complaint)\b/i,
      /డ్రైనేజీ|మురుగునీరు|కాలువ(?:\s*(?:సమస్య|ఫిర్యాదు|తెరవండి))/i,
      /नाली|ड्रेनेज|सीवेज(?:\s*(?:समस्या|शिकायत|खोलो|खोलें))/i,
    ],
    label: { en: 'Drainage', te: 'డ్రైనేజీ', hi: 'ड्रेनेज' },
    confirmation: {
      en: 'Opening Drainage complaint registration.',
      te: 'డ్రైనేజీ ఫిర్యాదు నమోదు పేజీని తెరుస్తున్నాను.',
      hi: 'ड्रेनेज शिकायत पंजीकरण पेज खोल रहा हूँ।',
    },
  },
  {
    id: 'cat_garbage',
    type: 'route',
    route: '/citizen/report/category/garbage',
    patterns: [
      /\b(open|report|go\s+to|file)\s+(a\s+)?(garbage|sanitation|waste|trash)\b/i,
      /\b(garbage|sanitation)\s+(problem|issue|complaint)\b/i,
      /చెత్త|పారిశుధ్యం(?:\s*(?:సమస్య|ఫిర్యాదు|తెరవండి))/i,
      /कचरा|सफ़ाई|सफाई|स्वच्छता(?:\s*(?:समस्या|शिकायत|खोलो|खोलें))/i,
    ],
    label: { en: 'Sanitation & Garbage', te: 'పారిశుధ్యం & చెత్త', hi: 'सफ़ाई एवं कचरा' },
    confirmation: {
      en: 'Opening Sanitation and Garbage complaint registration.',
      te: 'పారిశుధ్యం మరియు చెత్త ఫిర్యాదు నమోదు పేజీని తెరుస్తున్నాను.',
      hi: 'सफ़ाई एवं कचरा शिकायत पंजीकरण पेज खोल रहा हूँ।',
    },
  },
  {
    id: 'cat_electricity',
    type: 'route',
    route: '/citizen/report/category/electricity',
    patterns: [
      /\b(open|report|go\s+to|file)\s+(an?\s+)?(electricity|power|current)\b/i,
      /\belectricity\s+(problem|issue|cut|outage|complaint)\b/i,
      /విద్యుత్|కరెంట్(?:\s*(?:సమస్య|ఫిర్యాదు|తెరవండి))/i,
      /बिजली(?:\s*(?:समस्या|कटौती|शिकायत|खोलो|खोलें))/i,
    ],
    label: { en: 'Electricity', te: 'విద్యుత్', hi: 'बिजली' },
    confirmation: {
      en: 'Opening Electricity complaint registration.',
      te: 'విద్యుత్ ఫిర్యాదు నమోదు పేజీని తెరుస్తున్నాను.',
      hi: 'बिजली शिकायत पंजीकरण पेज खोल रहा हूँ।',
    },
  },
  {
    id: 'cat_streetlights',
    type: 'route',
    route: '/citizen/report/category/streetlights',
    patterns: [
      /\b(open|report|go\s+to|file)\s+(a\s+)?(street\s*lights?|street\s*lighting)\b/i,
      /వీధి\s*దీపా(?:లు|ల)/i,
      /स्ट्रीट\s*लाइट/i,
    ],
    label: { en: 'Street Lighting', te: 'వీధి దీపాలు', hi: 'स्ट्रीट लाइट' },
    confirmation: {
      en: 'Opening Street Lighting complaint registration.',
      te: 'వీధి దీపాల ఫిర్యాదు నమోదు పేజీని తెరుస్తున్నాను.',
      hi: 'स्ट्रीट लाइट शिकायत पंजीकरण पेज खोल रहा हूँ।',
    },
  },
  {
    id: 'voice_report',
    type: 'route',
    route: '/citizen/report/voice',
    patterns: [
      /\b(open|start|go\s+to)\s+(voice\s+report|speak\s+your\s+problem|voice\s+complaint)\b/i,
      /వాయిస్\s*(?:రిపోర్ట్|ఫిర్యాదు)\s*(?:తెరవండి|ఓపెన్)/i,
      /आवाज़\s*(?:से\s*)?शिकायत\s*(?:खोलो|खोलें)/i,
    ],
    label: { en: 'Speak Your Problem', te: 'వాయిస్ ఫిర్యాదు', hi: 'आवाज़ से शिकायत' },
    confirmation: {
      en: 'Opening Speak Your Problem.',
      te: 'వాయిస్ ఫిర్యాదు పేజీని తెరుస్తున్నాను.',
      hi: 'आवाज़ से शिकायत पेज खोल रहा हूँ।',
    },
  },
  {
    id: 'photo_report',
    type: 'route',
    route: '/citizen/report/photo',
    patterns: [
      /\b(open|start|go\s+to)\s+(photo\s+report|camera\s+report|photo\s+complaint)\b/i,
      /ఫోటో\s*ఫిర్యాదు\s*(?:తెరవండి|ఓపెన్)/i,
      /फ़ोटो\s*शिकायत\s*(?:खोलो|खोलें)/i,
    ],
    label: { en: 'Photo Report', te: 'ఫోటో ఫిర్యాదు', hi: 'फ़ोटो शिकायत' },
    confirmation: {
      en: 'Opening Photo Report.',
      te: 'ఫోటో ఫిర్యాదు పేజీని తెరుస్తున్నాను.',
      hi: 'फ़ोटो शिकायत पेज खोल रहा हूँ।',
    },
  },
  {
    id: 'categories',
    type: 'route',
    route: '/citizen/report/categories',
    patterns: [
      /\b(open|show|go\s+to|view)\s+(complaint\s+|grievance\s+)?categories\b/i,
      /వర్గాలు|విభాగాలు\s*(?:చూపించు|తెరవండి)/i,
      /श्रेणियाँ|श्रेणियां\s*(?:दिखाओ|खोलो|खोलें)/i,
    ],
    label: { en: 'Categories', te: 'వర్గాలు', hi: 'श्रेणियाँ' },
    confirmation: {
      en: 'Opening grievance categories.',
      te: 'ఫిర్యాదు వర్గాలను తెరుస్తున్నాను.',
      hi: 'शिकायत श्रेणियाँ खोल रहा हूँ।',
    },
  },
  {
    id: 'home',
    type: 'route',
    route: '/citizen',
    patterns: [
      /\b(go\s+to|open|back\s+to)\s+(home|dashboard|citizen\s+home)\b/i,
      /హోమ్\s*(?:పేజీ|కు\s*వెళ్ళు|తెరవండి)/i,
      /होम\s*(?:पेज|खोलो|खोलें|जाओ)/i,
    ],
    label: { en: 'Home', te: 'హోమ్', hi: 'होम' },
    confirmation: {
      en: 'Going to Citizen Home.',
      te: 'సిటిజన్ హోమ్ పేజీకి వెళ్తున్నాను.',
      hi: 'सिटीज़न होम पेज पर जा रहा हूँ।',
    },
  },
];

/**
 * Resolves a clear spoken/typed navigation command into a strictly allow-listed
 * Citizen Portal action. Returns null for general questions or blocked commands.
 */
export function resolveNavigationIntent(
  rawQuery: string,
  complaintIds?: string[],
): NavigationIntentResult | null {
  const q = rawQuery.trim();
  if (!q) return null;

  // Never allow restricted portals or destructive/sensitive actions
  if (BLOCKED_ACTION_PATTERN.test(q)) return null;

  // Do not hijack "how do I ..." or "what is ..." informational questions
  if (/^(how|what|why|when|can i|where is|ఎలా|ఏమిటి|ఎందుకు|कैसे|क्या|क्यों)\b/i.test(q)) {
    return null;
  }

  // Specific complaint tracking ID command: e.g. "Track JS-1201" / "Open JS-1201"
  const idMatch = q.match(/\b(track|open|show|view|status)\s+(?:complaint\s+)?(JS-\d{3,6})\b/i);
  if (idMatch) {
    const cid = idMatch[2].toUpperCase();
    const exists = !complaintIds || complaintIds.some((id) => id.toUpperCase() === cid);
    if (exists) {
      const route = `/citizen/track/${cid}`;
      if (isSafeCitizenRoute(route)) {
        return {
          matched: true,
          type: 'route',
          route,
          label: { en: `Track ${cid}`, te: `${cid} ట్రాక్`, hi: `${cid} ट्रैक` },
          confirmation: {
            en: `Opening tracking for complaint ${cid}.`,
            te: `ఫిర్యాదు ${cid} ట్రాకింగ్ పేజీని తెరుస్తున్నాను.`,
            hi: `शिकायत ${cid} की ट्रैकिंग खोल रहा हूँ।`,
          },
        };
      }
    }
  }

  for (const rule of INTENT_RULES) {
    if (rule.patterns.some((p) => p.test(q))) {
      if (rule.type === 'route' && (!rule.route || !isSafeCitizenRoute(rule.route))) {
        continue;
      }
      return {
        matched: true,
        type: rule.type,
        route: rule.route,
        label: rule.label,
        confirmation: rule.confirmation,
      };
    }
  }

  return null;
}

export const OPEN_NOTIFICATIONS_EVENT = 'janaseva:open-notifications';

export function dispatchOpenNotifications(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OPEN_NOTIFICATIONS_EVENT));
  }
}
