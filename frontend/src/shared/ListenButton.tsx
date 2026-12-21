import { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '@/store/useAppStore';
import { speakText, stopSpeaking } from '@/accessibility/speech';
import type { SupportedLanguageCode } from '@/types';
import { cn } from '@/utils/cn';

interface ListenButtonProps {
  text: string;
  lang?: SupportedLanguageCode;
  label?: string;
  compact?: boolean;
  className?: string;
}

export function ListenButton({ text, lang, label, compact = false, className }: ListenButtonProps) {
  const { t } = useTranslation();
  const appLang = useAppStore((s) => s.language);
  const speechRate = useAppStore((s) => s.accessibility.speechRate);
  const [speaking, setSpeaking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (speaking) stopSpeaking();
    };
  }, [speaking]);

  const handleToggle = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    setNotice(null);
    const result = speakText(text, lang ?? appLang, {
      rate: speechRate,
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
    });
    if (!result.supported) {
      setNotice(result.message ?? 'Voice readout unavailable.');
      setSpeaking(false);
    } else if (result.usedFallbackVoice && result.message) {
      setNotice(result.message);
      setTimeout(() => setNotice(null), 5000);
    }
  };

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={handleToggle}
        aria-label={speaking ? t('nav.stop', 'Stop') : label ?? t('nav.listen', 'Listen')}
        className={cn(
          'inline-flex items-center justify-center gap-2 rounded-xl border border-[#176B43]/25 bg-[#E8F5ED] font-semibold text-[#0E4F32] transition hover:bg-[#d5ecdf] focus-visible:outline-none',
          compact ? 'h-10 px-3 text-sm' : 'min-h-[44px] px-4 py-2 text-sm',
          speaking && 'bg-[#176B43] text-white hover:bg-[#0E4F32]',
          className,
        )}
      >
        {speaking ? <VolumeX className="h-4 w-4 shrink-0" /> : <Volume2 className="h-4 w-4 shrink-0" />}
        <span>{speaking ? t('nav.stop', 'Stop') : label ?? t('nav.listen', 'Listen')}</span>
      </button>
      {notice && (
        <span role="status" className="max-w-xs text-[11px] leading-snug text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1">
          {notice}
        </span>
      )}
    </div>
  );
}
