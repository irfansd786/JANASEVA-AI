import type { SupportedLanguageCode } from '@/types';

export interface LandingCopy {
  nav: {
    home: string;
    about: string;
    features: string;
    howItWorks: string;
    portals: string;
    login: string;
    citizenLogin: string;
    officerLogin: string;
    adminLogin: string;
  };
  hero: {
    heading: string;
    subtext: string;
    primaryCta: string;
    secondaryCta: string;
  };
  problem: {
    heading: string;
    items: Array<{ title: string; desc: string; image: string }>;
  };
  intro: {
    heading: string;
    description: string;
    points: string[];
  };
  features: {
    heading: string;
    items: Array<{ title: string; desc: string }>;
  };
  lifecycle: {
    heading: string;
    steps: Array<{ title: string; desc: string }>;
  };
  community: {
    heading: string;
    note: string;
    explanation: string;
    disclaimer: string;
    cards: Array<{ label: string; text: string; area: string }>;
    mergedTitle: string;
    mergedIncident: string;
    mergedCountLabel: string;
    mergedCountValue: string;
    mergedDeptLabel: string;
    mergedDeptValue: string;
    mergedStatusLabel: string;
    mergedStatusValue: string;
  };
  portals: {
    heading: string;
    citizen: { title: string; points: string[]; cta: string };
    officer: { title: string; points: string[]; cta: string };
    admin: { title: string; points: string[]; cta: string };
  };
  accessibility: {
    heading: string;
    previewLabel: string;
    previewMessage: string;
    previewHint: string;
    highlights: string[];
  };
  impact: {
    heading: string;
    items: Array<{ title: string; desc: string; image: string }>;
  };
  cta: {
    heading: string;
    subtext: string;
    primary: string;
    secondary: string;
  };
  footer: {
    description: string;
    navTitle: string;
    portalsTitle: string;
    home: string;
    about: string;
    features: string;
    privacy: string;
    contact: string;
    citizenPortal: string;
    officerPortal: string;
    adminPortal: string;
    disclaimer: string;
    copyright: string;
  };
}

