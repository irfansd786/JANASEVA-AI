export type UserRole = 'citizen' | 'officer' | 'admin';

export type SupportedLanguageCode = 'te' | 'hi' | 'en';

export interface LanguageMeta {
  code: SupportedLanguageCode;
  name: string;
  nativeName: string;
  speechLang: string;
  dir: 'ltr' | 'rtl';
  priority: boolean;
  verifiedLevel: 'complete' | 'core' | 'partial';
}

export type ComplaintCategoryId =
  | 'roads'
  | 'drainage'
  | 'garbage'
  | 'water'
  | 'electricity'
  | 'streetlights'
  | 'public_health'
  | 'administration'
  | 'town_planning'
  | 'transportation'
  | 'buildings'
  | 'parks'
  | 'public_service_accountability'
  | 'education_welfare'
  | 'other';

export type PriorityLevel = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export type ComplaintStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'AWAITING_VERIFICATION'
  | 'RESOLVED'
  | 'REOPENED'
  | 'ESCALATED';

export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'BLOCKED';

export interface GeoLocation {
  lat: number;
  lng: number;
  houseNumber?: string;
  street?: string;
  locality?: string;
  state: string;
  district: string;
  mandal: string;
  villageOrWard: string;
  landmark: string;
  pinCode?: string;
  country?: string;
  formattedAddress?: string;
  accuracyMeters?: number;
  source: 'gps' | 'map' | 'manual' | 'demo';
}

export interface MediaAttachment {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  /** Data URL for small compressed demo assets or Object URL for session preview */
  url: string;
  /** IndexedDB key when stored persistently outside LocalStorage */
  storageKey?: string;
  /** Deterministic lightweight fingerprint for genuine duplicate image detection */
  fingerprint: string;
  capturedAt: string;
  /** Distinguishes live camera capture vs uploaded file timestamp vs EXIF/file metadata */
  timestampSource?: 'captured' | 'uploaded' | 'metadata';
  /** Original upload timestamp if different from capture timestamp */
  uploadedAt?: string;
  /** Whether the media is persisted (IndexedDB or small demo asset) */
  persisted: boolean;
  isDemoAsset?: boolean;
  kind: 'photo' | 'video' | 'audio' | 'document';
  durationSec?: number;
  locationHint?: { lat: number; lng: number } | null;
}

export interface UserBase {
  id: string;
  role: UserRole;
  fullName: string;
  language: SupportedLanguageCode;
  avatarUrl?: string;
  active: boolean;
  createdAt: string;
}

export interface CitizenUser extends UserBase {
  role: 'citizen';
  mobile: string;
  state: string;
  district: string;
  mandal: string;
  villageOrCity: string;
}

export interface OfficerUser extends UserBase {
  role: 'officer';
  email: string;
  mobile?: string;
  passwordDemo: string;
  departmentId: string;
  designation: string;
  jurisdictionDistricts: string[];
  employeeCode: string;
}

export interface AdminUser extends UserBase {
  role: 'admin';
  email: string;
  passwordDemo: string;
  designation: string;
}

export type AppUser = CitizenUser | OfficerUser | AdminUser;

export interface Department {
  id: string;
  code: string;
  name: string;
  shortName: string;
  description: string;
  categories: ComplaintCategoryId[];
  primaryCategory?: ComplaintCategoryId;
  jurisdictions: string[];
  slaHours: Record<PriorityLevel, number>;
  active: boolean;
  leadOfficerId?: string;
  contactEmailDemo: string;
}

export interface StatusUpdate {
  id: string;
  complaintId: string;
  fromStatus: ComplaintStatus | null;
  toStatus: ComplaintStatus;
  actorId: string;
  actorName: string;
  actorRole: UserRole | 'system';
  message: string;
  internalOnly?: boolean;
  createdAt: string;
}

export interface AIAnalysis {
  suggestedCategory: ComplaintCategoryId;
  categoryConfidence: number;
  matchedKeywords: string[];
  suggestedDepartmentId: string;
  suggestedPriority: PriorityLevel;
  priorityScore: number;
  priorityExplanation: string[];
  summary: string;
  translatedSummary?: string;
  detectedLanguage: SupportedLanguageCode;
  isSimulated: true;
  reviewedByOfficer?: {
    officerId: string;
    accepted: boolean;
    overrideReason?: string;
    reviewedAt: string;
  };
  duplicateCandidates: Array<{
    incidentId: string;
    complaintId: string;
    score: number;
    distanceMeters: number;
    reasons: string[];
  }>;
  preventiveTip?: string;
  recommendedDepartments: string[];
}

