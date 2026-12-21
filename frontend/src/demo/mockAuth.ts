import type { AppUser, CitizenUser, DemoSession, SupportedLanguageCode } from '@/types';
import { DEMO_OTP } from './users';
import { uid } from '@/utils/cn';

export const SESSION_STORAGE_KEY = 'janaseva_tab_session_v1';
const TAB_ID_KEY = 'janaseva_tab_id_v1';

export function getTabId(): string {
  try {
    let id = sessionStorage.getItem(TAB_ID_KEY);
    if (!id) {
      id = uid('TAB');
      sessionStorage.setItem(TAB_ID_KEY, id);
    }
    return id;
  } catch {
    return 'TAB-MEM';
  }
}

export function readTabSession(): DemoSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DemoSession;
  } catch {
    return null;
  }
}

export function saveTabSession(user: AppUser): DemoSession {
  const session: DemoSession = {
    userId: user.id,
    role: user.role,
    loggedInAt: new Date().toISOString(),
    tabId: getTabId(),
  };
  try {
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // ignore storage errors
  }
  return session;
}

export function clearTabSession(): void {
  try {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function verifyDemoOtp(code: string): boolean {
  return code.trim() === DEMO_OTP;
}

export function createDemoCitizen(input: {
  fullName: string;
  mobile: string;
  language: SupportedLanguageCode;
  state: string;
  district: string;
  mandal: string;
  villageOrCity: string;
  avatarUrl?: string;
}): CitizenUser {
  return {
    id: uid('cit'),
    role: 'citizen',
    fullName: input.fullName.trim(),
    mobile: input.mobile.replace(/\D/g, ''),
    language: input.language,
    state: input.state,
    district: input.district,
    mandal: input.mandal,
    villageOrCity: input.villageOrCity.trim(),
    avatarUrl: input.avatarUrl,
    active: true,
    createdAt: new Date().toISOString(),
  };
}
