import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import type { SupportedLanguageCode } from '@/types';
import { LANGUAGE_MAP, normalizeLanguageCode } from './languages';

const loaded = new Set<string>();

export async function loadLocaleBundle(code: SupportedLanguageCode): Promise<void> {
  const safe = normalizeLanguageCode(code);
  if (loaded.has(safe)) return;
  try {
    const res = await fetch(`/locales/${safe}.json`);
    if (!res.ok) return;
    const data = (await res.json()) as Record<string, unknown>;
    i18n.addResourceBundle(safe, 'translation', data, true, true);
    loaded.add(safe);
  } catch {
    // Graceful fallback to English bundle
  }
}

export function applyDocumentLanguage(code: SupportedLanguageCode): void {
  const safe = normalizeLanguageCode(code);
  const meta = LANGUAGE_MAP[safe];
  document.documentElement.lang = meta.code;
  document.documentElement.dir = meta.dir;
}

export async function initI18n(initialLang: string = 'en'): Promise<void> {
  const safe = normalizeLanguageCode(initialLang);
  let enBundle: Record<string, unknown> = {};
  try {
    const res = await fetch('/locales/en.json');
    if (res.ok) enBundle = (await res.json()) as Record<string, unknown>;
  } catch {
    // inline minimal fallback below
  }

  await i18n.use(initReactI18next).init({
    lng: safe,
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
    resources: {
      en: { translation: enBundle },
    },
    returnNull: false,
    returnEmptyString: false,
  });
  loaded.add('en');

  if (safe !== 'en') {
    await loadLocaleBundle(safe);
    await i18n.changeLanguage(safe);
  }
  applyDocumentLanguage(safe);
}

export async function switchAppLanguage(code: SupportedLanguageCode): Promise<void> {
  const safe = normalizeLanguageCode(code);
  await loadLocaleBundle(safe);
  await i18n.changeLanguage(safe);
  applyDocumentLanguage(safe);
}

export default i18n;
