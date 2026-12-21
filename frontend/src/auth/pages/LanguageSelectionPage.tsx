import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Check, Volume2 } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '@/i18n/languages';
import { switchAppLanguage } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';
import { speakText } from '@/accessibility/speech';
import { BrandLogo } from '@/shared/BrandLogo';
import type { SupportedLanguageCode } from '@/types';
import { cn } from '@/utils/cn';

export function LanguageSelectionPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const currentLang = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const currentUser = useAppStore((s) => s.getCurrentUser());

  const [selected, setSelected] = useState<SupportedLanguageCode>(currentLang);

  const handleSelect = async (code: SupportedLanguageCode) => {
    setSelected(code);
    await switchAppLanguage(code);
    setLanguage(code, false);
  };

  const handleSpeakName = (e: React.MouseEvent, code: SupportedLanguageCode, nativeName: string, englishName: string) => {
    e.stopPropagation();
    speakText(`${nativeName}. ${englishName}`, code);
  };

  const handleContinue = async () => {
    await switchAppLanguage(selected);
    setLanguage(selected, true);
    if (currentUser?.role === 'citizen') navigate('/citizen');
    else if (currentUser?.role === 'officer') navigate('/officer');
    else if (currentUser?.role === 'admin') navigate('/admin');
    else navigate('/login');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FCFBFC]">
      <header className="border-b border-[#E2E8F0] bg-white">
        <div className="flex w-full items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <BrandLogo subtitle={t('app.portalLabel', 'Citizen Portal')} />
          <button
            type="button"
            onClick={() => speakText('Choose your language. Telugu, Hindi, or English.', selected)}
            aria-label={t('language.pronounce', 'Hear instructions')}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F5ED] text-[#176B43] hover:bg-[#d5ecdf]"
          >
            <Volume2 className="h-5 w-5" />
          </button>
        </div>
      </header>

      <main className="flex w-full flex-1 flex-col items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-3xl rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-card sm:p-10">
          <div className="flex flex-col items-center text-center">
            <button
              type="button"
              onClick={() => speakText('Choose your language. మీ భాషను ఎంచుకోండి. अपनी भाषा चुनें.', selected)}
              className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#E8F5ED] text-[#176B43] transition hover:bg-[#d5ecdf]"
              aria-label={t('language.pronounce', 'Listen')}
            >
              <Volume2 className="h-8 w-8" />
            </button>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#172033] sm:text-3xl">
              {t('language.title', 'Choose Your Language')}
            </h1>
            <p className="mt-1.5 text-base font-medium text-[#176B43]">
              తెలుగు · हिन्दी · English
            </p>
            <p className="mt-1 text-sm text-[#64748B]">
              {t('language.subtitle', 'Select Telugu, Hindi, or English to continue. You can change it anytime.')}
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {SUPPORTED_LANGUAGES.map((lang) => {
              const active = selected === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => handleSelect(lang.code)}
                  aria-pressed={active}
                  className={cn(
                    'flex min-h-[88px] items-center justify-between gap-3 rounded-2xl border-2 px-5 py-4 text-left transition',
                    active
                      ? 'border-[#176B43] bg-[#E8F5ED] shadow-sm'
                      : 'border-[#E2E8F0] bg-white hover:border-[#176B43]/50 hover:bg-[#F7F9F8]',
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={cn(
                        'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2',
                        active ? 'border-[#176B43] bg-[#176B43] text-white' : 'border-[#CBD5E1] bg-white',
                      )}
                    >
                      {active && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xl font-bold text-[#172033]">{lang.nativeName}</div>
                      <div className="text-xs font-medium text-[#64748B]">{lang.name}</div>
                    </div>
                  </div>
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => handleSpeakName(e, lang.code, lang.nativeName, lang.name)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        speakText(`${lang.nativeName}. ${lang.name}`, lang.code);
                      }
                    }}
                    aria-label={`Pronounce ${lang.name}`}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#176B43]/20 bg-white text-[#176B43]"
                  >
                    <Volume2 className="h-4 w-4" />
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={handleContinue}
              className="inline-flex min-h-[54px] w-full max-w-xs items-center justify-center gap-2 rounded-2xl bg-[#176B43] px-8 py-3.5 text-lg font-bold text-white shadow-sm transition hover:bg-[#0E4F32]"
            >
              <span>{t('language.continue', 'Continue')}</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