export interface EvidenceRecord {
  id: string;
  complaintId: string;
  taskId?: string;
  type: 'citizen_before' | 'officer_after' | 'citizen_reopen' | 'clarification';
  attachments: MediaAttachment[];
  notes: string;
  checklist?: {
    areaInspected: boolean;
    issueResolved: boolean;
    debrisCleared: boolean;
    afterPhotoCaptured: boolean;
  };
  submittedById: string;
  submittedByName: string;
  submittedAt: string;
  verificationChecks: {
    hasDuplicateFingerprint: boolean;
    duplicateOfId?: string;
    missingEvidence: boolean;
    timestampWarning?: string;
    locationMismatch?: boolean;
    flaggedByAdmin?: boolean;
    adminReviewNote?: string;
    simulatedVisualNote: string;
  };
}

export interface CitizenFeedback {
  id: string;
  complaintId: string;
  citizenId: string;
  departmentId: string;
  solved: boolean;
  rating?: number; // 1-5
  comment: string;
  reopenReason?: string;
  createdAt: string;
}

export interface DepartmentTask {
  id: string;
  complaintId: string;
  incidentId?: string;
  departmentId: string;
  assignedOfficerId?: string;
  title: string;
  description: string;
  mandatory: boolean;
  status: TaskStatus;
  deadline: string;
  progressNotes: string[];
  evidenceIds: string[];
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface PublicServiceDetails {
  governmentDepartment: string;
  officeName: string;
  officeId: string;
  officeLocationText: string;
  subcategory: string;
  confidentialIdentity: boolean;
  reportedOfficeBlockedFromSelfClose: boolean;
}

export interface EducationWelfareDetails {
  institutionType: string;
  institutionName: string;
  institutionId: string;
  institutionAddress: string;
  subcategoryGroup: 'infrastructure' | 'food_nutrition' | 'educational_service';
  subcategory: string;
  dateOfObservation: string;
  confidentialIdentity: boolean;
  urgentSafetyException: boolean;
  urgentReason?: string;
  smallInstitutionManualEscalation?: boolean;
}

export interface CollectiveEscalationRules {
  publicServiceThreshold: number;
  educationThreshold: number;
  matchingPeriodDays: number;
  requireUniqueContributors: boolean;
  urgentIssueEscalationEnabled: boolean;
  manualEscalationReviewEnabled: boolean;
}

export interface InvestigationRecord {
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  startedAt?: string;
  startedBy?: string;
  additionalInfoRequest?: string;
  inspectionFindings?: string;
  correctiveAction?: string;
  progressNotes: Array<{ text: string; actorName: string; createdAt: string }>;
}

export interface Complaint {
  id: string;
  citizenId: string;
  citizenName: string;
  citizenMobileMasked: string;
  title: string;
  description: string;
  originalLanguage: SupportedLanguageCode;
  translatedText?: string;
  category: ComplaintCategoryId;
  categoryConfirmedByUser: boolean;
  inputMethod: 'voice' | 'photo' | 'text' | 'assistant';
  priority: PriorityLevel;
  status: ComplaintStatus;
  departmentId: string;
  assignedOfficerId?: string;
  incidentId?: string;
  isPrimaryForIncident?: boolean;
  location: GeoLocation;
  attachments: MediaAttachment[];
  voiceTranscript?: string;
  aiAnalysis: AIAnalysis;
  statusHistory: StatusUpdate[];
  evidenceIds: string[];
  taskIds: string[];
  deadline: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  closedAt?: string;
  reopenCount: number;
  isOverdue: boolean;
  transferRequest?: {
    fromDepartmentId: string;
    toDepartmentId: string;
    reason: string;
    requestedByOfficerId: string;
    requestedAt: string;
    status: 'pending' | 'approved' | 'rejected';
  };
  clarificationRequest?: {
    message: string;
    requestedAt: string;
    resolved?: boolean;
  };
  publicServiceDetails?: PublicServiceDetails;
  educationDetails?: EducationWelfareDetails;
  confidentialIdentity?: boolean;
  isUrgentSafetyCase?: boolean;
  manualEscalationRequested?: boolean;
  suspiciousPatternFlag?: {
    flagged: boolean;
    reason: string;
    flaggedAt: string;
  };
  investigation?: InvestigationRecord;
  withdrawnAt?: string;
  withdrawalReason?: string;
}

export interface MasterIncident {
  id: string;
  title: string;
  category: ComplaintCategoryId;
  location: GeoLocation;
  priority: PriorityLevel;
  status: ComplaintStatus;
  primaryComplaintId: string;
  linkedComplaintIds: string[];
  assignedDepartmentIds: string[];
  isRecurringPattern: boolean;
  previousClosureCount: number;
  createdAt: string;
  updatedAt: string;
  /** Collective escalation metadata for Public Service Accountability & Education & Student Welfare */
  collective?: {
    entityType: 'government_office' | 'educational_institution';
    entityId: string;
    entityName: string;
    subcategory: string;
    uniqueContributorIds: string[];
    threshold: number;
    thresholdReached: boolean;
    escalatedToHigherAuthority: boolean;
    assignedHigherAuthority?: string;
    urgentSafetyException?: boolean;
    manualEscalationReview?: boolean;
    matchingMechanism: 'rule_based_entity_location_keyword';
    firstReportedAt: string;
    latestReportedAt: string;
    investigationStatus: 'pending_review' | 'acknowledged' | 'investigating' | 'corrective_action' | 'verified_closed';
    recurringSummary: string;
  };
}

export interface EscalationRecord {
  id: string;
  complaintId: string;
  departmentId: string;
  officerId?: string;
  reason: 'overdue' | 'reopened' | 'critical_sla' | 'disputed_evidence' | 'supervisor_flag' | 'transfer_request' | 'collective_threshold' | 'urgent_safety' | 'manual_small_institution';
  level: 'L1_OFFICER' | 'L2_DEPT_HEAD' | 'L3_SUPER_ADMIN';
  status: 'open' | 'acknowledged' | 'resolved';
  message: string;
  supervisorNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  recipientRole: UserRole;
  recipientId: string; // specific user id or 'all_admins' / department id
  title: string;
  message: string;
  category: 'status' | 'assignment' | 'escalation' | 'verification' | 'collaboration' | 'system' | 'recurring';
  read: boolean;
  linkTo: string;
  relatedId?: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole | 'system';
  action: string;
  entityType: 'complaint' | 'incident' | 'task' | 'evidence' | 'department' | 'officer' | 'escalation' | 'settings' | 'auth';
  entityId: string;
  details: string;
  createdAt: string;
}

export interface ComplaintDraft {
  id: string;
  citizenId: string;
  inputMethod: 'voice' | 'photo' | 'text' | 'assistant';
  description: string;
  voiceTranscript?: string;
  category?: ComplaintCategoryId;
  attachments: MediaAttachment[];
  location?: Partial<GeoLocation>;
  updatedAt: string;
  queuedOffline?: boolean;
  syncError?: string;
}

export interface OfflineQueueItem {
  id: string;
  draftId: string;
  idempotencyKey: string;
  payload: Omit<ComplaintDraft, 'id' | 'updatedAt'>;
  status: 'queued' | 'retrying' | 'failed' | 'synced';
  attempts: number;
  lastError?: string;
  createdAt: string;
}

export interface PreventiveRecommendation {
  id: string;
  locationKey: string;
  district: string;
  mandal: string;
  category: ComplaintCategoryId;
  recurrenceCount: number;
  avgDaysBetween: number;
  lastIncidentDate: string;
  evidenceComplaintIds: string[];
  suggestedInspection: string;
  recommendedDepartmentId: string;
  riskScore: number;
  status: 'proposed' | 'approved' | 'scheduled' | 'dismissed';
  updatedAt: string;
}

export interface AccessibilitySettings {
  textSize: 'normal' | 'large' | 'xlarge';
  highContrast: boolean;
  voiceGuidance: boolean;
  reducedMotion: boolean;
  speechRate: number;
}

export interface SystemSettings {
  duplicateDistanceMeters: number;
  duplicateSimilarityThreshold: number;
  criticalAutoEscalateHours: number;
  allowCitizenVoiceAutoStart: boolean;
  offlineBannerEnabled: boolean;
  categoryRoutingRules: Record<ComplaintCategoryId, string>;
  priorityThresholds: {
    critical: number;
    high: number;
    medium: number;
  };
  defaultSlaHours: Record<PriorityLevel, number>;
  collectiveEscalationRules: CollectiveEscalationRules;
}

export interface DemoSession {
  userId: string;
  role: UserRole;
  loggedInAt: string;
  tabId: string;
}

export interface PortalStatsSummary {
  total: number;
  pending: number;
  inProgress: number;
  awaitingVerification: number;
  resolved: number;
  reopened: number;
  critical: number;
  overdue: number;
  escalated: number;
  avgResolutionHours: number;
  citizenVerificationRate: number;
  avgRating: number;
}
