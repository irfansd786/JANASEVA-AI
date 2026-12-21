import type {
  AuditLogEntry,
  CitizenFeedback,
  Complaint,
  ComplaintCategoryId,
  ComplaintStatus,
  DepartmentTask,
  EscalationRecord,
  EvidenceRecord,
  MasterIncident,
  NotificationItem,
  PriorityLevel,
  StatusUpdate,
  SystemSettings,
} from '@/types';
import { CATEGORY_MAP } from './departments';
import { AP_LOCATIONS, INITIAL_CITIZENS } from './users';
import { INITIAL_OFFICERS } from './officers';

export const DEFAULT_SYSTEM_SETTINGS: SystemSettings = {
  duplicateDistanceMeters: 1500,
  duplicateSimilarityThreshold: 0.35,
  criticalAutoEscalateHours: 12,
  allowCitizenVoiceAutoStart: false,
  offlineBannerEnabled: true,
  categoryRoutingRules: {
    roads: 'dept-roads',
    drainage: 'dept-drainage',
    garbage: 'dept-sanitation',
    water: 'dept-water',
    electricity: 'dept-electricity',
    streetlights: 'dept-streetlights',
    public_health: 'dept-infra',
    administration: 'dept-infra',
    town_planning: 'dept-infra',
    transportation: 'dept-transport',
    buildings: 'dept-infra',
    parks: 'dept-parks',
    public_service_accountability: 'dept-public-service',
    education_welfare: 'dept-education',
    other: 'dept-infra',
  },
  priorityThresholds: {
    critical: 72,
    high: 52,
    medium: 34,
  },
  defaultSlaHours: {
    CRITICAL: 12,
    HIGH: 24,
    MEDIUM: 48,
    LOW: 96,
  },
  collectiveEscalationRules: {
    publicServiceThreshold: 10,
    educationThreshold: 100,
    matchingPeriodDays: 30,
    requireUniqueContributors: true,
    urgentIssueEscalationEnabled: true,
    manualEscalationReviewEnabled: true,
  },
};

function daysAgo(days: number, extraHours = 0): string {
  return new Date(Date.now() - days * 86400000 - extraHours * 3600000).toISOString();
}

function hoursFrom(iso: string, hours: number): string {
  return new Date(new Date(iso).getTime() + hours * 3600000).toISOString();
}

// Deterministic PRNG so seeded data is stable and consistent across resets
function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const SAMPLE_TITLES: Record<ComplaintCategoryId, string[]> = {
  roads: [
    'Deep potholes causing waterlogging on main road',
    'Cracked asphalt road edge near school crossing',
    'Damaged road stretch after pipeline digging',
    'Missing culvert slab near bus stop road',
  ],
  drainage: [
    'Overflowing stormwater drain spilling onto street',
    'Blocked sewage gutter causing foul smell near houses',
    'Clogged culvert drain with plastic waste accumulation',
    'Open manhole cover posing hazard on main lane',
  ],
  garbage: [
    'Overflowing municipal waste bins left uncollected',
    'Garbage pile accumulated beside vegetable market',
    'Irregular morning sanitation pickup in residential lane',
    'Construction debris and trash blocking footpath',
  ],
  water: [
    'Public drinking water pipeline leaking continuously',
    'Low water pressure in morning supply for two days',
    'Broken standpost tap wasting potable water',
    'Cloudy water reported in ward tap connection',
  ],
  electricity: [
    'Low-hanging overhead power cable near street corner',
    'Sparking junction box on distribution transformer pole',
    'Repeated voltage fluctuations affecting street homes',
    'Tilted electric pole needing structural inspection',
  ],
  streetlights: [
    'Three consecutive LED streetlights not working at night',
    'Dark road stretch near community hall after sunset',
    'Flickering streetlight pole near bus shelter',
    'Timer fault leaving streetlights off during evening',
  ],
  transportation: [
    'Broken seating and rusted roof at local bus shelter',
    'Faded zebra crossing near government high school',
    'Bus stop signboard damaged after heavy winds',
    'Drain water pooling at public bus boarding bay',
  ],
  buildings: [
    'Roof seepage inside ward community hall reading room',
    'Broken water tap in public primary school washroom',
    'Cracked boundary wall near municipal health clinic',
    'Damaged entrance ramp at citizen facilitation center',
  ],
  parks: [
    'Overgrown branches overhanging park walking track',
    'Broken benches and unlit corner in neighborhood park',
    'Water stagnation in children play area after rain',
    'Damaged swing chain needing safety replacement',
  ],
  public_health: [
    'Mosquito fogging requested after stagnant water buildup',
    'Primary health center drinking water filter repair needed',
    'Unsanitary drain condition raising public health concern',
    'Stray waste near local clinic requiring disinfection',
  ],
  administration: [
    'Delay in issuing ward residence verification letter',
    'Citizen service counter signage unclear at ward office',
    'Long waiting queue for basic civic certificate inquiry',
    'Incomplete notice board information on office hours',
  ],
  town_planning: [
    'Encroachment blocking public pedestrian setback area',
    'Unauthorized construction debris stacked on road margin',
    'Unclear plot boundary marker near public park lane',
    'Missing building safety barricade near active work site',
  ],
  other: [
    'Missing directional street nameplate at main junction',
    'Loose signboard hanging over pedestrian walkway',
    'Unused debris left near civic square entrance',
    'Public notice board glass cracked at ward office',
  ],
  public_service_accountability: [
    'Repeated visits without application processing at local office',
    'Staff unavailability during working hours at citizen counter',
    'Service delay and lack of proper guidance for certificates',
    'Suspected misconduct reported at public service desk',
  ],
  education_welfare: [
    'Poor toilet and drinking water facilities in government school',
    'Damaged classroom roof requiring urgent safety inspection',
    'Mid-day meal quality and hygiene concern reported by parents',
    'Insufficient benches and classroom ventilation in high school',
  ],
};

const TELUGU_SAMPLES: Partial<Record<ComplaintCategoryId, string>> = {
  drainage: 'మా వీధిలో కాలువ మురుగునీరు రోడ్డుపైకి పొంగి ప్రవహిస్తోంది. దుర్వాసన వస్తోంది, దయచేసి వెంటనే శుభ్రం చేయండి.',
  roads: 'మా గ్రామంలో ప్రధాన రోడ్డు చాలా గుంతలుగా ఉంది. వర్షం వస్తే నీరు నిలిచిపోతోంది.',
  garbage: 'మా కాలనీలో చెత్త కుప్పలు పేరుకుపోయాయి. రెండు రోజులుగా చెత్త బండి రాలేదు.',
  water: 'మంచినీటి పైపు పగిలిపోయి రోడ్డుపై నీరు వృథా అవుతోంది. దయచేసి మరమ్మత్తు చేయండి.',
  streetlights: 'మా వీధిలో మూడు రోజులుగా వీధి దీపాలు వెలగడం లేదు. రాత్రివేళ చీకటిగా ఉంది.',
};

