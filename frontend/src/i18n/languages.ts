import type { LanguageMeta, SupportedLanguageCode } from '@/types';

export const SUPPORTED_LANGUAGES: LanguageMeta[] = [
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', speechLang: 'te-IN', dir: 'ltr', priority: true, verifiedLevel: 'complete' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', speechLang: 'hi-IN', dir: 'ltr', priority: true, verifiedLevel: 'complete' },
  { code: 'en', name: 'English', nativeName: 'English', speechLang: 'en-IN', dir: 'ltr', priority: true, verifiedLevel: 'complete' },
];

export const LANGUAGE_MAP: Record<SupportedLanguageCode, LanguageMeta> = {
  te: SUPPORTED_LANGUAGES[0],
  hi: SUPPORTED_LANGUAGES[1],
  en: SUPPORTED_LANGUAGES[2],
};

export function normalizeLanguageCode(code: string | undefined | null): SupportedLanguageCode {
  if (code === 'te' || code === 'hi' || code === 'en') return code;
  return 'en';
}
