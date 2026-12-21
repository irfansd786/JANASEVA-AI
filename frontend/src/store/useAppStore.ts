import { create } from 'zustand';
import type {
  AccessibilitySettings,
  AdminUser,
  AppUser,
  AuditLogEntry,
  CitizenFeedback,
  CitizenUser,
  Complaint,
  ComplaintCategoryId,
  ComplaintDraft,
  ComplaintStatus,
  Department,
  DepartmentTask,
  EscalationRecord,
  EvidenceRecord,
  GeoLocation,
  MasterIncident,
  MediaAttachment,
  NotificationItem,
  OfflineQueueItem,
  OfficerUser,
  PreventiveRecommendation,
  PriorityLevel,
  PublicServiceDetails,
  EducationWelfareDetails,
  SupportedLanguageCode,
  SystemSettings,
  TaskStatus,
} from '@/types';
import { CATEGORY_MAP, INITIAL_DEPARTMENTS } from '@/demo/departments';
import { INITIAL_ADMINS, INITIAL_CITIZENS } from '@/demo/users';
import { INITIAL_OFFICERS } from '@/demo/officers';
import { DEFAULT_SYSTEM_SETTINGS, generateSeedDataset } from '@/demo/complaints';
import {
  DEFAULT_COLLECTIVE_RULES,
  detectSuspiciousReportingPattern,
  evaluateCollectiveEscalation,
} from '@/demo/collectiveEscalation';
import { buildSimulatedAnalysis } from '@/demo/mockAI';
import { routeComplaint } from '@/demo/routingEngine';
import { computePreventiveRecommendations } from '@/demo/analyticsEngine';
import { createNotification } from '@/demo/notifications';
import { clearTabSession, createDemoCitizen, readTabSession, saveTabSession } from '@/demo/mockAuth';
import { maskMobile, uid } from '@/utils/cn';
import { isIsoOverdue } from '@/utils/format';

const STORAGE_KEY = 'janaseva_shared_state_v1';
const PREFS_KEY = 'janaseva_device_prefs_v1';
const CHANNEL_NAME = 'janaseva_ai_sync_v1';

interface PersistedSharedState {
  version: number;
  citizens: CitizenUser[];
  officers: OfficerUser[];
  admins: AdminUser[];
  departments: Department[];
  complaints: Complaint[];
  incidents: MasterIncident[];
  tasks: DepartmentTask[];
  evidence: EvidenceRecord[];
  feedback: CitizenFeedback[];
  escalations: EscalationRecord[];
  notifications: NotificationItem[];
  auditLogs: AuditLogEntry[];
  drafts: ComplaintDraft[];
  offlineQueue: OfflineQueueItem[];
  preventiveStatuses: Record<string, PreventiveRecommendation['status']>;
  settings: SystemSettings;
  nextComplaintNumber: number;
}

interface DevicePrefs {
  language: SupportedLanguageCode;
  languageSelected: boolean;
  accessibility: AccessibilitySettings;
}

const DEFAULT_PREFS: DevicePrefs = {
  language: 'en',
  languageSelected: false,
  accessibility: {
    textSize: 'normal',
    highContrast: false,
    voiceGuidance: true,
    reducedMotion: false,
    speechRate: 0.95,
  },
};

function buildInitialSharedState(): PersistedSharedState {
  const seed = generateSeedDataset();
  return {
    version: 2,
    citizens: INITIAL_CITIZENS,
    officers: INITIAL_OFFICERS,
    admins: INITIAL_ADMINS,
    departments: INITIAL_DEPARTMENTS,
    complaints: seed.complaints,
    incidents: seed.incidents,
    tasks: seed.tasks,
    evidence: seed.evidence,
    feedback: seed.feedback,
    escalations: seed.escalations,
    notifications: seed.notifications,
    auditLogs: seed.auditLogs,
    drafts: [],
    offlineQueue: [],
    preventiveStatuses: {},
    settings: DEFAULT_SYSTEM_SETTINGS,
    nextComplaintNumber: 1201,
  };
}

export type CitizenStatusGroup = 'registered' | 'in-progress' | 'resolved' | 'reopened';

/** Mutually exclusive status partition so every complaint is counted in exactly one citizen card. */
export function getCitizenStatusGroup(status: ComplaintStatus): CitizenStatusGroup {
  if (status === 'RESOLVED') return 'resolved';
  if (status === 'REOPENED') return 'reopened';
  if (status === 'IN_PROGRESS' || status === 'AWAITING_VERIFICATION' || status === 'ESCALATED') {
    return 'in-progress';
  }
  return 'registered';
}

function loadSharedState(): PersistedSharedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const init = buildInitialSharedState();
      saveSharedState(init);
      return init;
    }
    const parsed = JSON.parse(raw) as PersistedSharedState;
    if (!parsed || !Array.isArray(parsed.complaints) || parsed.complaints.length === 0) {
      const init = buildInitialSharedState();
      saveSharedState(init);
      return init;
    }
    // Migrate v1 seed so cit-01 starts cleanly with zero dummy complaints/notifications
    // while preserving any real complaints submitted by the user.
    if ((parsed.version ?? 1) < 2) {
      const v1DemoIds = new Set(['JS-1001', 'JS-1002', 'JS-1003', 'JS-1004']);
      const v1DemoNotifIds = new Set(['NOT-1', 'NOT-2']);
      const userSubmitted = parsed.complaints.filter((c) => {
        const num = Number(c.id.replace(/\D/g, ''));
        return num >= 1200 || (c.citizenId === 'cit-01' && !v1DemoIds.has(c.id));
      });
      const fresh = buildInitialSharedState();
      const seenIds = new Set<string>();
      const dedupedComplaints = [...userSubmitted, ...fresh.complaints].filter((c) => {
        if (seenIds.has(c.id)) return false;
        seenIds.add(c.id);
        return true;
      });
      const merged: PersistedSharedState = {
        ...fresh,
        citizens: parsed.citizens ?? fresh.citizens,
        complaints: dedupedComplaints,
        notifications: [
          ...parsed.notifications.filter((n) => !v1DemoNotifIds.has(n.id) && !(n.recipientId === 'cit-01' && n.relatedId && v1DemoIds.has(n.relatedId))),
        ],
        drafts: parsed.drafts ?? [],
        offlineQueue: parsed.offlineQueue ?? [],
        nextComplaintNumber: Math.max(fresh.nextComplaintNumber, parsed.nextComplaintNumber ?? 1201),
        version: 2,
      };
      saveSharedState(merged);
      return merged;
    }
    // Deduplicate complaints by ID (prevents stale duplicates from older migrations)
    // and recompute overdue flags cleanly against live clock.
    const seen = new Set<string>();
    parsed.complaints = parsed.complaints
      .filter((c) => {
        if (seen.has(c.id)) return false;
        seen.add(c.id);
        return true;
      })
      .map((c) => ({
        ...c,
        isOverdue: isIsoOverdue(c.deadline, c.status),
      }));
    // Ensure new collective escalation rules & departments exist without disturbing existing user data
    parsed.settings = {
      ...DEFAULT_SYSTEM_SETTINGS,
      ...parsed.settings,
      categoryRoutingRules: {
        ...DEFAULT_SYSTEM_SETTINGS.categoryRoutingRules,
        ...(parsed.settings?.categoryRoutingRules ?? {}),
      },
      collectiveEscalationRules: {
        ...DEFAULT_COLLECTIVE_RULES,
        ...(parsed.settings?.collectiveEscalationRules ?? {}),
      },
    };
    const existingDeptIds = new Set((parsed.departments ?? []).map((d) => d.id));
    for (const d of INITIAL_DEPARTMENTS) {
      if ((d.id === 'dept-public-service' || d.id === 'dept-education') && !existingDeptIds.has(d.id)) {
        parsed.departments = [...(parsed.departments ?? []), d];
      }
    }
    return parsed;
  } catch {
    return buildInitialSharedState();
  }
}

function stripNonPersistableMedia(state: PersistedSharedState): PersistedSharedState {
  // Never store large raw data URLs in LocalStorage; IndexedDB keys (`storageKey`) survive refresh.
  const cleanAtts = (atts: MediaAttachment[]) =>
    atts.map((a) => {
      if (a.isDemoAsset) return a;
      if (a.storageKey) return { ...a, url: '' };
      if (a.url.startsWith('data:') && a.url.length > 60000) return { ...a, url: '', persisted: false };
      return a.persisted ? a : { ...a, url: '' };
    });

  return {
    ...state,
    complaints: state.complaints.map((c) => ({ ...c, attachments: cleanAtts(c.attachments) })),
    evidence: state.evidence.map((e) => ({ ...e, attachments: cleanAtts(e.attachments) })),
    drafts: state.drafts.map((d) => ({ ...d, attachments: cleanAtts(d.attachments) })),
  };
}

let storageQuotaWarned = false;

function saveSharedState(state: PersistedSharedState): boolean {
  try {
    const sanitized = stripNonPersistableMedia(state);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
    return true;
  } catch {
    if (!storageQuotaWarned) {
      storageQuotaWarned = true;
      console.warn('LocalStorage quota reached; large media will stay in memory for this session.');
    }
    try {
      const slim = {
        ...state,
        complaints: state.complaints.map((c) => ({
          ...c,
          attachments: c.attachments.filter((a) => a.isDemoAsset),
        })),
        evidence: state.evidence.map((e) => ({
          ...e,
          attachments: e.attachments.filter((a) => a.isDemoAsset),
        })),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(slim));
    } catch {
      // keep running in memory
    }
    return false;
  }
}

function loadPrefs(): DevicePrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFS;
  }
}