export const LANDING_COPY: Record<SupportedLanguageCode, LandingCopy> = {
  en: {
    nav: {
      home: 'Home',
      about: 'About',
      features: 'Features',
      howItWorks: 'How It Works',
      portals: 'Portals',
      login: 'Login',
      citizenLogin: 'Citizen Login',
      officerLogin: 'Government Officer Login',
      adminLogin: 'Super Admin Login',
    },
    hero: {
      heading: 'Your Voice. Better Communities.',
      subtext:
        'Report public problems in your own language, connect with the right department, and track every step toward resolution.',
      primaryCta: 'Report a Problem',
      secondaryCta: 'How It Works',
    },
    problem: {
      heading: 'Public Problems. Unnecessary Barriers.',
      items: [
        {
          title: 'Language and literacy barriers',
          desc: 'Complex forms in unfamiliar languages discourage everyday citizens from reporting urgent civic needs.',
          image: '/images/branding/home-family-bg.jpg',
        },
        {
          title: 'Difficulty identifying the right department',
          desc: 'Citizens are often unsure whether roads, drainage, water, or electricity handles a specific local issue.',
          image: '/images/branding/ap-map.png',
        },
        {
          title: 'Duplicate complaints and delayed resolutions',
          desc: 'Repeated unlinked reports for the same issue scatter attention and slow down field coordination.',
          image: '/images/resolutions/roads-after.jpg',
        },
        {
          title: 'Lack of transparent complaint tracking',
          desc: 'Without clear progress updates or visual proof, residents rarely know when work is actually completed.',
          image: '/images/resolutions/drainage-after.jpg',
        },
      ],
    },
    intro: {
      heading: 'Governance Made Accessible.',
      description:
        'JANASEVA AI connects citizens and government departments through multilingual reporting, intelligent complaint classification, community incident detection, and transparent resolution tracking.',
      points: [
        'Voice-based complaint submission',
        'Local language support',
        'Real location detection',
        'Intelligent department identification',
        'Transparent grievance tracking',
      ],
    },
    features: {
      heading: 'Built for Every Citizen.',
      items: [
        {
          title: 'Voice-Based Reporting',
          desc: 'Citizens can explain their problems naturally by speaking instead of typing long forms.',
        },
        {
          title: 'Multilingual Accessibility',
          desc: 'Full English, Telugu, and Hindi support designed for inclusive civic participation.',
        },
        {
          title: 'Smart Location Detection',
          desc: 'Device location, reverse geocoding, and manual map selection for accurate pinpointing.',
        },
        {
          title: 'Intelligent Complaint Classification',
          desc: 'Identifies complaint categories, suggests priority, and identifies the appropriate department.',
        },
        {
          title: 'Community Incident Detection',
          desc: 'Identifies potentially related complaints and groups them into coordinated community incidents.',
        },
        {
          title: 'Transparent Resolution Tracking',
          desc: 'Track complaint status, view before-and-after resolution evidence, and share citizen feedback.',
        },
      ],
    },
    lifecycle: {
      heading: 'From Your Voice to Real Action.',
      steps: [
        { title: 'Citizen Reports Problem', desc: 'Submit by voice, text, photo, and location.' },
        { title: 'AI Analyses Complaint', desc: 'Classifies category, priority, and related issues.' },
        { title: 'Department Assignment', desc: 'Routed to the responsible civic department.' },
        { title: 'Officer Takes Action', desc: 'Field team inspects and resolves the issue.' },
        { title: 'Resolution Evidence Submitted', desc: 'After-work photos and completion notes posted.' },
        { title: 'Verification and Citizen Feedback', desc: 'Citizens review proof and confirm resolution.' },
      ],
    },
    community: {
      heading: 'Many Voices. One Coordinated Solution.',
      note: 'Illustrative workflow demonstration',
      explanation:
        'Grouping related complaints can reduce duplicate work and help departments prioritize public issues more effectively.',
      disclaimer:
        'Note: Multiple linked reports do not necessarily represent unique affected citizens.',
      cards: [
        {
          label: 'Report A',
          text: 'Citizen A reports a damaged road.',
          area: 'Near Main Market Junction',
        },
        {
          label: 'Report B',
          text: 'Citizen B reports a pothole at the same location.',
          area: 'Main Market Junction, Ward 12',
        },
        {
          label: 'Report C',
          text: 'Citizen C reports difficulty travelling on that road.',
          area: 'Market Road Stretch',
        },
      ],
      mergedTitle: 'Community Incident',
      mergedIncident: 'Damaged Road',
      mergedCountLabel: 'Linked Complaints',
      mergedCountValue: '3',
      mergedDeptLabel: 'Department',
      mergedDeptValue: 'Engineering',
      mergedStatusLabel: 'Status',
      mergedStatusValue: 'Assigned',
    },
    portals: {
      heading: 'One Platform. Three Connected Portals.',
      citizen: {
        title: 'Citizen Portal',
        points: [
          'Voice and text complaint reporting',
          'Real camera and photo uploads',
          'Location detection',
          'Complaint tracking',
          'Multilingual accessibility',
          'Citizen feedback',
        ],
        cta: 'Citizen Login',
      },
      officer: {
        title: 'Government Officer Portal',
        points: [
          'Assigned complaints',
          'Incident map',
          'Department tasks',
          'Status updates',
          'Resolution evidence',
          'Escalation management',
        ],
        cta: 'Officer Login',
      },
      admin: {
        title: 'Super Admin Portal',
        points: [
          'All complaints & community incidents',
          'Live incident map',
          'Department and officer management',
          'Resolution verification',
          'Recurring issues & performance analytics',
          'Reports and system settings',
        ],
        cta: 'Admin Login',
      },
    },
    accessibility: {
      heading: 'Technology That Speaks Your Language.',
      previewLabel: 'Interactive Language Preview',
      previewMessage:
        '“Tell us about a problem in your street using your voice or a photo. We help route it to the right department and keep you updated.”',
      previewHint: 'Select a language above to translate the entire landing page.',
      highlights: [
        'Voice-first interaction',
        'Simple instructions',
        'Large accessible buttons',
        'Multilingual support',
        'Mobile accessibility',
        'Citizens with limited digital literacy',
      ],
    },
    impact: {
      heading: 'Building More Responsive Communities.',
      items: [
        {
          title: 'Better access to public services',
          desc: 'Lowering language and technical barriers makes civic reporting welcoming for every household.',
          image: '/images/resolutions/roads-after.jpg',
        },
        {
          title: 'Reduced duplicate administrative work',
          desc: 'Grouping related complaints helps teams focus on coordinated action rather than fragmented tickets.',
          image: '/images/resolutions/drainage-after.jpg',
        },
        {
          title: 'More transparent grievance resolution',
          desc: 'Clear status timelines and before-and-after photos build trust between residents and officials.',
          image: '/images/branding/ai-assistant.jpg',
        },
        {
          title: 'Better identification of recurring public problems',
          desc: 'Spotting repeated local issues supports timely preventive maintenance and planning.',
          image: '/images/branding/home-family-bg.jpg',
        },
      ],
    },
    cta: {
      heading: 'Your Community. Your Voice. Your Future.',
      subtext: 'Take the first step toward a better community.',
      primary: 'Report Your Problem',
      secondary: 'Explore the Platform',
    },
    footer: {
      description:
        'An accessible, multilingual civic technology prototype connecting citizens and municipal departments for transparent local grievance resolution.',
      navTitle: 'Explore',
      portalsTitle: 'Portals',
      home: 'Home',
      about: 'About',
      features: 'Features',
      privacy: 'Privacy',
      contact: 'Help & Support',
      citizenPortal: 'Citizen Portal',
      officerPortal: 'Officer Portal',
      adminPortal: 'Super Admin Portal',
      disclaimer:
        'JANASEVA AI is an independent civic technology prototype and is not officially affiliated with any government agency.',
      copyright: '© 2026 JANASEVA AI',
    },
  },
  te: {
    nav: {
      home: 'హోమ్',
      about: 'గురించి',
      features: 'ఫీచర్లు',
      howItWorks: 'ఇది ఎలా పనిచేస్తుంది',
      portals: 'పోర్టల్స్',
      login: 'లాగిన్',
      citizenLogin: 'పౌరుల లాగిన్',
      officerLogin: 'ప్రభుత్వ అధికారి లాగిన్',
      adminLogin: 'సూపర్ అడ్మిన్ లాగిన్',
    },
    hero: {
      heading: 'మీ గళం. మెరుగైన సమాజం.',
      subtext:
        'మీ స్వంత భాషలో ప్రజా సమస్యలను తెలియజేయండి, సరైన శాఖను చేరుకోండి మరియు పరిష్కారం వరకు ప్రతి అడుగును ట్రాక్ చేయండి.',
      primaryCta: 'సమస్యను నమోదు చేయండి',
      secondaryCta: 'ఇది ఎలా పనిచేస్తుంది',
    },
    problem: {
      heading: 'ప్రజా సమస్యలు. అనవసర అడ్డంకులు.',
      items: [
        {
          title: 'భాష మరియు అక్షరాస్యత అడ్డంకులు',
          desc: 'తెలియని భాషల్లో ఉన్న క్లిష్టమైన ఫారాలు సాధారణ పౌరులను సమస్యలను తెలియజేయకుండా నిరుత్సాహపరుస్తాయి.',
          image: '/images/branding/home-family-bg.jpg',
        },
        {
          title: 'సరైన శాఖను గుర్తించడంలో కష్టం',
          desc: 'రోడ్లు, డ్రైనేజీ, నీరు లేదా విద్యుత్ సమస్యలను ఏ శాఖ చూసుకుంటుందో తెలియకపోవడం తరచుగా జరుగుతుంది.',
          image: '/images/branding/ap-map.png',
        },
        {
          title: 'నకిలీ ఫిర్యాదులు మరియు ఆలస్యమైన పరిష్కారాలు',
          desc: 'ఒకే సమస్యపై వేరువేరు ఫిర్యాదులు రావడం వల్ల సమన్వయం తగ్గి పరిష్కారం ఆలస్యం అవుతుంది.',
          image: '/images/resolutions/roads-after.jpg',
        },
        {
          title: 'పారదర్శక ట్రాకింగ్ లోపం',
          desc: 'స్పష్టమైన పురోగతి సమాచారం లేదా ఫోటో ఆధారాలు లేకపోవడంతో పని పూర్తయిందో లేదో తెలియదు.',
          image: '/images/resolutions/drainage-after.jpg',
        },
      ],
    },
    intro: {
      heading: 'అందరికీ అందుబాటులో పరిపాలన.',
      description:
        'JANASEVA AI బహుభాషా రిపోర్టింగ్, తెలివైన ఫిర్యాదు వర్గీకరణ, కమ్యూనిటీ సంఘటనల గుర్తింపు మరియు పారదర్శక ట్రాకింగ్ ద్వారా పౌరులు మరియు ప్రభుత్వ శాఖలను కలుపుతుంది.',
      points: [
        'వాయిస్ ఆధారిత ఫిర్యాదు నమోదు',
        'స్థానిక భాష మద్దతు',
        'నిజమైన లొకేషన్ గుర్తింపు',
        'తెలివైన శాఖ గుర్తింపు',
        'పారదర్శక ఫిర్యాదు ట్రాకింగ్',
      ],
    },
    features: {
      heading: 'ప్రతి పౌరుని కోసం రూపొందించబడింది.',
      items: [
        {
          title: 'వాయిస్ ఆధారిత రిపోర్టింగ్',
          desc: 'పొడవైన ఫారాలు టైప్ చేయకుండా మాట్లాడి సమస్యలను సులభంగా వివరించవచ్చు.',
        },
        {
          title: 'బహుభాషా అందుబాటు',
          desc: 'ప్రతి ఒక్కరికీ సులభంగా ఉండేలా తెలుగు, ఇంగ్లీష్ మరియు హిందీ మద్దతు.',
        },
        {
          title: 'స్మార్ట్ లొకేషన్ గుర్తింపు',
          desc: 'సరైన స్థలాన్ని గుర్తించేందుకు డివైజ్ లొకేషన్, రివర్స్ జియోకోడింగ్ మరియు మ్యాప్ ఎంపిక.',
        },
        {
          title: 'తెలివైన ఫిర్యాదు వర్గీకరణ',
          desc: 'ఫిర్యాదు వర్గాన్ని గుర్తించి, ప్రాధాన్యతను సూచించి, సరైన శాఖను గుర్తిస్తుంది.',
        },
        {
          title: 'కమ్యూనిటీ సంఘటనల గుర్తింపు',
          desc: 'సంబంధిత ఫిర్యాదులను గుర్తించి వాటిని ఒకే కమ్యూనిటీ సంఘటనగా సమూహపరుస్తుంది.',
        },
        {
          title: 'పారదర్శక పరిష్కార ట్రాకింగ్',
          desc: 'ఫిర్యాదు స్థితి, ముందు-తర్వాత ఫోటో ఆధారాలు మరియు పౌర అభిప్రాయాలను చూడవచ్చు.',
        },
      ],
    },
    lifecycle: {
      heading: 'మీ గళం నుండి నిజమైన చర్య వరకు.',
      steps: [
        { title: 'పౌరుడు సమస్యను నమోదు చేస్తారు', desc: 'వాయిస్, టెక్స్ట్, ఫోటో మరియు లొకేషన్‌తో సమర్పించండి.' },
        { title: 'AI ఫిర్యాదును విశ్లేషిస్తుంది', desc: 'వర్గం, ప్రాధాన్యత మరియు సంబంధిత సమస్యలను గుర్తిస్తుంది.' },
        { title: 'శాఖ కేటాయింపు', desc: 'బాధ్యత గల ప్రభుత్వ శాఖకు పంపబడుతుంది.' },
        { title: 'అధికారి చర్య తీసుకుంటారు', desc: 'ఫీల్డ్ బృందం పరిశీలించి సమస్యను పరిష్కరిస్తుంది.' },
        { title: 'పరిష్కార ఆధారాలు సమర్పణ', desc: 'పని పూర్తయిన ఫోటోలు మరియు గమనికలు నమోదు చేయబడతాయి.' },
        { title: 'ధృవీకరణ మరియు పౌర అభిప్రాయం', desc: 'పౌరులు ఆధారాలను పరిశీలించి పరిష్కారాన్ని నిర్ధారిస్తారు.' },
      ],
    },
    community: {
      heading: 'అనేక గళాలు. ఒకే సమన్వయ పరిష్కారం.',
      note: 'ఉదాహరణ వర్క్‌ఫ్లో ప్రదర్శన',
      explanation:
        'సంబంధిత ఫిర్యాదులను సమూహపరచడం వల్ల నకిలీ పనులు తగ్గి శాఖలు ముఖ్యమైన ప్రజా సమస్యలకు ప్రాధాన్యత ఇవ్వగలవు.',
      disclaimer:
        'గమనిక: మూడు లింక్ చేయబడిన నివేదికలు తప్పనిసరిగా ముగ్గురు వేర్వేరు ప్రభావిత పౌరులను సూచించవు.',
      cards: [
        {
          label: 'నివేదిక A',
          text: 'పౌరుడు A దెబ్బతిన్న రోడ్డు గురించి ఫిర్యాదు చేశారు.',
          area: 'మెయిన్ మార్కెట్ జంక్షన్ సమీపంలో',
        },
        {
          label: 'నివేదిక B',
          text: 'పౌరుడు B అదే స్థలంలో గుంత గురించి తెలియజేశారు.',
          area: 'మెయిన్ మార్కెట్ జంక్షన్, వార్డు 12',
        },
        {
          label: 'నివేదిక C',
          text: 'పౌరుడు C ఆ రోడ్డుపై ప్రయాణించడంలో ఇబ్బందిని నివేదించారు.',
          area: 'మార్కెట్ రోడ్ ప్రాంతం',
        },
      ],
      mergedTitle: 'కమ్యూనిటీ సంఘటన',
      mergedIncident: 'దెబ్బతిన్న రోడ్డు',
      mergedCountLabel: 'లింక్ చేసిన ఫిర్యాదులు',
      mergedCountValue: '3',
      mergedDeptLabel: 'శాఖ',
      mergedDeptValue: 'ఇంజనీరింగ్',
      mergedStatusLabel: 'స్థితి',
      mergedStatusValue: 'కేటాయించబడింది',
    },
    portals: {
      heading: 'ఒకే వేదిక. మూడు అనుసంధానిత పోర్టల్స్.',
      citizen: {
        title: 'పౌరుల పోర్టల్',
        points: [
          'వాయిస్ మరియు టెక్స్ట్ ఫిర్యాదు నమోదు',
          'కెమెరా మరియు ఫోటో అప్‌లోడ్‌లు',
          'లొకేషన్ గుర్తింపు',
          'ఫిర్యాదు ట్రాకింగ్',
          'బహుభాషా అందుబాటు',
          'పౌర అభిప్రాయం',
        ],
        cta: 'పౌరుల లాగిన్',
      },
      officer: {
        title: 'ప్రభుత్వ అధికారి పోర్టల్',
        points: [
          'కేటాయించిన ఫిర్యాదులు',
          'సంఘటనల మ్యాప్',
          'శాఖ పనులు',
          'స్థితి నవీకరణలు',
          'పరిష్కార ఆధారాలు',
          'ఎస్కలేషన్ నిర్వహణ',
        ],
        cta: 'అధికారి లాగిన్',
      },
      admin: {
        title: 'సూపర్ అడ్మిన్ పోర్టల్',
        points: [
          'అన్ని ఫిర్యాదులు & కమ్యూనిటీ సంఘటనలు',
          'లైవ్ సంఘటనల మ్యాప్',
          'శాఖలు మరియు అధికారుల నిర్వహణ',
          'పరిష్కార ధృవీకరణ',
          'పునరావృత సమస్యలు & విశ్లేషణ',
          'నివేదికలు మరియు సెట్టింగ్‌లు',
        ],
        cta: 'అడ్మిన్ లాగిన్',
      },
    },
    accessibility: {
      heading: 'మీ భాష మాట్లాడే సాంకేతికత.',
      previewLabel: 'ఇంటరాక్టివ్ భాషా ప్రివ్యూ',
      previewMessage:
        '“మీ వీధిలోని సమస్యను మీ వాయిస్ లేదా ఫోటో ద్వారా తెలియజేయండి. సరైన శాఖకు పంపించి ప్రతి అప్‌డేట్ మీకు తెలియజేస్తాము.”',
      previewHint: 'మొత్తం పేజీని అనువదించడానికి పైన భాషను ఎంచుకోండి.',
      highlights: [
        'వాయిస్-ఫస్ట్ ఇంటరాక్షన్',
        'సరళమైన సూచనలు',
        'పెద్ద సులభ బటన్లు',
        'బహుభాషా మద్దతు',
        'మొబైల్ అందుబాటు',
        'పరిమిత డిజిటల్ పరిజ్ఞానం ఉన్న పౌరులకు అనుకూలం',
      ],
    },
    impact: {
      heading: 'మరింత స్పందించే సమాజాల నిర్మాణం.',
      items: [
        {
          title: 'ప్రజా సేవలకు మెరుగైన అందుబాటు',
          desc: 'భాష మరియు సాంకేతిక అడ్డంకులను తగ్గించి ప్రతి కుటుంబానికి సులభతరం చేస్తుంది.',
          image: '/images/resolutions/roads-after.jpg',
        },
        {
          title: 'నకిలీ పరిపాలనా పనుల తగ్గింపు',
          desc: 'సంబంధిత ఫిర్యాదులను సమూహపరచడం వల్ల సమన్వయ చర్యలపై దృష్టి పెట్టవచ్చు.',
          image: '/images/resolutions/drainage-after.jpg',
        },
        {
          title: 'మరింత పారదర్శక ఫిర్యాదు పరిష్కారం',
          desc: 'స్పష్టమైన టైమ్‌లైన్‌లు మరియు ఫోటో ఆధారాలు పౌరులలో నమ్మకాన్ని పెంచుతాయి.',
          image: '/images/branding/ai-assistant.jpg',
        },
        {
          title: 'పునరావృత సమస్యల మెరుగైన గుర్తింపు',
          desc: 'తరచుగా వచ్చే సమస్యలను గుర్తించి ముందస్తు నిర్వహణ చేపట్టడానికి సహాయపడుతుంది.',
          image: '/images/branding/home-family-bg.jpg',
        },
      ],
    },
    cta: {
      heading: 'మీ సమాజం. మీ గళం. మీ భవిష్యత్తు.',
      subtext: 'మెరుగైన సమాజం వైపు మొదటి అడుగు వేయండి.',
      primary: 'మీ సమస్యను నమోదు చేయండి',
      secondary: 'వేదికను అన్వేషించండి',
    },
    footer: {
      description:
        'పారదర్శక స్థానిక ఫిర్యాదు పరిష్కారం కోసం పౌరులు మరియు మునిసిపల్ శాఖలను కలిపే బహుభాషా సివిక్ టెక్నాలజీ ప్రోటోటైప్.',
      navTitle: 'అన్వేషించండి',
      portalsTitle: 'పోర్టల్స్',
      home: 'హోమ్',
      about: 'గురించి',
      features: 'ఫీచర్లు',
      privacy: 'గోప్యత',
      contact: 'సహాయం & మద్దతు',
      citizenPortal: 'పౌరుల పోర్టల్',
      officerPortal: 'అధికారి పోర్టల్',
      adminPortal: 'సూపర్ అడ్మిన్ పోర్టల్',
      disclaimer:
        'JANASEVA AI ఒక స్వతంత్ర సివిక్ టెక్నాలజీ ప్రోటోటైప్ మరియు ఏ ప్రభుత్వ సంస్థతో అధికారికంగా అనుబంధించబడలేదు.',
      copyright: '© 2026 JANASEVA AI',
    },
  },
  hi: {
    nav: {
      home: 'होम',
      about: 'परिचय',
      features: 'विशेषताएँ',
      howItWorks: 'यह कैसे काम करता है',
      portals: 'पोर्टल',
      login: 'लॉगिन',
      citizenLogin: 'नागरिक लॉगिन',
      officerLogin: 'सरकारी अधिकारी लॉगिन',
      adminLogin: 'सुपर एडमिन लॉगिन',
    },
    hero: {
      heading: 'आपकी आवाज़। बेहतर समुदाय।',
      subtext:
        'अपनी भाषा में सार्वजनिक समस्याओं की रिपोर्ट करें, सही विभाग से जुड़ें और समाधान के हर कदम को ट्रैक करें।',
      primaryCta: 'समस्या दर्ज करें',
      secondaryCta: 'यह कैसे काम करता है',
    },
    problem: {
      heading: 'सार्वजनिक समस्याएँ। अनावश्यक बाधाएँ।',
      items: [
        {
          title: 'भाषा और साक्षरता की बाधाएँ',
          desc: 'अपरिचित भाषाओं में जटिल फॉर्म आम नागरिकों को स्थानीय समस्याएँ दर्ज करने से रोकते हैं।',
          image: '/images/branding/home-family-bg.jpg',
        },
        {
          title: 'सही विभाग की पहचान में कठिनाई',
          desc: 'सड़क, जल निकासी, पानी या बिजली की समस्या किस विभाग के अंतर्गत आती है, यह अक्सर स्पष्ट नहीं होता।',
          image: '/images/branding/ap-map.png',
        },
        {
          title: 'दोहरी शिकायतें और देरी से समाधान',
          desc: 'एक ही समस्या की अलग-अलग रिपोर्टें समन्वय को कमज़ोर करती हैं और समाधान में देरी होती है।',
          image: '/images/resolutions/roads-after.jpg',
        },
        {
          title: 'पारदर्शी ट्रैकिंग का अभाव',
          desc: 'स्पष्ट अपडेट या फोटो प्रमाण के बिना निवासियों को पता नहीं चलता कि काम वास्तव में पूरा हुआ या नहीं।',
          image: '/images/resolutions/drainage-after.jpg',
        },
      ],
    },
    intro: {
      heading: 'शासन सबके लिए सुलभ।',
      description:
        'JANASEVA AI बहुभाषी रिपोर्टिंग, बुद्धिमान शिकायत वर्गीकरण, सामुदायिक घटना पहचान और पारदर्शी समाधान ट्रैकिंग के माध्यम से नागरिकों और विभागों को जोड़ता है।',
      points: [
        'वॉयस-आधारित शिकायत सबमिशन',
        'स्थानीय भाषा समर्थन',
        'सटीक स्थान पहचान',
        'बुद्धिमान विभाग पहचान',
        'पारदर्शी शिकायत ट्रैकिंग',
      ],
    },
    features: {
      heading: 'हर नागरिक के लिए निर्मित।',
      items: [
        {
          title: 'वॉयस-आधारित रिपोर्टिंग',
          desc: 'नागरिक लंबे फॉर्म टाइप करने के बजाय बोलकर अपनी समस्याएँ समझा सकते हैं।',
        },
        {
          title: 'बहुभाषी पहुँच',
          desc: 'समावेशी नागरिक भागीदारी के लिए अंग्रेज़ी, तेलुगु और हिंदी का पूर्ण समर्थन।',
        },
        {
          title: 'स्मार्ट स्थान पहचान',
          desc: 'सटीक स्थान के लिए डिवाइस लोकेशन, रिवर्स जियोकोडिंग और मैन्युअल मैप चयन।',
        },
        {
          title: 'बुद्धिमान शिकायत वर्गीकरण',
          desc: 'शिकायत श्रेणियों की पहचान करता है, प्राथमिकता सुझाता है और उपयुक्त विभाग निर्धारित करता है।',
        },
        {
          title: 'सामुदायिक घटना पहचान',
          desc: 'संभावित रूप से संबंधित शिकायतों को पहचानकर एक सामुदायिक घटना में समूहित करता है।',
        },
        {
          title: 'पारदर्शी समाधान ट्रैकिंग',
          desc: 'शिकायत की स्थिति, पहले-और-बाद के प्रमाण फोटो और नागरिक प्रतिक्रिया देखें।',
        },
      ],
    },
    lifecycle: {
      heading: 'आपकी आवाज़ से वास्तविक कार्रवाई तक।',
      steps: [
        { title: 'नागरिक समस्या दर्ज करते हैं', desc: 'वॉयस, टेक्स्ट, फोटो और स्थान के साथ सबमिट करें।' },
        { title: 'AI शिकायत का विश्लेषण करता है', desc: 'श्रेणी, प्राथमिकता और संबंधित समस्याओं की पहचान।' },
        { title: 'विभाग आवंटन', desc: 'जिम्मेदार नागरिक विभाग को भेजा जाता है।' },
        { title: 'अधिकारी कार्रवाई करते हैं', desc: 'फ़ील्ड टीम जाँच करके समस्या का समाधान करती है।' },
        { title: 'समाधान प्रमाण प्रस्तुत', desc: 'कार्य के बाद के फोटो और विवरण अपलोड किए जाते हैं।' },
        { title: 'सत्यापन और नागरिक प्रतिक्रिया', desc: 'नागरिक प्रमाण की समीक्षा करके समाधान की पुष्टि करते हैं।' },
      ],
    },
    community: {
      heading: 'अनेक आवाज़ें। एक समन्वित समाधान।',
      note: 'उदाहरण वर्कफ़्लो प्रदर्शन',
      explanation:
        'संबंधित शिकायतों को समूहित करने से दोहरा काम कम होता है और विभागों को प्राथमिकता तय करने में मदद मिलती है।',
      disclaimer:
        'नोट: तीन लिंक की गई रिपोर्टें आवश्यक रूप से तीन अलग प्रभावित नागरिकों का प्रतिनिधित्व नहीं करतीं।',
      cards: [
        {
          label: 'रिपोर्ट A',
          text: 'नागरिक A ने क्षतिग्रस्त सड़क की रिपोर्ट की।',
          area: 'मुख्य बाज़ार जंक्शन के पास',
        },
        {
          label: 'रिपोर्ट B',
          text: 'नागरिक B ने उसी स्थान पर गड्ढे की रिपोर्ट की।',
          area: 'मुख्य बाज़ार जंक्शन, वार्ड 12',
        },
        {
          label: 'रिपोर्ट C',
          text: 'नागरिक C ने उस सड़क पर यात्रा में कठिनाई की रिपोर्ट की।',
          area: 'बाज़ार रोड क्षेत्र',
        },
      ],
      mergedTitle: 'सामुदायिक घटना',
      mergedIncident: 'क्षतिग्रस्त सड़क',
      mergedCountLabel: 'लिंक की गई शिकायतें',
      mergedCountValue: '3',
      mergedDeptLabel: 'विभाग',
      mergedDeptValue: 'इंजीनियरिंग',
      mergedStatusLabel: 'स्थिति',
      mergedStatusValue: 'सौंपा गया',
    },
    portals: {
      heading: 'एक प्लेटफ़ॉर्म। तीन जुड़े हुए पोर्टल।',
      citizen: {
        title: 'नागरिक पोर्टल',
        points: [
          'वॉयस और टेक्स्ट शिकायत रिपोर्टिंग',
          'वास्तविक कैमरा और फोटो अपलोड',
          'स्थान पहचान',
          'शिकायत ट्रैकिंग',
          'बहुभाषी पहुँच',
          'नागरिक प्रतिक्रिया',
        ],
        cta: 'नागरिक लॉगिन',
      },
      officer: {
        title: 'सरकारी अधिकारी पोर्टल',
        points: [
          'सौंपी गई शिकायतें',
          'घटना मानचित्र',
          'विभागीय कार्य',
          'स्थिति अपडेट',
          'समाधान प्रमाण',
          'एस्केलेशन प्रबंधन',
        ],
        cta: 'अधिकारी लॉगिन',
      },
      admin: {
        title: 'सुपर एडमिन पोर्टल',
        points: [
          'सभी शिकायतें और सामुदायिक घटनाएँ',
          'लाइव घटना मानचित्र',
          'विभाग और अधिकारी प्रबंधन',
          'समाधान सत्यापन',
          'बार-बार की समस्याएँ और विश्लेषण',
          'रिपोर्ट और सिस्टम सेटिंग्स',
        ],
        cta: 'एडमिन लॉगिन',
      },
    },
    accessibility: {
      heading: 'ऐसी तकनीक जो आपकी भाषा बोले।',
      previewLabel: 'इंटरैक्टिव भाषा पूर्वावलोकन',
      previewMessage:
        '“अपनी आवाज़ या फोटो के माध्यम से अपनी गली की समस्या बताएँ। हम इसे सही विभाग तक पहुँचाकर आपको हर अपडेट देते हैं।”',
      previewHint: 'पूरे पृष्ठ का अनुवाद करने के लिए ऊपर कोई भाषा चुनें।',
      highlights: [
        'वॉयस-फर्स्ट इंटरैक्शन',
        'सरल निर्देश',
        'बड़े सुलभ बटन',
        'बहुभाषी समर्थन',
        'मोबाइल पहुँच',
        'सीमित डिजिटल साक्षरता वाले नागरिकों के लिए उपयुक्त',
      ],
    },
    impact: {
      heading: 'अधिक उत्तरदायी समुदायों का निर्माण।',
      items: [
        {
          title: 'सार्वजनिक सेवाओं तक बेहतर पहुँच',
          desc: 'भाषा और तकनीकी बाधाओं को कम करके हर परिवार के लिए रिपोर्टिंग सरल बनाता है।',
          image: '/images/resolutions/roads-after.jpg',
        },
        {
          title: 'दोहरे प्रशासनिक कार्य में कमी',
          desc: 'संबंधित शिकायतों को समूहित करने से टीमें समन्वित कार्रवाई पर ध्यान केंद्रित कर पाती हैं।',
          image: '/images/resolutions/drainage-after.jpg',
        },
        {
          title: 'अधिक पारदर्शी शिकायत समाधान',
          desc: 'स्पष्ट टाइमलाइन और पहले-और-बाद के फोटो निवासियों और अधिकारियों के बीच विश्वास बढ़ाते हैं।',
          image: '/images/branding/ai-assistant.jpg',
        },
        {
          title: 'बार-बार होने वाली समस्याओं की बेहतर पहचान',
          desc: 'दोहराई जाने वाली समस्याओं को देखकर समय पर निवारक रखरखाव संभव होता है।',
          image: '/images/branding/home-family-bg.jpg',
        },
      ],
    },
    cta: {
      heading: 'आपका समुदाय। आपकी आवाज़। आपका भविष्य।',
      subtext: 'एक बेहतर समुदाय की ओर पहला कदम बढ़ाएँ।',
      primary: 'अपनी समस्या दर्ज करें',
      secondary: 'प्लेटफ़ॉर्म देखें',
    },
    footer: {
      description:
        'पारदर्शी स्थानीय शिकायत समाधान के लिए नागरिकों और नगर विभागों को जोड़ने वाला सुलभ, बहुभाषी सिविक टेक प्रोटोटाइप।',
      navTitle: 'एक्सप्लोर करें',
      portalsTitle: 'पोर्टल',
      home: 'होम',
      about: 'परिचय',
      features: 'विशेषताएँ',
      privacy: 'गोपनीयता',
      contact: 'सहायता और समर्थन',
      citizenPortal: 'नागरिक पोर्टल',
      officerPortal: 'अधिकारी पोर्टल',
      adminPortal: 'सुपर एडमिन पोर्टल',
      disclaimer:
        'JANASEVA AI एक स्वतंत्र सिविक टेक्नोलॉजी प्रोटोटाइप है और किसी भी सरकारी एजेंसी से आधिकारिक रूप से संबद्ध नहीं है।',
      copyright: '© 2026 JANASEVA AI',
    },
  },
};