const FEEDBACK_COMMENTS_POSITIVE = [
  'Work completed neatly and drainage is flowing smoothly now.',
  'Officer responded quickly and shared clear after-repair photos.',
  'Much better lighting on our street after the LED repair.',
  'Road patch is level and safe for school children.',
  'Good follow-up from the local sanitation team.',
];

const REOPEN_REASONS = [
  'Stagnant water returned after light rain; drain needs deeper desilting.',
  'Only surface garbage was moved; waste beside the culvert remains.',
  'Patch broke loose again after heavy vehicle traffic.',
  'Streetlight worked one night and turned off again.',
];

export interface SeedDataset {
  complaints: Complaint[];
  incidents: MasterIncident[];
  tasks: DepartmentTask[];
  evidence: EvidenceRecord[];
  feedback: CitizenFeedback[];
  escalations: EscalationRecord[];
  notifications: NotificationItem[];
  auditLogs: AuditLogEntry[];
}

export function generateSeedDataset(): SeedDataset {
  const rng = createRng(20260520);
  const complaints: Complaint[] = [];
  const incidents: MasterIncident[] = [];
  const tasks: DepartmentTask[] = [];
  const evidence: EvidenceRecord[] = [];
  const feedback: CitizenFeedback[] = [];
  const escalations: EscalationRecord[] = [];
  const notifications: NotificationItem[] = [];
  const auditLogs: AuditLogEntry[] = [];

  const categories: ComplaintCategoryId[] = [
    'drainage',
    'roads',
    'garbage',
    'water',
    'streetlights',
    'electricity',
    'transportation',
    'buildings',
    'parks',
    'other',
  ];

  // Helper to push consistent status history
  const buildHistory = (
    complaintId: string,
    createdAt: string,
    status: ComplaintStatus,
    officerName: string,
    officerId: string,
    deptName: string,
  ): StatusUpdate[] => {
    const history: StatusUpdate[] = [
      {
        id: `SU-${complaintId}-1`,
        complaintId,
        fromStatus: null,
        toStatus: 'SUBMITTED',
        actorId: 'system',
        actorName: 'JANASEVA AI System',
        actorRole: 'system',
        message: 'Complaint registered and assigned a unique tracking ID.',
        createdAt,
      },
    ];
    if (status === 'SUBMITTED') return history;
    history.push({
      id: `SU-${complaintId}-2`,
      complaintId,
      fromStatus: 'SUBMITTED',
      toStatus: 'ASSIGNED',
      actorId: 'system',
      actorName: 'Routing Engine (Demo)',
      actorRole: 'system',
      message: `Routed to ${deptName} (${officerName}).`,
      createdAt: hoursFrom(createdAt, 2),
    });
    if (status === 'ASSIGNED' || status === 'UNDER_REVIEW') return history;
    history.push({
      id: `SU-${complaintId}-3`,
      complaintId,
      fromStatus: 'ASSIGNED',
      toStatus: 'IN_PROGRESS',
      actorId: officerId,
      actorName: officerName,
      actorRole: 'officer',
      message: 'Field team dispatched for inspection and repair work.',
      createdAt: hoursFrom(createdAt, 8),
    });
    if (status === 'IN_PROGRESS' || status === 'ESCALATED') {
      if (status === 'ESCALATED') {
        history.push({
          id: `SU-${complaintId}-4`,
          complaintId,
          fromStatus: 'IN_PROGRESS',
          toStatus: 'ESCALATED',
          actorId: 'adm-01',
          actorName: 'Dr. Kavitha Deshmukh',
          actorRole: 'admin',
          message: 'Escalated due to SLA breach or critical citizen impact.',
          createdAt: hoursFrom(createdAt, 32),
        });
      }
      return history;
    }
    history.push({
      id: `SU-${complaintId}-4`,
      complaintId,
      fromStatus: 'IN_PROGRESS',
      toStatus: 'AWAITING_VERIFICATION',
      actorId: officerId,
      actorName: officerName,
      actorRole: 'officer',
      message: 'Repair work completed and evidence uploaded for citizen verification.',
      createdAt: hoursFrom(createdAt, 24),
    });
    if (status === 'AWAITING_VERIFICATION') return history;
    if (status === 'REOPENED') {
      history.push({
        id: `SU-${complaintId}-5`,
        complaintId,
        fromStatus: 'AWAITING_VERIFICATION',
        toStatus: 'REOPENED',
        actorId: 'cit-01',
        actorName: 'Citizen Feedback',
        actorRole: 'citizen',
        message: 'Citizen marked issue as Not Solved and reopened for follow-up.',
        createdAt: hoursFrom(createdAt, 36),
      });
      return history;
    }
    history.push({
      id: `SU-${complaintId}-5`,
      complaintId,
      fromStatus: 'AWAITING_VERIFICATION',
      toStatus: 'RESOLVED',
      actorId: 'cit-01',
      actorName: 'Citizen Verification',
      actorRole: 'citizen',
      message: 'Citizen confirmed the problem is solved and closed the complaint.',
      createdAt: hoursFrom(createdAt, 38),
    });
    return history;
  };

  // --- FLAGSHIP HACKATHON DEMO RECORDS (JS-1001 to JS-1004) ---
  const flag1Created = daysAgo(2, 4);
  const flag1EvBefore: EvidenceRecord = {
    id: 'EV-1001-B',
    complaintId: 'JS-1001',
    type: 'citizen_before',
    attachments: [
      {
        id: 'MED-1001-B',
        name: 'kothapeta-drain-overflow.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 94200,
        url: '/images/categories/drainage.jpg',
        fingerprint: 'fp-demo-drain-1001',
        capturedAt: flag1Created,
        persisted: true,
        isDemoAsset: true,
        kind: 'photo',
        locationHint: { lat: 16.3147, lng: 80.4475 },
      },
    ],
    notes: 'Roadside drain overflowing outside Ward 12 primary school.',
    submittedById: 'cit-02',
    submittedByName: 'Padmavathi Devi',
    submittedAt: flag1Created,
    verificationChecks: {
      hasDuplicateFingerprint: false,
      missingEvidence: false,
      simulatedVisualNote: 'Demo asset representing clogged stormwater drain overflow.',
    },
  };
  evidence.push(flag1EvBefore);

  // Flagship Task set (multi-department coordination)
  const task1: DepartmentTask = {
    id: 'TSK-1001-A',
    complaintId: 'JS-1001',
    incidentId: 'INC-1001',
    departmentId: 'dept-drainage',
    assignedOfficerId: 'off-01',
    title: 'Clear blocked stormwater culvert',
    description: 'Desilt 40m concrete channel and restore steady runoff near Kothapeta junction.',
    mandatory: true,
    status: 'IN_PROGRESS',
    deadline: daysAgo(-1),
    progressNotes: ['Desilting crew deployed at 8:30 AM.'],
    evidenceIds: [],
    createdAt: hoursFrom(flag1Created, 4),
    updatedAt: daysAgo(0, 3),
  };
  const task2: DepartmentTask = {
    id: 'TSK-1001-B',
    complaintId: 'JS-1001',
    incidentId: 'INC-1001',
    departmentId: 'dept-sanitation',
    assignedOfficerId: 'off-06',
    title: 'Remove plastic waste & disinfect edge',
    description: 'Collect clogged plastic waste pulled from the drain and spray bleaching powder.',
    mandatory: true,
    status: 'COMPLETED',
    deadline: daysAgo(-1),
    progressNotes: ['Two cartloads of plastic waste cleared and area swept.'],
    evidenceIds: [],
    createdAt: hoursFrom(flag1Created, 4),
    updatedAt: daysAgo(0, 5),
    completedAt: daysAgo(0, 5),
  };
  const task3: DepartmentTask = {
    id: 'TSK-1001-C',
    complaintId: 'JS-1001',
    incidentId: 'INC-1001',
    departmentId: 'dept-roads',
    assignedOfficerId: 'off-02',
    title: 'Repair eroded road shoulder beside drain',
    description: 'Fill pothole strip undermined by overflowing water once drain is dry.',
    mandatory: true,
    status: 'PENDING',
    deadline: daysAgo(-2),
    progressNotes: [],
    evidenceIds: [],
    createdAt: hoursFrom(flag1Created, 6),
    updatedAt: hoursFrom(flag1Created, 6),
  };
  tasks.push(task1, task2, task3);

  const flag1: Complaint = {
    id: 'JS-1001',
    citizenId: 'cit-02',
    citizenName: 'Padmavathi Devi',
    citizenMobileMasked: '90******02',
    title: 'Stormwater drainage overflow near Kothapeta school',
    description: TELUGU_SAMPLES.drainage ?? '',
    originalLanguage: 'te',
    translatedText: 'Sewage water from the roadside drain is overflowing onto the road in our street with foul smell near the school. Please clean it immediately.',
    category: 'drainage',
    categoryConfirmedByUser: true,
    inputMethod: 'voice',
    priority: 'CRITICAL',
    status: 'IN_PROGRESS',
    departmentId: 'dept-drainage',
    assignedOfficerId: 'off-01',
    incidentId: 'INC-1001',
    isPrimaryForIncident: true,
    location: {
      lat: 16.3147,
      lng: 80.4475,
      state: 'Andhra Pradesh',
      district: 'Guntur',
      mandal: 'Guntur East',
      villageOrWard: 'Kothapeta',
      landmark: 'Near ZP High School Gate',
      source: 'gps',
    },
    attachments: flag1EvBefore.attachments,
    voiceTranscript: TELUGU_SAMPLES.drainage,
    aiAnalysis: {
      suggestedCategory: 'drainage',
      categoryConfidence: 0.93,
      matchedKeywords: ['కాలువ', 'మురుగునీరు', 'దుర్వాసన'],
      suggestedDepartmentId: 'dept-drainage',
      suggestedPriority: 'CRITICAL',
      priorityScore: 84,
      priorityExplanation: [
        'Base civic grievance score (+22).',
        'Essential civic service disruption category (drainage) (+20).',
        'Severity indicators detected: మురుగు, foul smell, overflow (+20).',
        'Reported near sensitive public facility (school) (+12).',
        'Recurring problem pattern at this location (3 prior reports) (+10).',
      ],
      summary: '[Demo AI Summary] Urgent drainage overflow causing foul smell and road waterlogging beside Kothapeta school gate.',
      translatedSummary: 'Drainage is blocked with plastic waste leading to stagnation on the main school lane.',
      detectedLanguage: 'te',
      isSimulated: true,
      duplicateCandidates: [],
      preventiveTip: 'Install mesh silt traps at the school culvert mouth and schedule bi-weekly desilting.',
      recommendedDepartments: ['dept-drainage', 'dept-sanitation', 'dept-roads'],
    },
    statusHistory: buildHistory('JS-1001', flag1Created, 'IN_PROGRESS', 'Ramesh Babu K.', 'off-01', 'Drainage'),
    evidenceIds: ['EV-1001-B'],
    taskIds: ['TSK-1001-A', 'TSK-1001-B', 'TSK-1001-C'],
    deadline: daysAgo(0, -10),
    createdAt: flag1Created,
    updatedAt: daysAgo(0, 2),
    reopenCount: 0,
    isOverdue: false,
  };
  complaints.push(flag1);

  incidents.push({
    id: 'INC-1001',
    title: 'Kothapeta ZP School Drain Overflow (Master Incident)',
    category: 'drainage',
    location: flag1.location,
    priority: 'CRITICAL',
    status: 'IN_PROGRESS',
    primaryComplaintId: 'JS-1001',
    linkedComplaintIds: ['JS-1001', 'JS-1005'],
    assignedDepartmentIds: ['dept-drainage', 'dept-sanitation', 'dept-roads'],
    isRecurringPattern: true,
    previousClosureCount: 2,
    createdAt: flag1Created,
    updatedAt: daysAgo(0, 2),
  });

  // JS-1002: Awaiting citizen verification with before/after road photos
  const flag2Created = daysAgo(4, 2);
  const flag2EvBefore: EvidenceRecord = {
    id: 'EV-1002-B',
    complaintId: 'JS-1002',
    type: 'citizen_before',
    attachments: [
      {
        id: 'MED-1002-B',
        name: 'pothole-before.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 88100,
        url: '/images/categories/roads.jpg',
        fingerprint: 'fp-demo-roads-1002-before',
        capturedAt: flag2Created,
        persisted: true,
        isDemoAsset: true,
        kind: 'photo',
      },
    ],
    notes: 'Large potholes near Ramakrishnapuram turn making two-wheeler travel dangerous.',
    submittedById: 'cit-02',
    submittedByName: 'Padmavathi Devi',
    submittedAt: flag2Created,
    verificationChecks: {
      hasDuplicateFingerprint: false,
      missingEvidence: false,
      simulatedVisualNote: 'Before-repair pothole photo.',
    },
  };
  const flag2EvAfter: EvidenceRecord = {
    id: 'EV-1002-A',
    complaintId: 'JS-1002',
    type: 'officer_after',
    attachments: [
      {
        id: 'MED-1002-A',
        name: 'road-resurfaced-after.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 91500,
        url: '/images/resolutions/roads-after.jpg',
        fingerprint: 'fp-demo-roads-1002-after',
        capturedAt: daysAgo(0, 6),
        persisted: true,
        isDemoAsset: true,
        kind: 'photo',
      },
    ],
    notes: 'Cold-mix patching and roller compaction completed across 25m damaged stretch.',
    checklist: {
      areaInspected: true,
      issueResolved: true,
      debrisCleared: true,
      afterPhotoCaptured: true,
    },
    submittedById: 'off-02',
    submittedByName: 'Suresh Verma P.',
    submittedAt: daysAgo(0, 6),
    verificationChecks: {
      hasDuplicateFingerprint: false,
      missingEvidence: false,
      simulatedVisualNote: 'Demo image check passed: unique file fingerprint. Awaiting citizen confirmation.',
    },
  };
  evidence.push(flag2EvBefore, flag2EvAfter);

  complaints.push({
    id: 'JS-1002',
    citizenId: 'cit-02',
    citizenName: 'Padmavathi Devi',
    citizenMobileMasked: '90******02',
    title: 'Deep potholes on Arundelpet connecting road',
    description: 'Several potholes near the bus turn are filled with rainwater and slowing traffic. Please repair urgently.',
    originalLanguage: 'en',
    category: 'roads',
    categoryConfirmedByUser: true,
    inputMethod: 'photo',
    priority: 'HIGH',
    status: 'AWAITING_VERIFICATION',
    departmentId: 'dept-roads',
    assignedOfficerId: 'off-02',
    location: {
      lat: 16.3095,
      lng: 80.4398,
      state: 'Andhra Pradesh',
      district: 'Guntur',
      mandal: 'Guntur East',
      villageOrWard: 'Arundelpet',
      landmark: 'Near Arundelpet 4th Line Turn',
      source: 'map',
    },
    attachments: flag2EvBefore.attachments,
    aiAnalysis: {
      suggestedCategory: 'roads',
      categoryConfidence: 0.91,
      matchedKeywords: ['potholes', 'road'],
      suggestedDepartmentId: 'dept-roads',
      suggestedPriority: 'HIGH',
      priorityScore: 60,
      priorityExplanation: ['Base score (+22).', 'Public safety category roads (+12).', 'High traffic hazard terms (+26).'],
      summary: '[Demo AI Summary] Deep rainwater potholes reported on Arundelpet connecting road.',
      detectedLanguage: 'en',
      isSimulated: true,
      duplicateCandidates: [],
      preventiveTip: 'Seal road edges to reduce monsoon water seepage under asphalt layer.',
      recommendedDepartments: ['dept-roads'],
    },
    statusHistory: buildHistory('JS-1002', flag2Created, 'AWAITING_VERIFICATION', 'Suresh Verma P.', 'off-02', 'Roads and Engineering'),
    evidenceIds: ['EV-1002-B', 'EV-1002-A'],
    taskIds: [],
    deadline: daysAgo(-1),
    createdAt: flag2Created,
    updatedAt: daysAgo(0, 6),
    reopenCount: 0,
    isOverdue: false,
  });

  // JS-1003: Reopened streetlight complaint for cit-01
  const flag3Created = daysAgo(8);
  const flag3Ev: EvidenceRecord = {
    id: 'EV-1003-B',
    complaintId: 'JS-1003',
    type: 'citizen_before',
    attachments: [
      {
        id: 'MED-1003-B',
        name: 'streetlight-dark.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 72000,
        url: '/images/categories/streetlights.jpg',
        fingerprint: 'fp-demo-light-1003',
        capturedAt: flag3Created,
        persisted: true,
        isDemoAsset: true,
        kind: 'photo',
      },
    ],
    notes: 'Streetlight pole #18 turns off around 7:30 PM every night.',
    submittedById: 'cit-02',
    submittedByName: 'Padmavathi Devi',
    submittedAt: flag3Created,
    verificationChecks: {
      hasDuplicateFingerprint: false,
      missingEvidence: false,
      simulatedVisualNote: 'Nighttime streetlight inspection photo.',
    },
  };
  evidence.push(flag3Ev);
  complaints.push({
    id: 'JS-1003',
    citizenId: 'cit-02',
    citizenName: 'Padmavathi Devi',
    citizenMobileMasked: '90******02',
    title: 'LED streetlight off on Kothapeta market lane',
    description: TELUGU_SAMPLES.streetlights ?? '',
    originalLanguage: 'te',
    translatedText: 'Streetlights have not been working in our lane for three days. It is dark at night.',
    category: 'streetlights',
    categoryConfirmedByUser: true,
    inputMethod: 'text',
    priority: 'HIGH',
    status: 'REOPENED',
    departmentId: 'dept-streetlights',
    assignedOfficerId: 'off-10',
    location: {
      lat: 16.3168,
      lng: 80.443,
      state: 'Andhra Pradesh',
      district: 'Guntur',
      mandal: 'Guntur East',
      villageOrWard: 'Kothapeta',
      landmark: 'Market Cross Pole #18',
      source: 'manual',
    },
    attachments: flag3Ev.attachments,
    aiAnalysis: {
      suggestedCategory: 'streetlights',
      categoryConfidence: 0.92,
      matchedKeywords: ['వీధి దీపాలు', 'చీకటి'],
      suggestedDepartmentId: 'dept-streetlights',
      suggestedPriority: 'HIGH',
      priorityScore: 54,
      priorityExplanation: ['Base score (+22).', 'Night safety lighting disruption (+12).', 'Reopened previously (+20).'],
      summary: '[Demo AI Summary] Reopened streetlight outage near Kothapeta Market Cross.',
      detectedLanguage: 'te',
      isSimulated: true,
      duplicateCandidates: [],
      preventiveTip: 'Inspect shared feeder timer box for intermittent loose contacts.',
      recommendedDepartments: ['dept-streetlights'],
    },
    statusHistory: buildHistory('JS-1003', flag3Created, 'REOPENED', 'Murali Krishna B.', 'off-10', 'Streetlights'),
    evidenceIds: ['EV-1003-B'],
    taskIds: [],
    deadline: daysAgo(1),
    createdAt: flag3Created,
    updatedAt: daysAgo(0, 12),
    reopenCount: 1,
    isOverdue: true,
  });
  feedback.push({
    id: 'FB-1003',
    complaintId: 'JS-1003',
    citizenId: 'cit-02',
    departmentId: 'dept-streetlights',
    solved: false,
    rating: 2,
    comment: 'Light worked one evening and stopped again the next night.',
    reopenReason: REOPEN_REASONS[3],
    createdAt: daysAgo(0, 12),
  });
  escalations.push({
    id: 'ESC-1003',
    complaintId: 'JS-1003',
    departmentId: 'dept-streetlights',
    officerId: 'off-10',
    reason: 'reopened',
    level: 'L2_DEPT_HEAD',
    status: 'open',
    message: 'Citizen reopened JS-1003 after intermittent streetlight failure returned.',
    createdAt: daysAgo(0, 12),
    updatedAt: daysAgo(0, 12),
  });

  // JS-1004: Resolved garbage complaint for cit-01 with rating
  const flag4Created = daysAgo(11);
  const flag4Resolved = daysAgo(8);
  complaints.push({
    id: 'JS-1004',
    citizenId: 'cit-02',
    citizenName: 'Padmavathi Devi',
    citizenMobileMasked: '90******02',
    title: 'Garbage pile cleared near community tank',
    description: TELUGU_SAMPLES.garbage ?? '',
    originalLanguage: 'te',
    translatedText: 'Garbage heaps accumulated in our colony; waste truck did not arrive for two days.',
    category: 'garbage',
    categoryConfirmedByUser: true,
    inputMethod: 'photo',
    priority: 'MEDIUM',
    status: 'RESOLVED',
    departmentId: 'dept-sanitation',
    assignedOfficerId: 'off-06',
    location: {
      lat: 16.3122,
      lng: 80.4401,
      state: 'Andhra Pradesh',
      district: 'Guntur',
      mandal: 'Guntur East',
      villageOrWard: 'Ward 12 - Pattabhipuram',
      landmark: 'Opposite Community Water Tank',
      source: 'gps',
    },
    attachments: [
      {
        id: 'MED-1004-B',
        name: 'garbage-before.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 85000,
        url: '/images/categories/garbage.jpg',
        fingerprint: 'fp-demo-garbage-1004',
        capturedAt: flag4Created,
        persisted: true,
        isDemoAsset: true,
        kind: 'photo',
      },
    ],
    aiAnalysis: {
      suggestedCategory: 'garbage',
      categoryConfidence: 0.89,
      matchedKeywords: ['చెత్త', 'కుప్పలు'],
      suggestedDepartmentId: 'dept-sanitation',
      suggestedPriority: 'MEDIUM',
      priorityScore: 44,
      priorityExplanation: ['Base score (+22).', 'Sanitation hygiene impact (+12).', 'Two-day pickup delay (+10).'],
      summary: '[Demo AI Summary] Uncollected colony garbage cleared and verified by citizen.',
      detectedLanguage: 'te',
      isSimulated: true,
      duplicateCandidates: [],
      preventiveTip: 'Add a covered secondary bin and verify morning pickup attendance.',
      recommendedDepartments: ['dept-sanitation'],
    },
    statusHistory: buildHistory('JS-1004', flag4Created, 'RESOLVED', 'Harsha Vardhan G.', 'off-06', 'Sanitation'),
    evidenceIds: [],
    taskIds: [],
    deadline: daysAgo(9),
    createdAt: flag4Created,
    updatedAt: flag4Resolved,
    resolvedAt: flag4Resolved,
    closedAt: flag4Resolved,
    reopenCount: 0,
    isOverdue: false,
  });
  feedback.push({
    id: 'FB-1004',
    complaintId: 'JS-1004',
    citizenId: 'cit-02',
    departmentId: 'dept-sanitation',
    solved: true,
    rating: 5,
    comment: 'Cleaned promptly by the sanitation team. Thank you!',
    createdAt: flag4Resolved,
  });

  // JS-1005: Linked duplicate report inside INC-1001
  const flag5Created = daysAgo(1, 14);
  complaints.push({
    id: 'JS-1005',
    citizenId: 'cit-02',
    citizenName: 'Padmavathi Devi',
    citizenMobileMasked: '90******02',
    title: 'Stagnant sewage smell outside ZP High School',
    description: 'Drain water overflowing across the school footpath every morning, hard for students to cross.',
    originalLanguage: 'en',
    category: 'drainage',
    categoryConfirmedByUser: true,
    inputMethod: 'text',
    priority: 'HIGH',
    status: 'IN_PROGRESS',
    departmentId: 'dept-drainage',
    assignedOfficerId: 'off-01',
    incidentId: 'INC-1001',
    isPrimaryForIncident: false,
    location: {
      lat: 16.3149,
      lng: 80.4472,
      state: 'Andhra Pradesh',
      district: 'Guntur',
      mandal: 'Guntur East',
      villageOrWard: 'Kothapeta',
      landmark: 'ZP High School Bus Stop Side',
      source: 'gps',
    },
    attachments: [],
    aiAnalysis: {
      suggestedCategory: 'drainage',
      categoryConfidence: 0.9,
      matchedKeywords: ['drain', 'sewage', 'overflowing'],
      suggestedDepartmentId: 'dept-drainage',
      suggestedPriority: 'HIGH',
      priorityScore: 68,
      priorityExplanation: ['Essential service drainage (+20).', 'Near school (+12).', 'Linked to INC-1001 (+14).'],
      summary: '[Demo AI Summary] Second citizen report linked to active master incident INC-1001.',
      detectedLanguage: 'en',
      isSimulated: true,
      duplicateCandidates: [
        {
          incidentId: 'INC-1001',
          complaintId: 'JS-1001',
          score: 0.89,
          distanceMeters: 42,
          reasons: ['Same category', 'Within 42 m of active incident'],
        },
      ],
      recommendedDepartments: ['dept-drainage', 'dept-sanitation'],
    },
    statusHistory: buildHistory('JS-1005', flag5Created, 'IN_PROGRESS', 'Ramesh Babu K.', 'off-01', 'Drainage'),
    evidenceIds: [],
    taskIds: [],
    deadline: daysAgo(0, -12),
    createdAt: flag5Created,
    updatedAt: daysAgo(0, 4),
    reopenCount: 0,
    isOverdue: false,
  });

  // JS-1006: Disputed / reused-evidence example for Admin Resolution Verification
  const flag6Created = daysAgo(5);
  const flag6EvAfter: EvidenceRecord = {
    id: 'EV-1006-A',
    complaintId: 'JS-1006',
    type: 'officer_after',
    attachments: [
      {
        id: 'MED-1006-A',
        name: 'drain-after-reused.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 91500,
        url: '/images/resolutions/drainage-after.jpg',
        fingerprint: 'fp-demo-drain-reuse-check',
        capturedAt: daysAgo(2),
        persisted: true,
        isDemoAsset: true,
        kind: 'photo',
      },
    ],
    notes: 'Submitted drain clearance photo from ward register.',
    checklist: {
      areaInspected: true,
      issueResolved: true,
      debrisCleared: true,
      afterPhotoCaptured: true,
    },
    submittedById: 'off-16',
    submittedByName: 'Kiranmai S.',
    submittedAt: daysAgo(1),
    verificationChecks: {
      hasDuplicateFingerprint: true,
      duplicateOfId: 'EV-1020-A',
      missingEvidence: false,
      timestampWarning: 'Photo timestamp is 24 hours earlier than work completion log.',
      locationMismatch: true,
      simulatedVisualNote: 'Flagged by browser-side hash/metadata check for manual supervisor review.',
    },
  };
  evidence.push(flag6EvAfter);
  complaints.push({
    id: 'JS-1006',
    citizenId: 'cit-03',
    citizenName: 'Srinivasulu Reddy',
    citizenMobileMasked: '90******03',
    title: 'Blocked roadside drainage near Benz Circle',
    description: 'Main stormwater channel blocked with debris causing water backup after evening rain.',
    originalLanguage: 'en',
    category: 'drainage',
    categoryConfirmedByUser: true,
    inputMethod: 'photo',
    priority: 'CRITICAL',
    status: 'ESCALATED',
    departmentId: 'dept-drainage',
    assignedOfficerId: 'off-01',
    location: {
      lat: 16.5112,
      lng: 80.644,
      state: 'Andhra Pradesh',
      district: 'Vijayawada',
      mandal: 'Vijayawada Central',
      villageOrWard: 'Ward 28 - Benz Circle',
      landmark: 'Behind Flyover Service Road',
      source: 'gps',
    },
    attachments: [
      {
        id: 'MED-1006-B',
        name: 'benz-circle-drain.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 93000,
        url: '/images/categories/drainage.jpg',
        fingerprint: 'fp-demo-benz-before',
        capturedAt: flag6Created,
        persisted: true,
        isDemoAsset: true,
        kind: 'photo',
      },
    ],
    aiAnalysis: {
      suggestedCategory: 'drainage',
      categoryConfidence: 0.91,
      matchedKeywords: ['drainage', 'blocked', 'water'],
      suggestedDepartmentId: 'dept-drainage',
      suggestedPriority: 'CRITICAL',
      priorityScore: 78,
      priorityExplanation: ['Essential service drainage (+20).', 'Major traffic corridor impact (+26).', 'Evidence flagged (+10).'],
      summary: '[Demo AI Summary] Critical drainage blockage with flagged evidence requiring admin verification.',
      detectedLanguage: 'en',
      isSimulated: true,
      duplicateCandidates: [],
      preventiveTip: 'Install heavy-duty grated inlet chambers at Benz Circle service road.',
      recommendedDepartments: ['dept-drainage', 'dept-roads'],
    },
    statusHistory: buildHistory('JS-1006', flag6Created, 'ESCALATED', 'Ramesh Babu K.', 'off-01', 'Drainage'),
    evidenceIds: ['EV-1006-A'],
    taskIds: [],
    deadline: daysAgo(2),
    createdAt: flag6Created,
    updatedAt: daysAgo(0, 8),
    reopenCount: 1,
    isOverdue: true,
  });
  escalations.push({
    id: 'ESC-1006',
    complaintId: 'JS-1006',
    departmentId: 'dept-drainage',
    officerId: 'off-01',
    reason: 'disputed_evidence',
    level: 'L3_SUPER_ADMIN',
    status: 'open',
    message: 'Resolution evidence flagged for duplicate file hash and timestamp mismatch.',
    createdAt: daysAgo(0, 8),
    updatedAt: daysAgo(0, 8),
  });

  // --- GENERATE 102 MORE CONSISTENT SYNTHETIC COMPLAINTS (Total 108) ---
  const statusWeights: ComplaintStatus[] = [
    'RESOLVED',
    'RESOLVED',
    'RESOLVED',
    'RESOLVED',
    'IN_PROGRESS',
    'IN_PROGRESS',
    'ASSIGNED',
    'ASSIGNED',
    'SUBMITTED',
    'AWAITING_VERIFICATION',
    'REOPENED',
    'ESCALATED',
  ];

  // Create intentional recurring clusters for preventive intelligence!
  const recurringSeeds: Array<{ dIdx: number; mIdx: number; cat: ComplaintCategoryId; count: number }> = [
    { dIdx: 0, mIdx: 0, cat: 'drainage', count: 5 }, // Guntur East drainage
    { dIdx: 1, mIdx: 0, cat: 'roads', count: 5 }, // Vijayawada Central roads
    { dIdx: 2, mIdx: 0, cat: 'water', count: 4 }, // Kakinada Urban water
    { dIdx: 4, mIdx: 1, cat: 'garbage', count: 4 }, // Gajuwaka garbage
    { dIdx: 6, mIdx: 0, cat: 'streetlights', count: 4 }, // Nellore Urban streetlights
    { dIdx: 0, mIdx: 1, cat: 'roads', count: 4 }, // Tenali roads
  ];

  let nextNum = 1007;
  const pushSynthetic = (dIdx: number, mIdx: number, cat: ComplaintCategoryId, ageDays: number, forcedStatus?: ComplaintStatus) => {
    const dist = AP_LOCATIONS[dIdx];
    const mandal = dist.mandals[mIdx % dist.mandals.length];
    const village = mandal.villages[Math.floor(rng() * mandal.villages.length)];
    const titles = SAMPLE_TITLES[cat];
    const title = titles[Math.floor(rng() * titles.length)];
    const status = forcedStatus ?? statusWeights[Math.floor(rng() * statusWeights.length)];
    const citizenPool = INITIAL_CITIZENS.slice(1);
    const citizen = citizenPool[Math.floor(rng() * citizenPool.length)];
    const deptId = CATEGORY_MAP[cat].departmentId;
    const deptOfficers = INITIAL_OFFICERS.filter((o) => o.departmentId === deptId);
    const officer = deptOfficers[Math.floor(rng() * deptOfficers.length)] ?? INITIAL_OFFICERS[0];

    const pRoll = rng();
    const priority: PriorityLevel =
      pRoll > 0.85 ? 'CRITICAL' : pRoll > 0.58 ? 'HIGH' : pRoll > 0.25 ? 'MEDIUM' : 'LOW';

    const createdAt = daysAgo(ageDays, Math.floor(rng() * 18));
    const slaH = priority === 'CRITICAL' ? 12 : priority === 'HIGH' ? 24 : priority === 'MEDIUM' ? 48 : 96;
    const deadline = hoursFrom(createdAt, slaH);
    const isResolved = status === 'RESOLVED';
    const resolvedAt = isResolved ? hoursFrom(createdAt, Math.max(4, Math.floor(rng() * (slaH + 14)))) : undefined;
    const isOverdue = !isResolved && new Date(deadline).getTime() < Date.now();
    const id = `JS-${nextNum++}`;
    const lat = dist.lat + mandal.latOffset + (rng() - 0.5) * 0.018;
    const lng = dist.lng + mandal.lngOffset + (rng() - 0.5) * 0.018;

    const comp: Complaint = {
      id,
      citizenId: citizen.id,
      citizenName: citizen.fullName,
      citizenMobileMasked: `${citizen.mobile.slice(0, 2)}******${citizen.mobile.slice(-2)}`,
      title,
      description:
        citizen.language === 'te' && TELUGU_SAMPLES[cat] && rng() > 0.55
          ? TELUGU_SAMPLES[cat]!
          : `${title} reported in ${village}, ${mandal.name}, ${dist.district}. Residents request timely inspection and repair.`,
      originalLanguage: citizen.language === 'te' && TELUGU_SAMPLES[cat] ? 'te' : 'en',
      translatedText: citizen.language === 'te' ? `${title} reported in ${village}, ${dist.district}.` : undefined,
      category: cat,
      categoryConfirmedByUser: true,
      inputMethod: rng() > 0.65 ? 'voice' : rng() > 0.35 ? 'photo' : 'text',
      priority,
      status,
      departmentId: deptId,
      assignedOfficerId: status === 'SUBMITTED' ? undefined : officer.id,
      location: {
        lat: Math.round(lat * 10000) / 10000,
        lng: Math.round(lng * 10000) / 10000,
        state: 'Andhra Pradesh',
        district: dist.district,
        mandal: mandal.name,
        villageOrWard: village,
        landmark: `Near ${village} Main Junction`,
        source: 'demo',
      },
      attachments:
        rng() > 0.28
          ? [
              {
                id: `MED-${id}`,
                name: `${cat}-report.jpg`,
                mimeType: 'image/jpeg',
                sizeBytes: 76000 + Math.floor(rng() * 35000),
                url: CATEGORY_MAP[cat].image,
                fingerprint: `fp-seed-${id}`,
                capturedAt: createdAt,
                persisted: true,
                isDemoAsset: true,
                kind: 'photo',
              },
            ]
          : [],
      aiAnalysis: {
        suggestedCategory: cat,
        categoryConfidence: Math.round((0.72 + rng() * 0.22) * 100) / 100,
        matchedKeywords: [cat, CATEGORY_MAP[cat].shortLabel.toLowerCase()],
        suggestedDepartmentId: deptId,
        suggestedPriority: priority,
        priorityScore: priority === 'CRITICAL' ? 78 : priority === 'HIGH' ? 58 : priority === 'MEDIUM' ? 42 : 24,
        priorityExplanation: [
          `Category ${CATEGORY_MAP[cat].shortLabel} baseline.`,
          `Priority derived from service impact and location recurrence (demo rule).`,
        ],
        summary: `[Demo AI Summary] ${title} in ${village}, ${dist.district}.`,
        detectedLanguage: 'en',
        isSimulated: true,
        duplicateCandidates: [],
        preventiveTip: `Inspect ${CATEGORY_MAP[cat].shortLabel.toLowerCase()} assets in ${mandal.name} proactively.`,
        recommendedDepartments: [deptId],
      },
      statusHistory: buildHistory(id, createdAt, status, officer.fullName, officer.id, CATEGORY_MAP[cat].shortLabel),
      evidenceIds: [],
      taskIds: [],
      deadline,
      createdAt,
      updatedAt: resolvedAt ?? hoursFrom(createdAt, 6),
      resolvedAt,
      closedAt: resolvedAt,
      reopenCount: status === 'REOPENED' ? 1 : rng() > 0.92 ? 1 : 0,
      isOverdue,
    };

    complaints.push(comp);

    if (status === 'AWAITING_VERIFICATION' && CATEGORY_MAP[cat].afterImage) {
      const evId = `EV-${id}-A`;
      evidence.push({
        id: evId,
        complaintId: id,
        type: 'officer_after',
        attachments: [
          {
            id: `MED-${id}-A`,
            name: `${cat}-after.jpg`,
            mimeType: 'image/jpeg',
            sizeBytes: 84000,
            url: CATEGORY_MAP[cat].afterImage!,
            fingerprint: `fp-seed-after-${id}`,
            capturedAt: daysAgo(Math.max(0, ageDays - 1)),
            persisted: true,
            isDemoAsset: true,
            kind: 'photo',
          },
        ],
        notes: `Field repair completed by ${officer.fullName} and submitted for citizen confirmation.`,
        checklist: { areaInspected: true, issueResolved: true, debrisCleared: true, afterPhotoCaptured: true },
        submittedById: officer.id,
        submittedByName: officer.fullName,
        submittedAt: daysAgo(Math.max(0, ageDays - 1)),
        verificationChecks: {
          hasDuplicateFingerprint: false,
          missingEvidence: false,
          simulatedVisualNote: 'Unique file fingerprint check passed (simulated prototype).',
        },
      });
      comp.evidenceIds.push(evId);
    }

    if (isResolved) {
      feedback.push({
        id: `FB-${id}`,
        complaintId: id,
        citizenId: citizen.id,
        departmentId: deptId,
        solved: true,
        rating: rng() > 0.25 ? (rng() > 0.4 ? 5 : 4) : 3,
        comment: FEEDBACK_COMMENTS_POSITIVE[Math.floor(rng() * FEEDBACK_COMMENTS_POSITIVE.length)],
        createdAt: resolvedAt ?? createdAt,
      });
    } else if (status === 'REOPENED') {
      feedback.push({
        id: `FB-${id}`,
        complaintId: id,
        citizenId: citizen.id,
        departmentId: deptId,
        solved: false,
        rating: 2,
        comment: REOPEN_REASONS[Math.floor(rng() * REOPEN_REASONS.length)],
        reopenReason: REOPEN_REASONS[Math.floor(rng() * REOPEN_REASONS.length)],
        createdAt: hoursFrom(createdAt, 36),
      });
      escalations.push({
        id: `ESC-${id}`,
        complaintId: id,
        departmentId: deptId,
        officerId: officer.id,
        reason: 'reopened',
        level: 'L2_DEPT_HEAD',
        status: 'open',
        message: `${id} reopened by citizen requesting thorough rework.`,
        createdAt: hoursFrom(createdAt, 36),
        updatedAt: hoursFrom(createdAt, 36),
      });
    } else if (status === 'ESCALATED' || (isOverdue && priority === 'CRITICAL')) {
      escalations.push({
        id: `ESC-${id}`,
        complaintId: id,
        departmentId: deptId,
        officerId: officer.id,
        reason: isOverdue ? 'overdue' : 'critical_sla',
        level: priority === 'CRITICAL' ? 'L3_SUPER_ADMIN' : 'L2_DEPT_HEAD',
        status: rng() > 0.4 ? 'open' : 'acknowledged',
        message: `${id} exceeded SLA deadline in ${dist.district} (${CATEGORY_MAP[cat].shortLabel}).`,
        createdAt: hoursFrom(deadline, 2),
        updatedAt: hoursFrom(deadline, 2),
      });
    }
  };

  for (const seed of recurringSeeds) {
    for (let i = 0; i < seed.count; i++) {
      pushSynthetic(seed.dIdx, seed.mIdx, seed.cat, 3 + i * 5, i === 0 ? 'IN_PROGRESS' : 'RESOLVED');
    }
  }

  // Remaining complaints to reach 108 total
  let guard = 0;
  while (complaints.length < 108 && guard < 200) {
    guard += 1;
    const dIdx = Math.floor(rng() * AP_LOCATIONS.length);
    const mIdx = Math.floor(rng() * AP_LOCATIONS[dIdx].mandals.length);
    const cat = categories[Math.floor(rng() * categories.length)];
    const age = Math.floor(rng() * 28);
    pushSynthetic(dIdx, mIdx, cat, age);
  }

  // Group a couple more community master incidents
  const vjaRoads = complaints.filter((c) => c.location.district === 'Vijayawada' && c.category === 'roads');
  if (vjaRoads.length >= 2) {
    incidents.push({
      id: 'INC-1002',
      title: 'Vijayawada Central Pothole Cluster',
      category: 'roads',
      location: vjaRoads[0].location,
      priority: 'HIGH',
      status: vjaRoads[0].status,
      primaryComplaintId: vjaRoads[0].id,
      linkedComplaintIds: vjaRoads.slice(0, 3).map((c) => c.id),
      assignedDepartmentIds: ['dept-roads'],
      isRecurringPattern: true,
      previousClosureCount: 3,
      createdAt: vjaRoads[0].createdAt,
      updatedAt: vjaRoads[0].updatedAt,
    });
    vjaRoads.slice(0, 3).forEach((c, idx) => {
      c.incidentId = 'INC-1002';
      c.isPrimaryForIncident = idx === 0;
    });
  }

  const kakWater = complaints.filter((c) => c.location.district === 'Kakinada' && c.category === 'water');
  if (kakWater.length >= 2) {
    incidents.push({
      id: 'INC-1003',
      title: 'Kakinada Urban Water Pressure & Leakage Incident',
      category: 'water',
      location: kakWater[0].location,
      priority: 'HIGH',
      status: kakWater[0].status,
      primaryComplaintId: kakWater[0].id,
      linkedComplaintIds: kakWater.slice(0, 2).map((c) => c.id),
      assignedDepartmentIds: ['dept-water', 'dept-roads'],
      isRecurringPattern: true,
      previousClosureCount: 2,
      createdAt: kakWater[0].createdAt,
      updatedAt: kakWater[0].updatedAt,
    });
    kakWater.slice(0, 2).forEach((c, idx) => {
      c.incidentId = 'INC-1003';
      c.isPrimaryForIncident = idx === 0;
    });
  }

  // Initial operational notifications for Officer and Admin portals only
  // (Citizens start cleanly with zero fake notifications.)
  notifications.push(
    {
      id: 'NOT-3',
      recipientRole: 'officer',
      recipientId: 'off-01',
      title: 'Critical multi-department incident',
      message: 'JS-1001 (Kothapeta Drain Overflow) has 3 active tasks and 2 linked citizen reports.',
      category: 'assignment',
      read: false,
      linkTo: '/officer/complaints/JS-1001',
      relatedId: 'JS-1001',
      createdAt: daysAgo(0, 2),
    },
    {
      id: 'NOT-4',
      recipientRole: 'officer',
      recipientId: 'off-01',
      title: 'Disputed evidence alert',
      message: 'JS-1006 resolution photo was flagged for reused file hash. Please upload a fresh site photo.',
      category: 'escalation',
      read: false,
      linkTo: '/officer/complaints/JS-1006',
      relatedId: 'JS-1006',
      createdAt: daysAgo(0, 8),
    },
    {
      id: 'NOT-5',
      recipientRole: 'admin',
      recipientId: 'all_admins',
      title: 'Recurring drainage hotspot detected',
      message: 'Guntur East has 5+ drainage reports in the past 30 days. Preventive inspection recommended.',
      category: 'recurring',
      read: false,
      linkTo: '/admin/preventive',
      relatedId: 'INC-1001',
      createdAt: daysAgo(0, 4),
    },
    {
      id: 'NOT-6',
      recipientRole: 'admin',
      recipientId: 'all_admins',
      title: 'Evidence verification needed',
      message: 'JS-1006 was flagged with a duplicate file fingerprint and timestamp mismatch.',
      category: 'escalation',
      read: false,
      linkTo: '/admin/verification',
      relatedId: 'JS-1006',
      createdAt: daysAgo(0, 8),
    },
  );

  // Initial audit trail
  auditLogs.push(
    {
      id: 'AUD-1',
      actorId: 'system',
      actorName: 'JANASEVA AI Seed Engine',
      actorRole: 'system',
      action: 'DEMO_DATA_INITIALIZED',
      entityType: 'settings',
      entityId: 'SYSTEM',
      details: `Seeded ${complaints.length} synthetic AP civic complaints across 9 departments and 16 fictional officers.`,
      createdAt: daysAgo(1),
    },
    {
      id: 'AUD-2',
      actorId: 'off-01',
      actorName: 'Ramesh Babu K.',
      actorRole: 'officer',
      action: 'TASKS_CREATED',
      entityType: 'complaint',
      entityId: 'JS-1001',
      details: 'Created multi-department tasks for Drainage, Sanitation, and Roads.',
      createdAt: daysAgo(1, 2),
    },
    {
      id: 'AUD-3',
      actorId: 'off-02',
      actorName: 'Suresh Verma P.',
      actorRole: 'officer',
      action: 'EVIDENCE_SUBMITTED',
      entityType: 'evidence',
      entityId: 'EV-1002-A',
      details: 'Submitted road resurfacing photo for JS-1002; moved to AWAITING_VERIFICATION.',
      createdAt: daysAgo(0, 6),
    },
    {
      id: 'AUD-4',
      actorId: 'adm-01',
      actorName: 'Dr. Kavitha Deshmukh',
      actorRole: 'admin',
      action: 'EVIDENCE_FLAGGED',
      entityType: 'evidence',
      entityId: 'EV-1006-A',
      details: 'Flagged reused file fingerprint on JS-1006 for supervisor review.',
      createdAt: daysAgo(0, 8),
    },
  );

  // Sort complaints newest first
  complaints.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return {
    complaints,
    incidents,
    tasks,
    evidence,
    feedback,
    escalations,
    notifications,
    auditLogs,
  };
}
