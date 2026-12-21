import type { SupportedLanguageCode } from '@/types';

export interface KnowledgeDoc {
  id: string;
  topic: string;
  keywords: string[];
  route?: string;
  actionLabel?: Record<SupportedLanguageCode, string>;
  content: Record<SupportedLanguageCode, string>;
}

/**
 * Local JANASEVA AI RAG Knowledge Base.
 * Contains accurate platform-specific guidance only — no invented policies or fake contacts.
 */
export const JANASEVA_KNOWLEDGE_BASE: KnowledgeDoc[] = [
  {
    id: 'kb-register',
    topic: 'Registration & Account Creation',
    keywords: [
      'register', 'sign up', 'signup', 'create account', 'new account', 'new citizen', 'registration',
      'రిజిస్టర్', 'ఖాతా', 'నమోదు', 'पंजीकरण', 'खाता', 'रजिस्टर',
    ],
    route: '/register',
    actionLabel: {
      en: 'Open Registration',
      te: 'నమోదు తెరవండి',
      hi: 'पंजीकरण खोलें',
    },
    content: {
      en: 'To register on JANASEVA AI: go to the Citizen Login page and click "New citizen? Register here". Upload an optional profile photo at the top center, enter your full name, 10-digit mobile number, preferred language (Telugu, Hindi, or English), and your location details (State, District, Mandal/Area, Village/Town/City), then click "Create Account".',
      te: 'JANASEVA AI లో నమోదు చేయడానికి: సిటిజన్ లాగిన్ పేజీకి వెళ్లి "New citizen? Register here" పై క్లిక్ చేయండి. పై భాగంలో మధ్యలో ప్రొఫైల్ ఫోటో (ఐచ్ఛికం) అప్‌లోడ్ చేసి, మీ పూర్తి పేరు, 10-అంకెల మొబైల్ నంబర్, భాష (తెలుగు, హిందీ, ఇంగ్లీష్) మరియు స్థలం వివరాలు నమోదు చేసి "Create Account" నొక్కండి.',
      hi: 'JANASEVA AI पर पंजीकरण करने के लिए: सिटीज़न लॉगिन पेज पर "New citizen? Register here" पर क्लिक करें। ऊपर बीच में अपनी प्रोफ़ाइल फ़ोटो (वैकल्पिक) अपलोड करें, पूरा नाम, 10-अंकों का मोबाइल नंबर, भाषा (तेलुगु, हिंदी या अंग्रेज़ी) और पता विवरण भरकर "Create Account" पर क्लिक करें।',
    },
  },
  {
    id: 'kb-login-otp',
    topic: 'Login & Verification Code',
    keywords: [
      'login', 'sign in', 'otp', 'code', 'password', 'verification code',
      'లాగిన్', 'ఓటిపి', 'కోడ్', 'लॉगिन', 'ओटीपी', 'कोड',
    ],
    route: '/login',
    actionLabel: {
      en: 'Go to Login',
      te: 'లాగిన్ పేజీకి వెళ్లండి',
      hi: 'लॉगिन पेज पर जाएँ',
    },
    content: {
      en: 'Citizens sign in using their registered 10-digit mobile number and a 6-digit verification code. Because this platform runs as a frontend prototype without a live SMS gateway, real SMS messages are not sent — use the simulated verification code shown on the sign-in screen (123456) to proceed.',
      te: 'పౌరులు తమ నమోదిత 10-అంకెల మొబైల్ నంబర్ మరియు 6-అంకెల ధృవీకరణ కోడ్‌తో లాగిన్ అవుతారు. ప్రస్తుతం లైవ్ SMS గేట్‌వే అందుబాటులో లేనందున, అసలు SMS పంపబడదు — కొనసాగడానికి స్క్రీన్‌పై చూపిన నకిలీ ధృవీకరణ కోడ్ (123456) ఉపయోగించండి.',
      hi: 'नागरिक अपने पंजीकृत 10-अंकों के मोबाइल नंबर और 6-अंकों के सत्यापन कोड से लॉगिन करते हैं। चूँकि यह लाइव SMS गेटवे के बिना एक प्रोटोटाइप है, इसलिए असली SMS नहीं भेजा जाता — आगे बढ़ने के लिए स्क्रीन पर दिया गया सिम्युलेटेड कोड (123456) दर्ज करें।',
    },
  },
  {
    id: 'kb-submit',
    topic: 'Submitting a Complaint',
    keywords: [
      'submit', 'file', 'report', 'complaint', 'grievance', 'new complaint', 'problem', 'issue', 'tell your problem',
      'ఫిర్యాదు', 'సమస్య', 'నమోదు', 'शिकायत', 'समस्या', 'रिपोर्ट',
    ],
    route: '/citizen/report/text',
    actionLabel: {
      en: 'Tell Your Problem',
      te: 'మీ సమస్యను తెలియజేయండి',
      hi: 'अपनी समस्या बताएँ',
    },
    content: {
      en: 'From the Citizen Home page, choose "Speak Your Problem" (voice recording) or "Tell Your Problem" (text form). You can also tap a grievance category card. Add a clear description, attach a photograph (camera or device upload), confirm your location on the map, review the details, and submit to receive a unique complaint ID.',
      te: 'సిటిజన్ హోమ్ పేజీ నుండి "Speak Your Problem" (వాయిస్ రికార్డింగ్) లేదా "Tell Your Problem" (టెక్స్ట్ ఫారమ్) ఎంచుకోండి. సమస్య వివరణ రాసి, ఫోటో జోడించి, మ్యాప్‌లో లొకేషన్ నిర్ధారించి సమర్పిస్తే మీకు ప్రత్యేక ఫిర్యాదు ID లభిస్తుంది.',
      hi: 'सिटीज़न होम पेज से "Speak Your Problem" (आवाज़ से) या "Tell Your Problem" (टेक्स्ट फ़ॉर्म) चुनें। समस्या का विवरण लिखें, फ़ोटो जोड़ें, मैप पर स्थान की पुष्टि करें और सबमिट करें — आपको एक विशिष्ट शिकायत ID मिलेगी।',
    },
  },
  {
    id: 'kb-voice',
    topic: 'Reporting Using Voice',
    keywords: [
      'voice', 'speak', 'microphone', 'mic', 'record', 'audio', 'silence', 'stop recording',
      'వాయిస్', 'మాట్లాడండి', 'మైక్రోఫోన్', 'రికార్డ్', 'आवाज़', 'बोलकर', 'माइक्रोफ़ोन', 'रिकॉर्ड',
    ],
    route: '/citizen/report/voice',
    actionLabel: {
      en: 'Speak Your Problem',
      te: 'వాయిస్ ద్వారా తెలియజేయండి',
      hi: 'आवाज़ से शिकायत करें',
    },
    content: {
      en: 'On the "Speak Your Problem" page, tap the microphone button and grant browser microphone permission. Speak naturally in Telugu, Hindi, or English. Recording automatically stops after 4 seconds of silence, or you can say the stop command or tap Stop. Your audio and transcript are attached before you confirm and submit.',
      te: '"Speak Your Problem" పేజీలో మైక్రోఫోన్ బటన్ నొక్కి అనుమతి ఇవ్వండి. తెలుగు, హిందీ లేదా ఇంగ్లీష్‌లో మాట్లాడండి. 4 సెకన్ల నిశ్శబ్దం తర్వాత రికార్డింగ్ స్వయంగా ఆగిపోతుంది లేదా మీరు స్టాప్ కమాండ్ చెప్పవచ్చు.',
      hi: '"Speak Your Problem" पेज पर माइक्रोफ़ोन बटन दबाएँ और अनुमति दें। तेलुगु, हिंदी या अंग्रेज़ी में बोलें। 4 सेकंड की शांति के बाद रिकॉर्डिंग अपने आप रुक जाती है, या आप स्टॉप कमांड बोल सकते हैं या स्टॉप बटन दबा सकते हैं।',
    },
  },
  {
    id: 'kb-photo',
    topic: 'Uploading Photographs & Camera Capture',
    keywords: [
      'photo', 'camera', 'image', 'picture', 'upload', 'gallery', 'device', 'attachment',
      'ఫోటో', 'కెమెరా', 'అప్‌లోడ్', 'फ़ोटो', 'कैमरा', 'तस्वीर', 'अपलोड',
    ],
    route: '/citizen/report/photo',
    actionLabel: {
      en: 'Add Photo Report',
      te: 'ఫోటోతో ఫిర్యాదు చేయండి',
      hi: 'फ़ोटो से रिपोर्ट करें',
    },
    content: {
      en: 'While filing any complaint, you can take a live photograph using "Camera" (grants browser camera access) or choose an existing image using "Upload from Device". Photos help officers understand the exact issue and serve as before-repair evidence for verification.',
      te: 'ఫిర్యాదు చేసే సమయంలో "Camera" ద్వారా ప్రత్యక్ష ఫోటో తీయవచ్చు లేదా "Upload from Device" ద్వారా మీ ఫోన్/కంప్యూటర్ నుండి ఫోటో ఎంచుకోవచ్చు. ఈ ఫోటోలు అధికారులకు సమస్యను అర్థం చేసుకోవడానికి మరియు పరిష్కార ధృవీకరణకు ఉపయోగపడతాయి.',
      hi: 'शिकायत दर्ज करते समय आप "Camera" से सीधी फ़ोटो खींच सकते हैं या "Upload from Device" से गैलरी की फ़ोटो चुन सकते हैं। ये तस्वीरें अधिकारियों को समस्या समझने और मरम्मत की पुष्टि करने में मदद करती हैं।',
    },
  },
  {
    id: 'kb-location',
    topic: 'Using Current Location & Map Synchronization',
    keywords: [
      'location', 'gps', 'map', 'address', 'pin', 'district', 'mandal', 'ward', 'coordinates',
      'లొకేషన్', 'చిరునామా', 'మ్యాప్', 'స్థలం', 'लोकेशन', 'स्थान', 'पता', 'मैप',
    ],
    content: {
      en: 'Click "Use Current Location" in the complaint form to detect your GPS coordinates (requires browser location permission). You can also click or move the pin on the Andhra Pradesh map to adjust the exact spot. The address fields (district, mandal, village/ward, landmark) synchronize with your selected map pin.',
      te: 'మీ GPS స్థానాన్ని గుర్తించడానికి ఫారమ్‌లో "Use Current Location" పై క్లిక్ చేయండి (బ్రౌజర్ లొకేషన్ అనుమతి అవసరం). మ్యాప్‌పై పిన్‌ను కూడా మీరు నేరుగా ఎంచుకోవచ్చు; చిరునామా వివరాలు మ్యాప్‌తో సమన్వయం చేయబడతాయి.',
      hi: 'अपनी GPS लोकेशन पता करने के लिए फ़ॉर्म में "Use Current Location" पर क्लिक करें (लोकेशन अनुमति आवश्यक है)। आप आंध्र प्रदेश मैप पर पिन चुनकर भी सटीक स्थान सेट कर सकते हैं; पता फ़ील्ड मैप के साथ सिंक होते हैं।',
    },
  },
  {
    id: 'kb-track',
    topic: 'Tracking Complaints & Status Groups',
    keywords: [
      'track', 'status', 'where', 'progress', 'latest', 'my complaints', 'timeline', 'id',
      'ట్రాక్', 'స్థితి', 'నా ఫిర్యాదులు', 'ट्रैक', 'स्थिति', 'मेरी शिकायतें', 'स्टेटस',
    ],
    route: '/citizen/complaints/table',
    actionLabel: {
      en: 'View My Complaints',
      te: 'నా ఫిర్యాదులు చూడండి',
      hi: 'मेरी शिकायतें देखें',
    },
    content: {
      en: 'Open your Citizen Home page to see counts for Registered, In Progress, Resolved, and Reopened complaints. Click any status card or open "My Complaints" to filter and view details. Click a complaint ID to open its full timeline, assigned department, updates, and resolution photos.',
      te: 'సిటిజన్ హోమ్ పేజీలో Registered, In Progress, Resolved మరియు Reopened కార్డుల ద్వారా మీ ఫిర్యాదుల సంఖ్యను చూడవచ్చు. పూర్తి టైమ్‌లైన్ మరియు వివరాల కోసం ఏదైనా ఫిర్యాదు ID పై క్లిక్ చేయండి.',
      hi: 'सिटीज़न होम पेज पर Registered, In Progress, Resolved और Reopened कार्ड देखें। पूरी टाइमलाइन, विभाग और अपडेट देखने के लिए "My Complaints" खोलें या किसी शिकायत ID पर क्लिक करें।',
    },
  },
  {
    id: 'kb-reopen',
    topic: 'Resolution Verification & Reopening a Complaint',
    keywords: [
      'reopen', 'verify', 'not solved', 'reject', 'dispute', 'after photo', 'resolution', 'confirm', 'feedback',
      'రీఓపెన్', 'తిరిగి తెరవండి', 'ధృవీకరించండి', 'పరిష్కారం', 'दोबारा खोलें', 'रीओपन', 'सत्यापन', 'समाधान',
    ],
    route: '/citizen/complaints/resolved',
    actionLabel: {
      en: 'Review Complaints',
      te: 'ఫిర్యాదులు సమీక్షించండి',
      hi: 'शिकायतों की समीक्षा करें',
    },
    content: {
      en: 'When an officer uploads after-repair photographs and completion notes, the complaint moves to "Awaiting Verification" — it is NOT automatically closed as citizen-verified. Open the complaint to compare before and after photos. Click "Yes, Solved" with a rating to confirm resolution, or click "No, Reopen" with a reason to send it back to the department.',
      te: 'అధికారి మరమ్మతు తర్వాతి ఫోటోలను అప్‌లోడ్ చేసినప్పుడు ఫిర్యాదు "Awaiting Verification" స్థితికి మారుతుంది. ముందు మరియు తర్వాతి ఫోటోలను పోల్చి చూసి "Yes, Solved" అని నిర్ధారించవచ్చు లేదా సమస్య పరిష్కారం కాకపోతే కారణంతో "No, Reopen" చేయవచ్చు.',
      hi: 'जब अधिकारी मरम्मत के बाद की फ़ोटो अपलोड करते हैं, तो शिकायत "Awaiting Verification" में जाती है। पहले और बाद की फ़ोटो देखकर आप रेटिंग के साथ "Yes, Solved" चुन सकते हैं या कारण लिखकर "No, Reopen" कर सकते हैं।',
    },
  },
  {
    id: 'kb-language',
    topic: 'Changing Language (Telugu, Hindi, English)',
    keywords: [
      'language', 'telugu', 'hindi', 'english', 'translate', 'switch language', 'bhasha',
      'భాష', 'తెలుగు', 'హిందీ', 'ఇంగ్లీష్', 'भाषा', 'तेलुगु', 'हिंदी', 'अंग्रेज़ी',
    ],
    content: {
      en: 'JANASEVA AI supports three languages: Telugu (తెలుగు), Hindi (हिन्दी), and English. Use the globe language selector in the top navigation bar at any time to switch languages across the portal. Your language choice is saved across browser refreshes.',
      te: 'JANASEVA AI మూడు భాషలను అందిస్తుంది: తెలుగు, హిందీ (हिन्दी) మరియు ఇంగ్లీష్. పై నేవిగేషన్ బార్‌లోని భాషా మెనూ ద్వారా ఎప్పుడైనా భాషను మార్చుకోవచ్చు.',
      hi: 'JANASEVA AI तीन भाषाओं का समर्थन करता है: तेलुगु (తెలుగు), हिंदी (हिन्दी) और अंग्रेज़ी (English)। शीर्ष नेविगेशन बार के भाषा मेनू से आप कभी भी भाषा बदल सकते हैं।',
    },
  },
  {
    id: 'kb-profile-theme',
    topic: 'Updating Profile & Accessibility Options',
    keywords: [
      'profile', 'edit profile', 'avatar', 'dark mode', 'light mode', 'theme', 'accessibility', 'text size', 'font', 'contrast',
      'ప్రొఫైల్', 'థీమ్', 'డార్క్ మోడ్', 'ప్రొఫైల్ మార్చండి', 'प्रोफ़ाइल', 'थीम', 'डार्क मोड', 'फ़ॉन्ट',
    ],
    route: '/citizen/profile',
    actionLabel: {
      en: 'Open Profile',
      te: 'ప్రొఫైల్ తెరవండి',
      hi: 'प्रोफ़ाइल खोलें',
    },
    content: {
      en: 'Click your profile icon in the top-right navbar and select "Edit Profile" to update your name, photo, language, or location. To switch between Light and Dark mode, click the Sun/Moon toggle in the top navbar — your choice persists across all portals and refreshes. Accessibility options (text size, high contrast, voice guidance) are available in your profile settings.',
      te: 'పై కుడివైపు ప్రొఫైల్ ఐకాన్ క్లిక్ చేసి "Edit Profile" ద్వారా మీ పేరు, ఫోటో, భాష మరియు స్థలం మార్చుకోవచ్చు. లైట్/డార్క్ మోడ్ కోసం నేవిగేషన్ బార్‌లోని సూర్య/చంద్ర బటన్ ఉపయోగించండి.',
      hi: 'ऊपर दाएँ प्रोफ़ाइल आइकन पर क्लिक कर "Edit Profile" से नाम, फ़ोटो, भाषा या पता अपडेट करें। लाइट/डार्क मोड के लिए शीर्ष बार का सूर्य/चाँद बटन दबाएँ।',
    },
  },
  {
    id: 'kb-departments',
    topic: 'How Platform Departments & Routing Work',
    keywords: [
      'department', 'roads', 'water', 'drainage', 'sanitation', 'garbage', 'electricity', 'streetlight', 'health', 'transport', 'parks', 'town planning', 'administration', 'routing',
      'విభాగం', 'రోడ్లు', 'నీరు', 'డ్రైనేజీ', 'పారిశుధ్యం', 'విద్యుత్', 'विभाग', 'सड़क', 'पानी', 'जल', 'नाली', 'सफ़ाई', 'बिजली',
    ],
    route: '/citizen/report/categories',
    actionLabel: {
      en: 'Browse Categories',
      te: 'విభాగాలు చూడండి',
      hi: 'श्रेणियाँ देखें',
    },
    content: {
      en: 'Complaints submitted on JANASEVA AI are mapped to the responsible department based on category: Roads & Engineering, Drainage & Sewage, Sanitation & Garbage, Water Supply, Electricity, Street Lighting, Transportation, Public Infrastructure (including Public Health, Administration, Town Planning, Buildings), and Parks & Public Spaces. Officers in that department receive assignments and upload completion evidence for citizen verification.',
      te: 'మీరు సమర్పించిన ఫిర్యాదులు వర్గం ఆధారంగా సంబంధిత విభాగానికి (రోడ్లు, డ్రైనేజీ, పారిశుధ్యం, నీటి సరఫరా, విద్యుత్, వీధి దీపాలు, రవాణా, ప్రజా మౌలిక సదుపాయాలు, పార్కులు) కేటాయించబడతాయి.',
      hi: 'दर्ज की गई शिकायतें श्रेणी के अनुसार संबंधित विभाग को भेजी जाती हैं: सड़क एवं इंजीनियरिंग, ड्रेनेज एवं सीवेज, सफ़ाई एवं कचरा, जल आपूर्ति, बिजली, स्ट्रीट लाइट, परिवहन, सार्वजनिक अवसंरचना और पार्क एवं सार्वजनिक स्थान।',
    },
  },
];