function savePrefs(prefs: DevicePrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

let broadcast: BroadcastChannel | null = null;
function getChannel(): BroadcastChannel | null {
  if (typeof BroadcastChannel === 'undefined') return null;
  if (!broadcast) {
    broadcast = new BroadcastChannel(CHANNEL_NAME);
  }
  return broadcast;
}

function notifyTabs() {
  try {
    getChannel()?.postMessage({ type: 'STATE_UPDATED', ts: Date.now() });
  } catch {
    // ignore
  }
}

export interface NewComplaintInput {
  title?: string;
  description: string;
  voiceTranscript?: string;
  category?: ComplaintCategoryId;
  categoryConfirmedByUser: boolean;
  inputMethod: 'voice' | 'photo' | 'text' | 'assistant';
  location: GeoLocation;
  attachments: MediaAttachment[];
  joinIncidentId?: string;
  language?: SupportedLanguageCode;
  publicServiceDetails?: PublicServiceDetails;
  educationDetails?: EducationWelfareDetails;
  confidentialIdentity?: boolean;
  isUrgentSafetyCase?: boolean;
  manualEscalationRequested?: boolean;
}

export interface AppStoreState extends PersistedSharedState {
  language: SupportedLanguageCode;
  languageSelected: boolean;
  accessibility: AccessibilitySettings;
  activeSessionUserId: string | null;
  activeSessionRole: AppUser['role'] | null;
  isOnline: boolean;
  storageWarning: string | null;
  pendingPortalReveal: boolean;
  pendingLogoutPath: string | null;
  toast: { id: number; message: string } | null;

  // Report wizard working buffer (persists across back-navigation inside portal)
  reportBuffer: {
    inputMethod: 'voice' | 'photo' | 'text' | 'assistant';
    description: string;
    voiceTranscript: string;
    category?: ComplaintCategoryId;
    attachments: MediaAttachment[];
    location: Partial<GeoLocation>;
    draftId?: string;
  };

  // Lifecycle & sync
  initCrossTabSync: () => () => void;
  setOnlineStatus: (online: boolean) => void;
  clearStorageWarning: () => void;
  clearPortalReveal: () => void;
  startLogout: (redirectPath: string) => void;
  completeLogout: () => void;
  showToast: (message: string) => void;
  clearToast: () => void;
  setLanguage: (lang: SupportedLanguageCode, markSelected?: boolean) => void;
  updateAccessibility: (partial: Partial<AccessibilitySettings>) => void;

  // Working report buffer
  updateReportBuffer: (partial: Partial<AppStoreState['reportBuffer']>) => void;
  resetReportBuffer: () => void;

  // Auth
  getCurrentUser: () => AppUser | null;
  loginAsCitizenByMobile: (mobile: string) => CitizenUser | null;
  registerCitizen: (input: {
    fullName: string;
    mobile: string;
    language: SupportedLanguageCode;
    state: string;
    district: string;
    mandal: string;
    villageOrCity: string;
    avatarUrl?: string;
  }) => CitizenUser;
  loginAsOfficer: (email: string, password: string) => OfficerUser | null;
  loginAsAdmin: (email: string, password: string) => AdminUser | null;
  logout: () => void;
  updateCitizenProfile: (id: string, partial: Partial<Pick<CitizenUser, 'fullName' | 'language' | 'district' | 'mandal' | 'villageOrCity' | 'avatarUrl'>>) => void;

  // Citizen complaint & draft operations
  saveDraft: (draft: Omit<ComplaintDraft, 'id' | 'updatedAt'> & { id?: string }) => ComplaintDraft;
  deleteDraft: (draftId: string) => void;
  enqueueOfflineSubmission: (draftId: string, payload: Omit<ComplaintDraft, 'id' | 'updatedAt'>) => OfflineQueueItem;
  syncOfflineQueue: () => number;
  submitComplaint: (input: NewComplaintInput) => Complaint;
  withdrawComplaint: (complaintId: string, reason: string) => void;
  requestManualEscalation: (complaintId: string, reason: string) => void;
  recordInvestigationAction: (
    complaintId: string,
    action:
      | 'acknowledge'
      | 'start_investigation'
      | 'request_info'
      | 'record_findings'
      | 'assign_corrective_action'
      | 'progress_note',
    note: string,
  ) => void;
  addCitizenEvidence: (complaintId: string, notes: string, attachments: MediaAttachment[], type?: 'clarification' | 'citizen_reopen') => void;
  verifyResolution: (params: {
    complaintId: string;
    solved: boolean;
    rating?: number;
    comment: string;
    reopenReason?: string;
    attachments?: MediaAttachment[];
  }) => void;

  // Officer operations
  updateComplaintStatus: (complaintId: string, nextStatus: ComplaintStatus, note: string, internalOnly?: boolean) => void;
  submitResolutionEvidence: (params: {
    complaintId: string;
    notes: string;
    attachments: MediaAttachment[];
    checklist: {
      areaInspected: boolean;
      issueResolved: boolean;
      debrisCleared: boolean;
      afterPhotoCaptured: boolean;
    };
  }) => EvidenceRecord;
  reviewAISuggestion: (complaintId: string, accepted: boolean, overrideReason?: string, newCategory?: ComplaintCategoryId, newPriority?: PriorityLevel) => void;
  requestTransfer: (complaintId: string, toDepartmentId: string, reason: string) => void;
  createDepartmentTask: (input: {
    complaintId: string;
    departmentId: string;
    assignedOfficerId?: string;
    title: string;
    description: string;
    mandatory: boolean;
    deadline: string;
  }) => DepartmentTask;
  updateTaskStatus: (taskId: string, status: TaskStatus, note?: string) => void;
  acknowledgeEscalation: (escalationId: string, note?: string) => void;

  // Admin operations
  assignComplaint: (complaintId: string, departmentId: string, officerId?: string, note?: string) => void;
  updateComplaintPriority: (complaintId: string, priority: PriorityLevel, note: string) => void;
  reviewTransferRequest: (complaintId: string, approve: boolean) => void;
  mergeIntoIncident: (complaintId: string, incidentId: string) => void;
  separateFromIncident: (complaintId: string) => void;
  createMasterIncident: (complaintId: string, title: string) => MasterIncident;
  flagOrApproveEvidence: (evidenceId: string, action: 'request_more' | 'return_dept' | 'escalate' | 'clear_flag', note: string) => void;
  addDepartment: (dept: Omit<Department, 'id'>) => Department;
  updateDepartment: (id: string, partial: Partial<Department>) => void;
  deleteDepartment: (id: string) => void;
  addOfficer: (officer: Omit<OfficerUser, 'id' | 'role' | 'createdAt'>) => OfficerUser;
  updateOfficer: (id: string, partial: Partial<OfficerUser>) => void;
  updateAdminProfile: (id: string, partial: Partial<Pick<AdminUser, 'fullName' | 'designation' | 'avatarUrl'>>) => void;
  updatePreventiveStatus: (id: string, status: PreventiveRecommendation['status']) => void;
  updateSystemSettings: (partial: Partial<SystemSettings>) => void;

  // Notifications
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (role: AppUser['role'], userId: string) => void;

  // Reset
  resetDemoData: () => void;
}

const initialShared = loadSharedState();
const initialPrefs = loadPrefs();
const initialSession = readTabSession();

const EMPTY_REPORT_BUFFER: AppStoreState['reportBuffer'] = {
  inputMethod: 'text',
  description: '',
  voiceTranscript: '',
  category: undefined,
  attachments: [],
  location: {},
  draftId: undefined,
};

export const useAppStore = create<AppStoreState>((set, get) => {
  const persist = (next: Partial<PersistedSharedState>) => {
    set((prev) => {
      const merged: PersistedSharedState = {
        version: prev.version,
        citizens: next.citizens ?? prev.citizens,
        officers: next.officers ?? prev.officers,
        admins: next.admins ?? prev.admins,
        departments: next.departments ?? prev.departments,
        complaints: next.complaints ?? prev.complaints,
        incidents: next.incidents ?? prev.incidents,
        tasks: next.tasks ?? prev.tasks,
        evidence: next.evidence ?? prev.evidence,
        feedback: next.feedback ?? prev.feedback,
        escalations: next.escalations ?? prev.escalations,
        notifications: next.notifications ?? prev.notifications,
        auditLogs: next.auditLogs ?? prev.auditLogs,
        drafts: next.drafts ?? prev.drafts,
        offlineQueue: next.offlineQueue ?? prev.offlineQueue,
        preventiveStatuses: next.preventiveStatuses ?? prev.preventiveStatuses,
        settings: next.settings ?? prev.settings,
        nextComplaintNumber: next.nextComplaintNumber ?? prev.nextComplaintNumber,
      };
      const ok = saveSharedState(merged);
      notifyTabs();
      return {
        ...next,
        storageWarning: ok
          ? prev.storageWarning
          : 'Browser storage is full. Recent large media files are kept only for the current session.',
      };
    });
  };

  const pushAudit = (
    current: AppStoreState,
    action: string,
    entityType: AuditLogEntry['entityType'],
    entityId: string,
    details: string,
  ): AuditLogEntry[] => {
    const user = current.getCurrentUser();
    const entry: AuditLogEntry = {
      id: uid('AUD'),
      actorId: user?.id ?? 'system',
      actorName: user?.fullName ?? 'JANASEVA AI System',
      actorRole: user?.role ?? 'system',
      action,
      entityType,
      entityId,
      details,
      createdAt: new Date().toISOString(),
    };
    return [entry, ...current.auditLogs].slice(0, 400);
  };

  return {
    ...initialShared,
    language: initialPrefs.language,
    languageSelected: initialPrefs.languageSelected,
    accessibility: initialPrefs.accessibility,
    activeSessionUserId: initialSession?.userId ?? null,
    activeSessionRole: initialSession?.role ?? null,
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    storageWarning: null,
    pendingPortalReveal: false,
    pendingLogoutPath: null,
    toast: null,
    reportBuffer: { ...EMPTY_REPORT_BUFFER },

    initCrossTabSync: () => {
      const reloadFromStorage = () => {
        const fresh = loadSharedState();
        set({ ...fresh });
      };

      const onStorage = (e: StorageEvent) => {
        if (e.key === STORAGE_KEY) reloadFromStorage();
        if (e.key === PREFS_KEY) {
          const p = loadPrefs();
          set({ language: p.language, languageSelected: p.languageSelected, accessibility: p.accessibility });
        }
      };

      const ch = getChannel();
      const onChannel = () => reloadFromStorage();
      const onOnline = () => set({ isOnline: true });
      const onOffline = () => set({ isOnline: false });

      window.addEventListener('storage', onStorage);
      window.addEventListener('online', onOnline);
      window.addEventListener('offline', onOffline);
      ch?.addEventListener('message', onChannel);

      return () => {
        window.removeEventListener('storage', onStorage);
        window.removeEventListener('online', onOnline);
        window.removeEventListener('offline', onOffline);
        ch?.removeEventListener('message', onChannel);
      };
    },

    setOnlineStatus: (online) => set({ isOnline: online }),
    clearStorageWarning: () => set({ storageWarning: null }),
    clearPortalReveal: () => set({ pendingPortalReveal: false }),
    startLogout: (redirectPath) => set({ pendingLogoutPath: redirectPath }),
    completeLogout: () => {
      clearTabSession();
      set({ activeSessionUserId: null, activeSessionRole: null, pendingPortalReveal: false, pendingLogoutPath: null });
    },
    showToast: (message) => set({ toast: { id: Date.now(), message } }),
    clearToast: () => set({ toast: null }),

    setLanguage: (lang, markSelected = true) => {
      const state = get();
      const nextPrefs: DevicePrefs = {
        language: lang,
        languageSelected: markSelected ? true : state.languageSelected,
        accessibility: state.accessibility,
      };
      savePrefs(nextPrefs);
      set({ language: lang, languageSelected: nextPrefs.languageSelected });
    },

    updateAccessibility: (partial) => {
      const state = get();
      const accessibility = { ...state.accessibility, ...partial };
      savePrefs({
        language: state.language,
        languageSelected: state.languageSelected,
        accessibility,
      });
      set({ accessibility });
    },

    updateReportBuffer: (partial) =>
      set((state) => ({
        reportBuffer: {
          ...state.reportBuffer,
          ...partial,
          location: partial.location ? { ...state.reportBuffer.location, ...partial.location } : state.reportBuffer.location,
        },
      })),

    resetReportBuffer: () => set({ reportBuffer: { ...EMPTY_REPORT_BUFFER } }),

    getCurrentUser: () => {
      const s = get();
      if (!s.activeSessionUserId || !s.activeSessionRole) return null;
      if (s.activeSessionRole === 'citizen') return s.citizens.find((u) => u.id === s.activeSessionUserId) ?? null;
      if (s.activeSessionRole === 'officer') return s.officers.find((u) => u.id === s.activeSessionUserId) ?? null;
      return s.admins.find((u) => u.id === s.activeSessionUserId) ?? null;
    },

    loginAsCitizenByMobile: (mobile) => {
      const clean = mobile.replace(/\D/g, '');
      const found = get().citizens.find((c) => c.mobile === clean && c.active);
      if (!found) return null;
      saveTabSession(found);
      set({ activeSessionUserId: found.id, activeSessionRole: 'citizen', pendingPortalReveal: true });
      return found;
    },

    registerCitizen: (input) => {
      const s = get();
      const existing = s.citizens.find((c) => c.mobile === input.mobile.replace(/\D/g, ''));
      if (existing) {
        saveTabSession(existing);
        set({ activeSessionUserId: existing.id, activeSessionRole: 'citizen', pendingPortalReveal: true });
        return existing;
      }
      const created = createDemoCitizen(input);
      persist({
        citizens: [created, ...s.citizens],
        auditLogs: pushAudit(s, 'CITIZEN_REGISTERED', 'auth', created.id, `Registered demo citizen ${created.fullName} (${maskMobile(created.mobile)}).`),
      });
      saveTabSession(created);
      set({ activeSessionUserId: created.id, activeSessionRole: 'citizen', pendingPortalReveal: true });
      return created;
    },

    loginAsOfficer: (email, password) => {
      const found = get().officers.find(
        (o) => o.active && o.email.toLowerCase() === email.trim().toLowerCase() && o.passwordDemo === password,
      );
      if (!found) return null;
      saveTabSession(found);
      set({ activeSessionUserId: found.id, activeSessionRole: 'officer', pendingPortalReveal: true });
      return found;
    },

    loginAsAdmin: (email, password) => {
      const found = get().admins.find(
        (a) => a.active && a.email.toLowerCase() === email.trim().toLowerCase() && a.passwordDemo === password,
      );
      if (!found) return null;
      saveTabSession(found);
      set({ activeSessionUserId: found.id, activeSessionRole: 'admin', pendingPortalReveal: true });
      return found;
    },

    logout: () => {
      clearTabSession();
      set({ activeSessionUserId: null, activeSessionRole: null, pendingPortalReveal: false });
    },

    updateCitizenProfile: (id, partial) => {
      const s = get();
      const citizens = s.citizens.map((c) => (c.id === id ? { ...c, ...partial } : c));
      persist({ citizens });
      if (partial.language) {
        get().setLanguage(partial.language, true);
      }
    },

    saveDraft: (draftInput) => {
      const s = get();
      const id = draftInput.id ?? uid('DRF');
      const draft: ComplaintDraft = {
        ...draftInput,
        id,
        updatedAt: new Date().toISOString(),
      };
      const existingIdx = s.drafts.findIndex((d) => d.id === id);
      const drafts =
        existingIdx >= 0
          ? s.drafts.map((d, idx) => (idx === existingIdx ? draft : d))
          : [draft, ...s.drafts];
      persist({ drafts });
      return draft;
    },

    deleteDraft: (draftId) => {
      const s = get();
      persist({ drafts: s.drafts.filter((d) => d.id !== draftId) });
    },

    enqueueOfflineSubmission: (draftId, payload) => {
      const s = get();
      const item: OfflineQueueItem = {
        id: uid('QUE'),
        draftId,
        idempotencyKey: `IDEM-${draftId}-${payload.description.slice(0, 12)}`,
        payload,
        status: 'queued',
        attempts: 0,
        createdAt: new Date().toISOString(),
      };
      const exists = s.offlineQueue.some((q) => q.draftId === draftId && q.status !== 'synced');
      if (exists) return s.offlineQueue.find((q) => q.draftId === draftId)!;
      const drafts = s.drafts.map((d) => (d.id === draftId ? { ...d, queuedOffline: true } : d));
      persist({ offlineQueue: [item, ...s.offlineQueue], drafts });
      return item;
    },

    syncOfflineQueue: () => {
      const s = get();
      if (!s.isOnline) return 0;
      const pending = s.offlineQueue.filter((q) => q.status === 'queued' || q.status === 'failed');
      let syncedCount = 0;
      const updatedQueue = [...s.offlineQueue];
      for (const item of pending) {
        const loc: GeoLocation = {
          lat: item.payload.location?.lat ?? 0,
          lng: item.payload.location?.lng ?? 0,
          state: item.payload.location?.state ?? '',
          district: item.payload.location?.district ?? '',
          mandal: item.payload.location?.mandal ?? '',
          villageOrWard: item.payload.location?.villageOrWard ?? '',
          landmark: item.payload.location?.landmark ?? '',
          pinCode: item.payload.location?.pinCode,
          street: item.payload.location?.street,
          locality: item.payload.location?.locality,
          houseNumber: item.payload.location?.houseNumber,
          country: item.payload.location?.country,
          formattedAddress: item.payload.location?.formattedAddress,
          source: item.payload.location?.source ?? 'manual',
        };
        get().submitComplaint({
          description: item.payload.description,
          voiceTranscript: item.payload.voiceTranscript,
          category: item.payload.category,
          categoryConfirmedByUser: Boolean(item.payload.category),
          inputMethod: item.payload.inputMethod,
          location: loc,
          attachments: item.payload.attachments,
        });
        const idx = updatedQueue.findIndex((q) => q.id === item.id);
        if (idx >= 0) updatedQueue[idx] = { ...updatedQueue[idx], status: 'synced', attempts: updatedQueue[idx].attempts + 1 };
        syncedCount += 1;
      }
      if (syncedCount > 0) {
        persist({
          offlineQueue: updatedQueue,
          drafts: get().drafts.filter((d) => !pending.some((p) => p.draftId === d.id)),
        });
      }
      return syncedCount;
    },

    submitComplaint: (input) => {
      const s = get();
      const user = s.getCurrentUser();
      const citizen = user?.role === 'citizen' ? user : s.citizens[0];
      const now = new Date().toISOString();
      const id = `JS-${s.nextComplaintNumber}`;

      const analysis = buildSimulatedAnalysis({
        description: input.description || input.voiceTranscript || '',
        selectedCategory: input.category,
        language: input.language ?? s.language,
        location: input.location,
        departments: s.departments,
        officers: s.officers,
        complaints: s.complaints,
        incidents: s.incidents,
        settings: s.settings,
      });

      const finalCategory = input.category ?? analysis.suggestedCategory;
      const routing = routeComplaint({
        category: finalCategory,
        district: input.location.district,
        departments: s.departments,
        officers: s.officers,
        existingComplaints: s.complaints,
        settings: s.settings,
      });

      const dept = s.departments.find((d) => d.id === routing.departmentId);
      const slaHours = dept?.slaHours[analysis.suggestedPriority] ?? s.settings.defaultSlaHours[analysis.suggestedPriority];
      const deadline = new Date(Date.now() + slaHours * 3600000).toISOString();
      const title =
        input.title?.trim() ||
        `${CATEGORY_MAP[finalCategory].shortLabel} issue in ${input.location.villageOrWard || input.location.mandal}`;

      const evidenceIds: string[] = [];
      let nextEvidence = s.evidence;
      if (input.attachments.length > 0) {
        const evId = uid('EV');
        evidenceIds.push(evId);
        nextEvidence = [
          {
            id: evId,
            complaintId: id,
            type: 'citizen_before',
            attachments: input.attachments,
            notes: input.description.slice(0, 220),
            submittedById: citizen.id,
            submittedByName: citizen.fullName,
            submittedAt: now,
            verificationChecks: {
              hasDuplicateFingerprint: false,
              missingEvidence: false,
              simulatedVisualNote: 'Citizen-submitted photo attachment (no automatic claim of AI verification).',
            },
          },
          ...s.evidence,
        ];
      }

      const statusHistory: import('@/types').StatusUpdate[] = [
        {
          id: uid('SU'),
          complaintId: id,
          fromStatus: null,
          toStatus: 'SUBMITTED',
          actorId: citizen.id,
          actorName: citizen.fullName,
          actorRole: 'citizen',
          message: 'Complaint registered.',
          createdAt: now,
        },
      ];

      let nextIncidents = [...s.incidents];
      let incidentId: string | undefined;
      let isPrimary = false;

      if (input.joinIncidentId) {
        const target = nextIncidents.find((i) => i.id === input.joinIncidentId);
        if (target) {
          incidentId = target.id;
          nextIncidents = nextIncidents.map((i) =>
            i.id === target.id
              ? {
                  ...i,
                  linkedComplaintIds: i.linkedComplaintIds.includes(id)
                    ? i.linkedComplaintIds
                    : [...i.linkedComplaintIds, id],
                  updatedAt: now,
                }
              : i,
          );
          statusHistory.push({
            id: uid('SU'),
            complaintId: id,
            fromStatus: 'ASSIGNED',
            toStatus: 'ASSIGNED',
            actorId: citizen.id,
            actorName: citizen.fullName,
            actorRole: 'citizen',
            message: `Citizen linked this report to active community incident ${target.id}.`,
            createdAt: now,
          });
        }
      } else {
        // Keep complaint standalone unless merged, or create incident if critical
        if (analysis.suggestedPriority === 'CRITICAL') {
          const newIncId = `INC-${s.nextComplaintNumber}`;
          incidentId = newIncId;
          isPrimary = true;
          nextIncidents = [
            {
              id: newIncId,
              title,
              category: finalCategory,
              location: input.location,
              priority: analysis.suggestedPriority,
              status: 'ASSIGNED',
              primaryComplaintId: id,
              linkedComplaintIds: [id],
              assignedDepartmentIds: [routing.departmentId],
              isRecurringPattern: false,
              previousClosureCount: 0,
              createdAt: now,
              updatedAt: now,
            },
            ...nextIncidents,
          ];
        }
      }

      const isCollectiveCategory =
        finalCategory === 'public_service_accountability' || finalCategory === 'education_welfare';
      const entityId =
        input.publicServiceDetails?.officeId ?? input.educationDetails?.institutionId ?? '';
      const suspiciousPatternFlag =
        isCollectiveCategory && entityId
          ? {
              ...detectSuspiciousReportingPattern({
                citizenId: citizen.id,
                entityId,
                existingComplaints: s.complaints,
                nowIso: now,
              }),
              flaggedAt: now,
            }
          : undefined;

      const isUrgentSafety =
        Boolean(input.isUrgentSafetyCase || input.educationDetails?.urgentSafetyException);

      const newComplaint: Complaint = {
        id,
        citizenId: citizen.id,
        citizenName: input.confidentialIdentity ? 'Confidential Citizen' : citizen.fullName,
        citizenMobileMasked: input.confidentialIdentity ? 'Protected' : maskMobile(citizen.mobile),
        title,
        description: input.description || input.voiceTranscript || title,
        originalLanguage: analysis.detectedLanguage,
        translatedText: undefined,
        category: finalCategory,
        categoryConfirmedByUser: input.categoryConfirmedByUser,
        inputMethod: input.inputMethod,
        priority: isUrgentSafety ? 'CRITICAL' : analysis.suggestedPriority,
        status: isUrgentSafety ? 'ESCALATED' : 'SUBMITTED',
        departmentId: routing.departmentId,
        assignedOfficerId: undefined,
        incidentId,
        isPrimaryForIncident: isPrimary,
        location: input.location,
        attachments: input.attachments,
        voiceTranscript: input.voiceTranscript,
        aiAnalysis: analysis,
        statusHistory,
        evidenceIds,
        taskIds: [],
        deadline,
        createdAt: now,
        updatedAt: now,
        reopenCount: 0,
        isOverdue: false,
        publicServiceDetails: input.publicServiceDetails,
        educationDetails: input.educationDetails,
        confidentialIdentity: Boolean(input.confidentialIdentity),
        isUrgentSafetyCase: isUrgentSafety,
        manualEscalationRequested: Boolean(input.manualEscalationRequested),
        suspiciousPatternFlag: suspiciousPatternFlag?.flagged ? suspiciousPatternFlag : undefined,
      };

      const newNotifications: NotificationItem[] = [];
      let nextEscalations = [...s.escalations];

      // Collective grouping & threshold escalation for Public Service Accountability & Education & Student Welfare
      if (isCollectiveCategory) {
        const grouping = evaluateCollectiveEscalation({
          newComplaint,
          existingComplaints: s.complaints,
          existingIncidents: nextIncidents,
          rules: s.settings.collectiveEscalationRules ?? DEFAULT_COLLECTIVE_RULES,
        });
        if (grouping) {
          const shouldEscalate =
            grouping.thresholdReached ||
            grouping.isUrgentSafetyException ||
            Boolean(input.manualEscalationRequested);

          if (grouping.matchedIncident) {
            const targetId = grouping.matchedIncident.id;
            newComplaint.incidentId = targetId;
            incidentId = targetId;
            nextIncidents = nextIncidents.map((inc) => {
              if (inc.id !== targetId) return inc;
              const updatedLinks = inc.linkedComplaintIds.includes(id)
                ? inc.linkedComplaintIds
                : [...inc.linkedComplaintIds, id];
              return {
                ...inc,
                linkedComplaintIds: updatedLinks,
                priority: shouldEscalate ? 'CRITICAL' : inc.priority,
                status: shouldEscalate ? 'ESCALATED' : inc.status,
                updatedAt: now,
                collective: {
                  entityType: grouping.entityType,
                  entityId: grouping.entityId,
                  entityName: grouping.entityName,
                  subcategory: grouping.subcategory,
                  uniqueContributorIds: grouping.uniqueContributorIds,
                  threshold: grouping.threshold,
                  thresholdReached: grouping.thresholdReached,
                  escalatedToHigherAuthority:
                    Boolean(inc.collective?.escalatedToHigherAuthority) || shouldEscalate,
                  assignedHigherAuthority: grouping.assignedHigherAuthority,
                  urgentSafetyException:
                    Boolean(inc.collective?.urgentSafetyException) || grouping.isUrgentSafetyException,
                  manualEscalationReview:
                    Boolean(inc.collective?.manualEscalationReview) ||
                    Boolean(input.manualEscalationRequested),
                  matchingMechanism: grouping.matchingMechanism,
                  firstReportedAt: inc.collective?.firstReportedAt ?? inc.createdAt,
                  latestReportedAt: now,
                  investigationStatus: inc.collective?.investigationStatus ?? 'pending_review',
                  recurringSummary: `${grouping.subcategory} reported at ${grouping.entityName} (${grouping.uniqueContributorIds.length} unique contributors).`,
                },
              };
            });
          } else {
            const newColIncId = `COL-${s.nextComplaintNumber}`;
            newComplaint.incidentId = newColIncId;
            newComplaint.isPrimaryForIncident = true;
            incidentId = newColIncId;
            isPrimary = true;
            nextIncidents = [
              {
                id: newColIncId,
                title: `${grouping.entityName} — ${grouping.subcategory}`,
                category: finalCategory,
                location: input.location,
                priority: shouldEscalate ? 'CRITICAL' : analysis.suggestedPriority,
                status: shouldEscalate ? 'ESCALATED' : 'SUBMITTED',
                primaryComplaintId: id,
                linkedComplaintIds: [id],
                assignedDepartmentIds: [routing.departmentId],
                isRecurringPattern: false,
                previousClosureCount: 0,
                createdAt: now,
                updatedAt: now,
                collective: {
                  entityType: grouping.entityType,
                  entityId: grouping.entityId,
                  entityName: grouping.entityName,
                  subcategory: grouping.subcategory,
                  uniqueContributorIds: grouping.uniqueContributorIds,
                  threshold: grouping.threshold,
                  thresholdReached: grouping.thresholdReached,
                  escalatedToHigherAuthority: shouldEscalate,
                  assignedHigherAuthority: grouping.assignedHigherAuthority,
                  urgentSafetyException: grouping.isUrgentSafetyException,
                  manualEscalationReview: Boolean(input.manualEscalationRequested),
                  matchingMechanism: grouping.matchingMechanism,
                  firstReportedAt: now,
                  latestReportedAt: now,
                  investigationStatus: 'pending_review',
                  recurringSummary: `${grouping.subcategory} reported at ${grouping.entityName}.`,
                },
              },
              ...nextIncidents,
            ];
          }

          if (shouldEscalate) {
            newComplaint.status = 'ESCALATED';
            newComplaint.priority = 'CRITICAL';
          }

          if (grouping.newlyReachedThreshold || grouping.isUrgentSafetyException || input.manualEscalationRequested) {
            const escReason = grouping.isUrgentSafetyException
              ? 'urgent_safety'
              : grouping.newlyReachedThreshold
                ? 'collective_threshold'
                : 'manual_small_institution';
            nextEscalations = [
              {
                id: uid('ESC'),
                complaintId: id,
                departmentId: routing.departmentId,
                reason: escReason,
                level: 'L3_SUPER_ADMIN',
                status: 'open',
                message:
                  escReason === 'urgent_safety'
                    ? `Urgent safety exception at ${grouping.entityName}: ${newComplaint.educationDetails?.urgentReason || grouping.subcategory}`
                    : escReason === 'collective_threshold'
                      ? `Collective threshold reached (${grouping.uniqueContributorIds.length}/${grouping.threshold} unique contributors) for ${grouping.entityName} (${grouping.subcategory}).`
                      : `Manual escalation requested for smaller institution ${grouping.entityName} (${grouping.subcategory}).`,
                createdAt: now,
                updatedAt: now,
              },
              ...nextEscalations,
            ];

            newNotifications.push(
              createNotification({
                recipientRole: 'admin',
                recipientId: 'all_admins',
                title:
                  escReason === 'urgent_safety'
                    ? 'Urgent safety escalation received'
                    : escReason === 'collective_threshold'
                      ? 'Collective escalation threshold reached'
                      : 'Manual escalation review requested',
                message: `${grouping.entityName} (${grouping.uniqueContributorIds.length}/${grouping.threshold} unique contributors) — assigned to ${grouping.assignedHigherAuthority}. (Local prototype notification only.)`,
                category: 'escalation',
                linkTo: '/admin/incidents',
                relatedId: incidentId,
              }),
            );
          } else {
            newNotifications.push(
              createNotification({
                recipientRole: 'citizen',
                recipientId: citizen.id,
                title: 'Linked to community incident',
                message: `Your complaint ${id} is linked to ${incidentId} (${grouping.uniqueContributorIds.length}/${grouping.threshold} unique contributors).`,
                category: 'collaboration',
                linkTo: `/citizen/track/${id}`,
                relatedId: incidentId,
              }),
            );
          }
        }
      }

      newNotifications.push(
        createNotification({
          recipientRole: 'citizen',
          recipientId: citizen.id,
          title: 'Complaint registered',
          message: `Your complaint ${id} (${CATEGORY_MAP[finalCategory].shortLabel}) has been registered.`,
          category: 'status',
          linkTo: `/citizen/track/${id}`,
          relatedId: id,
        }),
      );

      const activeOfficers = s.officers.filter((o) => o.active);
      for (const off of activeOfficers) {
        newNotifications.push(
          createNotification({
            recipientRole: 'officer',
            recipientId: off.id,
            title: analysis.suggestedPriority === 'CRITICAL' ? 'Critical citizen complaint' : 'New citizen complaint',
            message: `${id} (${CATEGORY_MAP[finalCategory].shortLabel}) submitted in ${input.location.villageOrWard || input.location.district || 'area'}.`,
            category: 'assignment',
            linkTo: `/officer/complaints/${id}`,
            relatedId: id,
          }),
        );
      }

      newNotifications.push(
        createNotification({
          recipientRole: 'admin',
          recipientId: 'all_admins',
          title: input.joinIncidentId ? 'Report joined community incident' : 'New citizen complaint registered',
          message: input.joinIncidentId
            ? `${id} linked to master incident ${input.joinIncidentId}.`
            : `${id} (${CATEGORY_MAP[finalCategory].shortLabel}) submitted in ${input.location.district || input.location.villageOrWard || 'region'}.`,
          category: analysis.suggestedPriority === 'CRITICAL' ? 'escalation' : 'status',
          linkTo: '/admin/complaints',
          relatedId: id,
        }),
      );

      const drafts = s.reportBuffer.draftId ? s.drafts.filter((d) => d.id !== s.reportBuffer.draftId) : s.drafts;

      persist({
        complaints: [newComplaint, ...s.complaints],
        incidents: nextIncidents,
        evidence: nextEvidence,
        escalations: nextEscalations,
        notifications: [...newNotifications, ...s.notifications],
        drafts,
        auditLogs: pushAudit(
          s,
          'COMPLAINT_CREATED',
          'complaint',
          id,
          `Created ${finalCategory} complaint (${newComplaint.priority}) in ${input.location.district}${incidentId ? ` linked to ${incidentId}` : ''}.`,
        ),
        nextComplaintNumber: s.nextComplaintNumber + 1,
      });

      get().resetReportBuffer();
      get().showToast(`Complaint ${id} submitted successfully!`);
      return newComplaint;
    },

    withdrawComplaint: (complaintId, reason) => {
      const s = get();
      const user = s.getCurrentUser();
      const now = new Date().toISOString();
      const complaints = s.complaints.map((c) => {
        if (c.id !== complaintId) return c;
        return {
          ...c,
          status: 'RESOLVED' as ComplaintStatus,
          withdrawnAt: now,
          withdrawalReason: reason.trim() || 'Withdrawn by reporter',
          updatedAt: now,
          statusHistory: [
            ...c.statusHistory,
            {
              id: uid('SU'),
              complaintId,
              fromStatus: c.status,
              toStatus: 'RESOLVED' as ComplaintStatus,
              actorId: user?.id ?? c.citizenId,
              actorName: user?.fullName ?? 'Reporter',
              actorRole: 'citizen' as const,
              message: `Complaint withdrawn by reporter: ${reason.trim() || 'No longer needed.'}`,
              createdAt: now,
            },
          ],
        };
      });
      persist({
        complaints,
        auditLogs: pushAudit(s, 'COMPLAINT_WITHDRAWN', 'complaint', complaintId, reason.trim() || 'Withdrawn by reporter.'),
      });
    },

    requestManualEscalation: (complaintId, reason) => {
      const s = get();
      const comp = s.complaints.find((c) => c.id === complaintId);
      if (!comp) return;
      const now = new Date().toISOString();
      const complaints = s.complaints.map((c) =>
        c.id === complaintId
          ? {
              ...c,
              manualEscalationRequested: true,
              status: 'ESCALATED' as ComplaintStatus,
              priority: 'HIGH' as PriorityLevel,
              updatedAt: now,
            }
          : c,
      );
      const esc: EscalationRecord = {
        id: uid('ESC'),
        complaintId,
        departmentId: comp.departmentId,
        reason: 'manual_small_institution',
        level: 'L3_SUPER_ADMIN',
        status: 'open',
        message: `Manual escalation requested: ${reason.trim() || 'Smaller institution / urgent review required.'}`,
        createdAt: now,
        updatedAt: now,
      };
      const notif = createNotification({
        recipientRole: 'admin',
        recipientId: 'all_admins',
        title: 'Manual escalation requested',
        message: `${complaintId} requested manual supervisory review.`,
        category: 'escalation',
        linkTo: '/admin/escalations',
        relatedId: complaintId,
      });
      persist({
        complaints,
        escalations: [esc, ...s.escalations],
        notifications: [notif, ...s.notifications],
        auditLogs: pushAudit(s, 'MANUAL_ESCALATION_REQUESTED', 'escalation', complaintId, reason.trim()),
      });
    },

    recordInvestigationAction: (complaintId, action, note) => {
      const s = get();
      const user = s.getCurrentUser();
      const actorName = user?.fullName ?? 'Supervisory Officer';
      const now = new Date().toISOString();
      const target = s.complaints.find((c) => c.id === complaintId);
      if (!target) return;

      const labelMap = {
        acknowledge: 'Complaint acknowledged by higher authority.',
        start_investigation: 'Independent investigation started.',
        request_info: 'Additional information requested from reporter.',
        record_findings: 'Inspection findings recorded.',
        assign_corrective_action: 'Corrective action assigned.',
        progress_note: 'Investigation progress updated.',
      };

      const statusMap: Record<typeof action, ComplaintStatus> = {
        acknowledge: target.status === 'SUBMITTED' ? 'UNDER_REVIEW' : target.status,
        start_investigation: 'IN_PROGRESS',
        request_info: target.status,
        record_findings: 'IN_PROGRESS',
        assign_corrective_action: 'IN_PROGRESS',
        progress_note: target.status,
      };

      const nextStatus = statusMap[action];
      const complaints = s.complaints.map((c) => {
        if (c.id !== complaintId) return c;
        const prevInv = c.investigation ?? { progressNotes: [] };
        return {
          ...c,
          status: nextStatus,
          updatedAt: now,
          investigation: {
            ...prevInv,
            acknowledgedAt: action === 'acknowledge' ? now : prevInv.acknowledgedAt,
            acknowledgedBy: action === 'acknowledge' ? actorName : prevInv.acknowledgedBy,
            startedAt: action === 'start_investigation' ? now : prevInv.startedAt,
            startedBy: action === 'start_investigation' ? actorName : prevInv.startedBy,
            additionalInfoRequest: action === 'request_info' ? note : prevInv.additionalInfoRequest,
            inspectionFindings: action === 'record_findings' ? note : prevInv.inspectionFindings,
            correctiveAction: action === 'assign_corrective_action' ? note : prevInv.correctiveAction,
            progressNotes: [{ text: `${labelMap[action]} ${note}`.trim(), actorName, createdAt: now }, ...prevInv.progressNotes],
          },
          statusHistory: [
            ...c.statusHistory,
            {
              id: uid('SU'),
              complaintId,
              fromStatus: c.status,
              toStatus: nextStatus,
              actorId: user?.id ?? 'off-13',
              actorName,
              actorRole: (user?.role ?? 'officer') as 'officer' | 'admin',
              message: `${labelMap[action]} ${note}`.trim(),
              createdAt: now,
            },
          ],
        };
      });

      const incidents = s.incidents.map((inc) => {
        if (!target.incidentId || inc.id !== target.incidentId || !inc.collective) return inc;
        const invStatus =
          action === 'acknowledge'
            ? 'acknowledged'
            : action === 'start_investigation' || action === 'record_findings'
              ? 'investigating'
              : action === 'assign_corrective_action'
                ? 'corrective_action'
                : inc.collective.investigationStatus;
        return {
          ...inc,
          updatedAt: now,
          collective: { ...inc.collective, investigationStatus: invStatus },
        };
      });

      const notif = createNotification({
        recipientRole: 'citizen',
        recipientId: target.citizenId,
        title: labelMap[action],
        message: `${complaintId}: ${note || labelMap[action]}`,
        category: 'status',
        linkTo: `/citizen/track/${complaintId}`,
        relatedId: complaintId,
      });

      persist({
        complaints,
        incidents,
        notifications: [notif, ...s.notifications],
        auditLogs: pushAudit(s, `INVESTIGATION_${action.toUpperCase()}`, 'complaint', complaintId, `${labelMap[action]} ${note}`),
      });
    },

    addCitizenEvidence: (complaintId, notes, attachments, type = 'clarification') => {
      const s = get();
      const user = s.getCurrentUser();
      const now = new Date().toISOString();
      const evId = uid('EV');
      const ev: EvidenceRecord = {
        id: evId,
        complaintId,
        type,
        attachments,
        notes,
        submittedById: user?.id ?? 'cit-01',
        submittedByName: user?.fullName ?? 'Citizen',
        submittedAt: now,
        verificationChecks: {
          hasDuplicateFingerprint: false,
          missingEvidence: attachments.length === 0,
          simulatedVisualNote: 'Additional citizen evidence attached.',
        },
      };
      const complaints = s.complaints.map((c) => {
        if (c.id !== complaintId) return c;
        return {
          ...c,
          attachments: [...c.attachments, ...attachments],
          evidenceIds: [...c.evidenceIds, evId],
          updatedAt: now,
          statusHistory: [
            ...c.statusHistory,
            {
              id: uid('SU'),
              complaintId,
              fromStatus: c.status,
              toStatus: c.status,
              actorId: user?.id ?? 'cit-01',
              actorName: user?.fullName ?? 'Citizen',
              actorRole: 'citizen' as const,
              message: `Citizen added update: ${notes}`,
              createdAt: now,
            },
          ],
        };
      });
      const target = s.complaints.find((c) => c.id === complaintId);
      const notifications = target?.assignedOfficerId
        ? [
            createNotification({
              recipientRole: 'officer',
              recipientId: target.assignedOfficerId,
              title: 'Citizen added evidence',
              message: `Additional info provided for ${complaintId}.`,
              category: 'assignment',
              linkTo: `/officer/complaints/${complaintId}`,
              relatedId: complaintId,
            }),
            ...s.notifications,
          ]
        : s.notifications;
      persist({
        evidence: [ev, ...s.evidence],
        complaints,
        notifications,
        auditLogs: pushAudit(s, 'CITIZEN_EVIDENCE_ADDED', 'evidence', evId, `Added additional info to ${complaintId}.`),
      });
    },

    verifyResolution: ({ complaintId, solved, rating, comment, reopenReason, attachments = [] }) => {
      const s = get();
      const user = s.getCurrentUser();
      const comp = s.complaints.find((c) => c.id === complaintId);
      if (!comp) return;
      const now = new Date().toISOString();
      const nextStatus: ComplaintStatus = solved ? 'RESOLVED' : 'REOPENED';

      const fb: CitizenFeedback = {
        id: uid('FB'),
        complaintId,
        citizenId: user?.id ?? comp.citizenId,
        departmentId: comp.departmentId,
        solved,
        rating,
        comment: comment.trim() || (solved ? 'Confirmed resolved by citizen.' : reopenReason || 'Issue not fully resolved.'),
        reopenReason: solved ? undefined : reopenReason,
        createdAt: now,
      };

      let nextEvidence = s.evidence;
      const extraEvIds: string[] = [];
      if (!solved && (attachments.length > 0 || reopenReason)) {
        const evId = uid('EV');
        extraEvIds.push(evId);
        nextEvidence = [
          {
            id: evId,
            complaintId,
            type: 'citizen_reopen',
            attachments,
            notes: reopenReason || comment,
            submittedById: user?.id ?? comp.citizenId,
            submittedByName: user?.fullName ?? comp.citizenName,
            submittedAt: now,
            verificationChecks: {
              hasDuplicateFingerprint: false,
              missingEvidence: attachments.length === 0,
              simulatedVisualNote: 'Citizen reopen evidence preserved alongside previous repair photos.',
            },
          },
          ...s.evidence,
        ];
      }

      const complaints = s.complaints.map((c) => {
        if (c.id !== complaintId) return c;
        return {
          ...c,
          status: nextStatus,
          resolvedAt: solved ? now : undefined,
          closedAt: solved ? now : undefined,
          reopenCount: solved ? c.reopenCount : c.reopenCount + 1,
          isOverdue: solved ? false : c.isOverdue,
          evidenceIds: [...c.evidenceIds, ...extraEvIds],
          updatedAt: now,
          statusHistory: [
            ...c.statusHistory,
            {
              id: uid('SU'),
              complaintId,
              fromStatus: c.status,
              toStatus: nextStatus,
              actorId: user?.id ?? comp.citizenId,
              actorName: user?.fullName ?? comp.citizenName,
              actorRole: 'citizen' as const,
              message: solved
                ? `Citizen verified resolution as SOLVED${rating ? ` (${rating}/5)` : ''}. ${comment}`
                : `Citizen marked resolution as NOT SOLVED and reopened: ${reopenReason || comment}`,
              createdAt: now,
            },
          ],
        };
      });

      const incidents = s.incidents.map((inc) =>
        inc.primaryComplaintId === complaintId || inc.linkedComplaintIds.includes(complaintId)
          ? {
              ...inc,
              status: nextStatus,
              previousClosureCount: solved ? inc.previousClosureCount + 1 : inc.previousClosureCount,
              isRecurringPattern: !solved || inc.previousClosureCount >= 1,
              updatedAt: now,
            }
          : inc,
      );

      let escalations = s.escalations;
      const newNotifications: NotificationItem[] = [];
      if (!solved) {
        escalations = [
          {
            id: uid('ESC'),
            complaintId,
            departmentId: comp.departmentId,
            officerId: comp.assignedOfficerId,
            reason: 'reopened',
            level: 'L2_DEPT_HEAD',
            status: 'open',
            message: `${complaintId} reopened by citizen: ${reopenReason || comment}`,
            createdAt: now,
            updatedAt: now,
          },
          ...s.escalations,
        ];
        if (comp.assignedOfficerId) {
          newNotifications.push(
            createNotification({
              recipientRole: 'officer',
              recipientId: comp.assignedOfficerId,
              title: 'Citizen reopened complaint',
              message: `${complaintId} was marked Not Solved. Previous evidence is preserved.`,
              category: 'escalation',
              linkTo: `/officer/complaints/${complaintId}`,
              relatedId: complaintId,
            }),
          );
        }
        newNotifications.push(
          createNotification({
            recipientRole: 'admin',
            recipientId: 'all_admins',
            title: 'Disputed resolution reopened',
            message: `${complaintId} was reopened by the citizen in ${comp.location.district}.`,
            category: 'escalation',
            linkTo: '/admin/verification',
            relatedId: complaintId,
          }),
        );
      } else {
        if (comp.assignedOfficerId) {
          newNotifications.push(
            createNotification({
              recipientRole: 'officer',
              recipientId: comp.assignedOfficerId,
              title: 'Resolution verified by citizen',
              message: `${complaintId} closed with ${rating ?? 5}/5 rating.`,
              category: 'verification',
              linkTo: `/officer/complaints/${complaintId}`,
              relatedId: complaintId,
            }),
          );
        }
      }

      persist({
        complaints,
        incidents,
        feedback: [fb, ...s.feedback],
        evidence: nextEvidence,
        escalations,
        notifications: [...newNotifications, ...s.notifications],
        auditLogs: pushAudit(
          s,
          solved ? 'RESOLUTION_VERIFIED_CLOSED' : 'COMPLAINT_REOPENED',
          'complaint',
          complaintId,
          solved ? `Citizen confirmed ${complaintId} solved.` : `Citizen reopened ${complaintId}: ${reopenReason || comment}`,
        ),
      });
    },

    updateComplaintStatus: (complaintId, nextStatus, note, internalOnly = false) => {
      const s = get();
      const user = s.getCurrentUser();
      const comp = s.complaints.find((c) => c.id === complaintId);
      if (!comp) return;
      // Officers cannot directly mark unresolved complaint as citizen-verified RESOLVED
      if (user?.role === 'officer' && nextStatus === 'RESOLVED') {
        return;
      }
      const now = new Date().toISOString();
      const complaints = s.complaints.map((c) => {
        if (c.id !== complaintId) return c;
        return {
          ...c,
          status: nextStatus,
          updatedAt: now,
          isOverdue: isIsoOverdue(c.deadline, nextStatus),
          statusHistory: [
            ...c.statusHistory,
            {
              id: uid('SU'),
              complaintId,
              fromStatus: c.status,
              toStatus: nextStatus,
              actorId: user?.id ?? 'off-01',
              actorName: user?.fullName ?? 'Officer',
              actorRole: user?.role ?? 'officer',
              message: note,
              internalOnly,
              createdAt: now,
            },
          ],
        };
      });

      const notifications = !internalOnly
        ? [
            createNotification({
              recipientRole: 'citizen',
              recipientId: comp.citizenId,
              title: `Status updated: ${nextStatus.replace(/_/g, ' ')}`,
              message: `${complaintId}: ${note}`,
              category: 'status',
              linkTo: `/citizen/track/${complaintId}`,
              relatedId: complaintId,
            }),
            ...s.notifications,
          ]
        : s.notifications;

      persist({
        complaints,
        notifications,
        auditLogs: pushAudit(s, 'STATUS_UPDATED', 'complaint', complaintId, `Status ${comp.status} -> ${nextStatus}: ${note}`),
      });
    },

    submitResolutionEvidence: ({ complaintId, notes, attachments, checklist }) => {
      const s = get();
      const user = s.getCurrentUser();
      const comp = s.complaints.find((c) => c.id === complaintId);
      const now = new Date().toISOString();
      const evId = uid('EV');

      // Genuine browser-side duplicate fingerprint check against ALL existing evidence
      const existingByFp = new Map<string, EvidenceRecord>();
      for (const existing of s.evidence) {
        if (existing.type === 'officer_after') {
          for (const att of existing.attachments) {
            if (att.fingerprint) existingByFp.set(att.fingerprint, existing);
          }
        }
      }

      let duplicateOfId: string | undefined;
      for (const att of attachments) {
        const hit = existingByFp.get(att.fingerprint);
        if (hit && hit.complaintId !== complaintId) {
          duplicateOfId = hit.id;
          break;
        }
      }

      const ev: EvidenceRecord = {
        id: evId,
        complaintId,
        type: 'officer_after',
        attachments,
        notes,
        checklist,
        submittedById: user?.id ?? 'off-01',
        submittedByName: user?.fullName ?? 'Officer',
        submittedAt: now,
        verificationChecks: {
          hasDuplicateFingerprint: Boolean(duplicateOfId),
          duplicateOfId,
          missingEvidence: attachments.length === 0,
          timestampWarning:
            attachments.some((a) => Math.abs(Date.now() - new Date(a.capturedAt).getTime()) > 7 * 86400000)
              ? 'Selected image file date is more than 7 days old.'
              : undefined,
          simulatedVisualNote: duplicateOfId
            ? `Warning: File fingerprint matches previous evidence ${duplicateOfId}. Upload a fresh repair photo.`
            : 'Browser-side fingerprint check passed: unique image file. Ready for citizen verification.',
        },
      };

      const complaints = s.complaints.map((c) => {
        if (c.id !== complaintId) return c;
        return {
          ...c,
          status: 'AWAITING_VERIFICATION' as const,
          evidenceIds: [...c.evidenceIds, evId],
          updatedAt: now,
          statusHistory: [
            ...c.statusHistory,
            {
              id: uid('SU'),
              complaintId,
              fromStatus: c.status,
              toStatus: 'AWAITING_VERIFICATION' as const,
              actorId: user?.id ?? 'off-01',
              actorName: user?.fullName ?? 'Officer',
              actorRole: 'officer' as const,
              message: `Officer submitted resolution evidence for citizen verification. ${notes}`,
              createdAt: now,
            },
          ],
        };
      });

      const newNotifs: NotificationItem[] = [];
      if (comp) {
        newNotifs.push(
          createNotification({
            recipientRole: 'citizen',
            recipientId: comp.citizenId,
            title: 'Please verify repair completion',
            message: `After-repair photos were uploaded for ${complaintId}. Tap Solved or Not Solved.`,
            category: 'verification',
            linkTo: `/citizen/verify/${complaintId}`,
            relatedId: complaintId,
          }),
        );
      }
      if (duplicateOfId) {
        newNotifs.push(
          createNotification({
            recipientRole: 'admin',
            recipientId: 'all_admins',
            title: 'Reused evidence image flagged',
            message: `${complaintId} evidence matches file hash from ${duplicateOfId}.`,
            category: 'escalation',
            linkTo: '/admin/verification',
            relatedId: complaintId,
          }),
        );
      }

      persist({
        evidence: [ev, ...s.evidence],
        complaints,
        notifications: [...newNotifs, ...s.notifications],
        auditLogs: pushAudit(
          s,
          duplicateOfId ? 'EVIDENCE_FLAGGED_DUPLICATE' : 'EVIDENCE_SUBMITTED',
          'evidence',
          evId,
          `Submitted resolution evidence for ${complaintId}${duplicateOfId ? ` (duplicate fingerprint of ${duplicateOfId})` : ''}.`,
        ),
      });
      return ev;
    },

    reviewAISuggestion: (complaintId, accepted, overrideReason, newCategory, newPriority) => {
      const s = get();
      const user = s.getCurrentUser();
      const now = new Date().toISOString();
      const complaints = s.complaints.map((c) => {
        if (c.id !== complaintId) return c;
        return {
          ...c,
          category: newCategory ?? c.category,
          priority: newPriority ?? c.priority,
          updatedAt: now,
          aiAnalysis: {
            ...c.aiAnalysis,
            reviewedByOfficer: {
              officerId: user?.id ?? 'off-01',
              accepted,
              overrideReason,
              reviewedAt: now,
            },
          },
        };
      });
      persist({
        complaints,
        auditLogs: pushAudit(
          s,
          accepted ? 'AI_RECOMMENDATION_ACCEPTED' : 'AI_RECOMMENDATION_OVERRIDDEN',
          'complaint',
          complaintId,
          accepted ? `Accepted demo AI suggestion for ${complaintId}.` : `Overrode AI suggestion for ${complaintId}: ${overrideReason}`,
        ),
      });
    },

    requestTransfer: (complaintId, toDepartmentId, reason) => {
      const s = get();
      const user = s.getCurrentUser();
      const comp = s.complaints.find((c) => c.id === complaintId);
      if (!comp) return;
      const now = new Date().toISOString();
      const complaints = s.complaints.map((c) =>
        c.id === complaintId
          ? {
              ...c,
              transferRequest: {
                fromDepartmentId: c.departmentId,
                toDepartmentId,
                reason,
                requestedByOfficerId: user?.id ?? 'off-01',
                requestedAt: now,
                status: 'pending' as const,
              },
              updatedAt: now,
            }
          : c,
      );
      const esc: EscalationRecord = {
        id: uid('ESC'),
        complaintId,
        departmentId: comp.departmentId,
        officerId: user?.id,
        reason: 'transfer_request',
        level: 'L2_DEPT_HEAD',
        status: 'open',
        message: `Transfer requested to ${s.departments.find((d) => d.id === toDepartmentId)?.name ?? toDepartmentId}: ${reason}`,
        createdAt: now,
        updatedAt: now,
      };
      persist({
        complaints,
        escalations: [esc, ...s.escalations],
        notifications: [
          createNotification({
            recipientRole: 'admin',
            recipientId: 'all_admins',
            title: 'Department transfer requested',
            message: `${complaintId}: ${reason}`,
            category: 'collaboration',
            linkTo: '/admin/escalations',
            relatedId: complaintId,
          }),
          ...s.notifications,
        ],
        auditLogs: pushAudit(s, 'TRANSFER_REQUESTED', 'complaint', complaintId, `Requested transfer to ${toDepartmentId}: ${reason}`),
      });
    },

    createDepartmentTask: (input) => {
      const s = get();
      const now = new Date().toISOString();
      const task: DepartmentTask = {
        id: uid('TSK'),
        ...input,
        status: 'PENDING',
        progressNotes: [],
        evidenceIds: [],
        createdAt: now,
        updatedAt: now,
      };
      const complaints = s.complaints.map((c) =>
        c.id === input.complaintId
          ? { ...c, taskIds: [...c.taskIds, task.id], updatedAt: now }
          : c,
      );
      const deptName = s.departments.find((d) => d.id === input.departmentId)?.name ?? input.departmentId;
      const notifications = input.assignedOfficerId
        ? [
            createNotification({
              recipientRole: 'officer',
              recipientId: input.assignedOfficerId,
              title: 'Multi-department task assigned',
              message: `${task.title} for ${input.complaintId} (${deptName}).`,
              category: 'collaboration',
              linkTo: '/officer/tasks',
              relatedId: input.complaintId,
            }),
            ...s.notifications,
          ]
        : s.notifications;
      persist({
        tasks: [task, ...s.tasks],
        complaints,
        notifications,
        auditLogs: pushAudit(s, 'TASK_CREATED', 'task', task.id, `Created ${deptName} task on ${input.complaintId}: ${input.title}`),
      });
      return task;
    },

    updateTaskStatus: (taskId, status, note) => {
      const s = get();
      const now = new Date().toISOString();
      const tasks = s.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status,
              progressNotes: note ? [...t.progressNotes, `${new Date().toLocaleDateString('en-IN')}: ${note}`] : t.progressNotes,
              completedAt: status === 'COMPLETED' ? now : t.completedAt,
              updatedAt: now,
            }
          : t,
      );
      persist({
        tasks,
        auditLogs: pushAudit(s, 'TASK_UPDATED', 'task', taskId, `Task status changed to ${status}${note ? ` — ${note}` : ''}`),
      });
    },

    acknowledgeEscalation: (escalationId, note) => {
      const s = get();
      const now = new Date().toISOString();
      const escalations = s.escalations.map((e) =>
        e.id === escalationId
          ? {
              ...e,
              status: note ? ('resolved' as const) : ('acknowledged' as const),
              supervisorNote: note ?? e.supervisorNote,
              updatedAt: now,
            }
          : e,
      );
      persist({
        escalations,
        auditLogs: pushAudit(s, 'ESCALATION_UPDATED', 'escalation', escalationId, note ? `Resolved escalation: ${note}` : 'Acknowledged escalation.'),
      });
    },

    assignComplaint: (complaintId, departmentId, officerId, note) => {
      const s = get();
      const user = s.getCurrentUser();
      const now = new Date().toISOString();
      const dept = s.departments.find((d) => d.id === departmentId);
      const off = s.officers.find((o) => o.id === officerId);
      const complaints = s.complaints.map((c) => {
        if (c.id !== complaintId) return c;
        return {
          ...c,
          departmentId,
          assignedOfficerId: officerId ?? c.assignedOfficerId,
          status: c.status === 'SUBMITTED' ? ('ASSIGNED' as const) : c.status,
          updatedAt: now,
          statusHistory: [
            ...c.statusHistory,
            {
              id: uid('SU'),
              complaintId,
              fromStatus: c.status,
              toStatus: c.status === 'SUBMITTED' ? ('ASSIGNED' as const) : c.status,
              actorId: user?.id ?? 'adm-01',
              actorName: user?.fullName ?? 'Admin',
              actorRole: 'admin' as const,
              message: note || `Assigned to ${dept?.name ?? departmentId}${off ? ` (${off.fullName})` : ''}.`,
              createdAt: now,
            },
          ],
        };
      });
      const notifications = officerId
        ? [
            createNotification({
              recipientRole: 'officer',
              recipientId: officerId,
              title: 'Admin assigned complaint',
              message: `${complaintId} assigned to you (${dept?.name ?? ''}).`,
              category: 'assignment',
              linkTo: `/officer/complaints/${complaintId}`,
              relatedId: complaintId,
            }),
            ...s.notifications,
          ]
        : s.notifications;
      persist({
        complaints,
        notifications,
        auditLogs: pushAudit(s, 'COMPLAINT_REASSIGNED', 'complaint', complaintId, `Assigned to ${dept?.name ?? departmentId} / ${off?.fullName ?? 'unassigned'}.`),
      });
    },

    updateComplaintPriority: (complaintId, priority, note) => {
      const s = get();
      const user = s.getCurrentUser();
      const now = new Date().toISOString();
      const complaints = s.complaints.map((c) =>
        c.id === complaintId
          ? {
              ...c,
              priority,
              updatedAt: now,
              statusHistory: [
                ...c.statusHistory,
                {
                  id: uid('SU'),
                  complaintId,
                  fromStatus: c.status,
                  toStatus: c.status,
                  actorId: user?.id ?? 'adm-01',
                  actorName: user?.fullName ?? 'Admin',
                  actorRole: 'admin' as const,
                  message: `Priority updated to ${priority}. ${note}`,
                  createdAt: now,
                },
              ],
            }
          : c,
      );
      persist({
        complaints,
        auditLogs: pushAudit(s, 'PRIORITY_CHANGED', 'complaint', complaintId, `Priority set to ${priority}: ${note}`),
      });
    },

    reviewTransferRequest: (complaintId, approve) => {
      const s = get();
      const comp = s.complaints.find((c) => c.id === complaintId);
      if (!comp?.transferRequest) return;
      const now = new Date().toISOString();
      const targetDeptId = comp.transferRequest.toDepartmentId;
      const newOfficer = s.officers.find((o) => o.active && o.departmentId === targetDeptId);
      const complaints = s.complaints.map((c) =>
        c.id === complaintId
          ? {
              ...c,
              departmentId: approve ? targetDeptId : c.departmentId,
              assignedOfficerId: approve ? newOfficer?.id ?? c.assignedOfficerId : c.assignedOfficerId,
              transferRequest: { ...c.transferRequest!, status: approve ? ('approved' as const) : ('rejected' as const) },
              updatedAt: now,
            }
          : c,
      );
      persist({
        complaints,
        auditLogs: pushAudit(
          s,
          approve ? 'TRANSFER_APPROVED' : 'TRANSFER_REJECTED',
          'complaint',
          complaintId,
          `Transfer to ${targetDeptId} ${approve ? 'approved' : 'rejected'}.`,
        ),
      });
    },

    mergeIntoIncident: (complaintId, incidentId) => {
      const s = get();
      const now = new Date().toISOString();
      const complaints = s.complaints.map((c) => (c.id === complaintId ? { ...c, incidentId, updatedAt: now } : c));
      const incidents = s.incidents.map((inc) =>
        inc.id === incidentId
          ? {
              ...inc,
              linkedComplaintIds: inc.linkedComplaintIds.includes(complaintId)
                ? inc.linkedComplaintIds
                : [...inc.linkedComplaintIds, complaintId],
              updatedAt: now,
            }
          : inc,
      );
      const comp = s.complaints.find((c) => c.id === complaintId);
      const notifications = comp
        ? [
            createNotification({
              recipientRole: 'citizen',
              recipientId: comp.citizenId,
              title: 'Linked to community incident',
              message: `Your complaint ${complaintId} was grouped with ${incidentId}. Your original ID remains active.`,
              category: 'status',
              linkTo: `/citizen/track/${complaintId}`,
              relatedId: complaintId,
            }),
            ...s.notifications,
          ]
        : s.notifications;
      persist({
        complaints,
        incidents,
        notifications,
        auditLogs: pushAudit(s, 'COMPLAINT_MERGED', 'incident', incidentId, `Linked ${complaintId} into master incident ${incidentId} (original report preserved).`),
      });
    },

    separateFromIncident: (complaintId) => {
      const s = get();
      const comp = s.complaints.find((c) => c.id === complaintId);
      if (!comp?.incidentId) return;
      const incId = comp.incidentId;
      const now = new Date().toISOString();
      const complaints = s.complaints.map((c) =>
        c.id === complaintId ? { ...c, incidentId: undefined, isPrimaryForIncident: false, updatedAt: now } : c,
      );
      const incidents = s.incidents.map((inc) =>
        inc.id === incId
          ? { ...inc, linkedComplaintIds: inc.linkedComplaintIds.filter((x) => x !== complaintId), updatedAt: now }
          : inc,
      );
      persist({
        complaints,
        incidents,
        auditLogs: pushAudit(s, 'COMPLAINT_SEPARATED', 'incident', incId, `Separated ${complaintId} from master incident ${incId}.`),
      });
    },

    createMasterIncident: (complaintId, title) => {
      const s = get();
      const comp = s.complaints.find((c) => c.id === complaintId)!;
      const now = new Date().toISOString();
      const inc: MasterIncident = {
        id: `INC-${s.nextComplaintNumber}`,
        title,
        category: comp.category,
        location: comp.location,
        priority: comp.priority,
        status: comp.status,
        primaryComplaintId: complaintId,
        linkedComplaintIds: [complaintId],
        assignedDepartmentIds: [comp.departmentId],
        isRecurringPattern: false,
        previousClosureCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      persist({
        incidents: [inc, ...s.incidents],
        complaints: s.complaints.map((c) => (c.id === complaintId ? { ...c, incidentId: inc.id, isPrimaryForIncident: true } : c)),
        nextComplaintNumber: s.nextComplaintNumber + 1,
        auditLogs: pushAudit(s, 'INCIDENT_CREATED', 'incident', inc.id, `Created master incident from ${complaintId}.`),
      });
      return inc;
    },

    flagOrApproveEvidence: (evidenceId, action, note) => {
      const s = get();
      const ev = s.evidence.find((e) => e.id === evidenceId);
      if (!ev) return;
      const now = new Date().toISOString();
      const evidence = s.evidence.map((e) =>
        e.id === evidenceId
          ? {
              ...e,
              verificationChecks: {
                ...e.verificationChecks,
                flaggedByAdmin: action !== 'clear_flag',
                adminReviewNote: note,
              },
            }
          : e,
      );
      const nextStatus: ComplaintStatus | null =
        action === 'return_dept' ? 'IN_PROGRESS' : action === 'escalate' ? 'ESCALATED' : null;
      const complaints = nextStatus
        ? s.complaints.map((c) =>
            c.id === ev.complaintId
              ? {
                  ...c,
                  status: nextStatus,
                  updatedAt: now,
                  statusHistory: [
                    ...c.statusHistory,
                    {
                      id: uid('SU'),
                      complaintId: c.id,
                      fromStatus: c.status,
                      toStatus: nextStatus,
                      actorId: s.getCurrentUser()?.id ?? 'adm-01',
                      actorName: s.getCurrentUser()?.fullName ?? 'Admin',
                      actorRole: 'admin' as const,
                      message: `Admin evidence review (${action.replace('_', ' ')}): ${note}`,
                      createdAt: now,
                    },
                  ],
                }
              : c,
          )
        : s.complaints;
      persist({
        evidence,
        complaints,
        auditLogs: pushAudit(s, `EVIDENCE_${action.toUpperCase()}`, 'evidence', evidenceId, `${ev.complaintId}: ${note}`),
      });
    },

    addDepartment: (dept) => {
      const s = get();
      const created: Department = { ...dept, id: uid('dept') };
      persist({
        departments: [...s.departments, created],
        auditLogs: pushAudit(s, 'DEPARTMENT_CREATED', 'department', created.id, `Added department ${created.name}.`),
      });
      return created;
    },

    updateDepartment: (id, partial) => {
      const s = get();
      persist({
        departments: s.departments.map((d) => (d.id === id ? { ...d, ...partial } : d)),
        auditLogs: pushAudit(s, 'DEPARTMENT_UPDATED', 'department', id, `Updated department settings (${Object.keys(partial).join(', ')}).`),
      });
    },

    deleteDepartment: (id) => {
      const s = get();
      const target = s.departments.find((d) => d.id === id);
      if (!target) return;
      persist({
        departments: s.departments.filter((d) => d.id !== id),
        auditLogs: pushAudit(s, 'DEPARTMENT_DELETED', 'department', id, `Deleted department ${target.name} (${target.code}).`),
      });
    },

    addOfficer: (officer) => {
      const s = get();
      const created: OfficerUser = {
        ...officer,
        id: uid('off'),
        role: 'officer',
        createdAt: new Date().toISOString(),
      };
      persist({
        officers: [...s.officers, created],
        auditLogs: pushAudit(s, 'OFFICER_CREATED', 'officer', created.id, `Added demo officer ${created.fullName}.`),
      });
      return created;
    },

    updateOfficer: (id, partial) => {
      const s = get();
      persist({
        officers: s.officers.map((o) => (o.id === id ? { ...o, ...partial } : o)),
        auditLogs: pushAudit(s, 'OFFICER_UPDATED', 'officer', id, `Updated officer profile (${Object.keys(partial).join(', ')}).`),
      });
    },

    updateAdminProfile: (id, partial) => {
      const s = get();
      persist({
        admins: s.admins.map((a) => (a.id === id ? { ...a, ...partial } : a)),
        auditLogs: pushAudit(s, 'ADMIN_UPDATED', 'auth', id, `Updated admin profile (${Object.keys(partial).join(', ')}).`),
      });
    },

    updatePreventiveStatus: (id, status) => {
      const s = get();
      const preventiveStatuses = { ...s.preventiveStatuses, [id]: status };
      persist({
        preventiveStatuses,
        auditLogs: pushAudit(s, 'PREVENTIVE_TASK_STATUS', 'settings', id, `Set preventive recommendation ${id} to ${status}.`),
      });
    },

    updateSystemSettings: (partial) => {
      const s = get();
      const settings = { ...s.settings, ...partial };
      persist({
        settings,
        auditLogs: pushAudit(s, 'SETTINGS_UPDATED', 'settings', 'SYSTEM', `Updated system settings: ${Object.keys(partial).join(', ')}.`),
      });
    },

    markNotificationRead: (id) => {
      const s = get();
      persist({ notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) });
    },

    markAllNotificationsRead: (role, userId) => {
      const s = get();
      persist({
        notifications: s.notifications.map((n) =>
          n.recipientRole === role && (n.recipientId === userId || n.recipientId === 'all_admins')
            ? { ...n, read: true }
            : n,
        ),
      });
    },

    resetDemoData: () => {
      const fresh = buildInitialSharedState();
      saveSharedState(fresh);
      notifyTabs();
      set({ ...fresh, reportBuffer: { ...EMPTY_REPORT_BUFFER } });
    },
  };
});

/** Convenience hook for live preventive recommendations computed from current store complaints */
export function usePreventiveRecommendations() {
  const complaints = useAppStore((s) => s.complaints);
  const preventiveStatuses = useAppStore((s) => s.preventiveStatuses);
  return computePreventiveRecommendations(complaints, preventiveStatuses);
}