const OUT_OF_SCOPE_MESSAGE: Record<SupportedLanguageCode, string> = {
  en: 'I can help you with JANASEVA AI and citizen grievance services.',
  te: 'నేను మీకు JANASEVA AI మరియు పౌర ఫిర్యాదుల సేవలలో సహాయం చేయగలను.',
  hi: 'मैं JANASEVA AI और नागरिक शिकायत सेवाओं में आपकी सहायता कर सकता हूँ।',
};

export function getOutOfScopeMessage(lang: SupportedLanguageCode) {
  return OUT_OF_SCOPE_MESSAGE[lang] ?? OUT_OF_SCOPE_MESSAGE.en;
}

/**
 * Retrieve the top matching knowledge base documents using keyword & token scoring.
 */
export function retrieveKnowledge(query: string, maxResults = 3): { docs: KnowledgeDoc[]; score: number } {
  const q = query.toLowerCase().trim();
  if (!q) return { docs: [], score: 0 };

  const tokens = q.split(/[\s,?.!;:()/"']+/).filter((t) => t.length >= 2);

  const scored = JANASEVA_KNOWLEDGE_BASE.map((doc) => {
    let score = 0;
    for (const kw of doc.keywords) {
      const k = kw.toLowerCase();
      if (q.includes(k)) {
        score += k.includes(' ') ? 4 : 2.5;
      } else {
        for (const tok of tokens) {
          if (k === tok) score += 2;
          else if (tok.length >= 4 && (k.includes(tok) || tok.includes(k))) score += 1;
        }
      }
    }
    const topicLower = doc.topic.toLowerCase();
    for (const tok of tokens) {
      if (tok.length >= 4 && topicLower.includes(tok)) score += 1.2;
    }
    return { doc, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  const top = scored.slice(0, maxResults);
  return {
    docs: top.map((x) => x.doc),
    score: top[0]?.score ?? 0,
  };
}
