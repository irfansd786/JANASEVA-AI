import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  Check,
  Copy,
  MessageCircle,
  Mic,
  MicOff,
  Minus,
  Navigation,
  RefreshCw,
  RotateCcw,
  Send,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { askJanasevaAssistant, type AssistantChatMessage } from '@/citizen/ai/ragAssistant';
import {
  dispatchOpenNotifications,
  resolveNavigationIntent,
} from '@/citizen/ai/navigationIntent';
import { LANGUAGE_MAP } from '@/i18n/languages';
import { switchAppLanguage } from '@/i18n';
import { isSpeechSynthesisSupported, primeSpeechSynthesis, speakText, stopSpeaking } from '@/accessibility/speech';
import { cn } from '@/utils/cn';
import type { SupportedLanguageCode } from '@/types';

function DecorativeDivider() {
  return (
    <div
      aria-hidden="true"
      className="h-[6px] w-full shrink-0"
      style={{
        backgroundImage:
          'radial-gradient(circle, #3B9B6D 1.6px, transparent 1.7px), radial-gradient(circle, #9AD1B5 1px, transparent 1.1px)',
        backgroundSize: '20px 6px, 20px 6px',
        backgroundPosition: '0 2px, 10px 3px',
        backgroundRepeat: 'repeat-x',
      }}
    />
  );
}

function NamasteIllustration() {
  return (
    <div className="flex items-center justify-center gap-6" aria-hidden="true">
      {/* Left leaf motif */}
      <svg width="16" height="44" viewBox="0 0 20 58" fill="none">
        <circle cx="10" cy="4" r="2" fill="#2A8A5C" />
        <circle cx="10" cy="11" r="1.3" fill="#2A8A5C" />
        <path
          d="M10 17C14 25 14 39 10 47C6 39 6 25 10 17Z"
          stroke="#2A8A5C"
          strokeWidth="1.4"
          fill="#D4EFE0"
          fillOpacity="0.8"
        />
        <line x1="10" y1="20" x2="10" y2="44" stroke="#2A8A5C" strokeWidth="1" />
        <circle cx="10" cy="53" r="1.8" fill="#2A8A5C" />
      </svg>

      {/* Center namaste illustration */}
      <svg width="52" height="56" viewBox="0 0 68 72" fill="none">
        {/* Dupatta / veil outer contour */}
        <path
          d="M21 26C19 14 24 6 34 6C44 6 49 14 47 26L50 56C47 62 21 62 18 56L21 26Z"
          stroke="#176B43"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="#D9F1E4"
          fillOpacity="0.55"
        />
        {/* Face contour */}
        <path
          d="M26 23C26 17 29.5 13 34 13C38.5 13 42 17 42 23C42 29.5 38.5 34.5 34 34.5C29.5 34.5 26 29.5 26 23Z"
          stroke="#176B43"
          strokeWidth="1.6"
          fill="#F4FBF7"
        />
        {/* Hair parting & hairline */}
        <path d="M26.5 21C29 17.5 32 16 34 14.5C36 16 39 17.5 41.5 21" stroke="#176B43" strokeWidth="1.5" strokeLinecap="round" />
        {/* Bindi */}
        <circle cx="34" cy="20" r="1.5" fill="#0E4F32" />
        {/* Closed gentle eyes */}
        <path d="M29 24.5C30 25.7 31.3 25.7 32.3 24.5" stroke="#176B43" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M35.7 24.5C36.7 25.7 38 25.7 39 24.5" stroke="#176B43" strokeWidth="1.4" strokeLinecap="round" />
        {/* Earrings */}
        <circle cx="24.2" cy="30" r="1.5" stroke="#176B43" strokeWidth="1.2" />
        <circle cx="43.8" cy="30" r="1.5" stroke="#176B43" strokeWidth="1.2" />
        {/* Shoulders */}
        <path
          d="M17 58C18 46 23 41 34 41C45 41 50 46 51 58"
          stroke="#176B43"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        {/* Folded Namaste hands */}
        <path
          d="M34 31L29.5 46C28.8 48.2 30.2 50 32.2 50H34V31Z"
          stroke="#176B43"
          strokeWidth="1.6"
          strokeLinejoin="round"
          fill="#F4FBF7"
        />
        <path
          d="M34 31L38.5 46C39.2 48.2 37.8 50 35.8 50H34V31Z"
          stroke="#176B43"
          strokeWidth="1.6"
          strokeLinejoin="round"
          fill="#F4FBF7"
        />
        {/* Bangles */}
        <path d="M25.5 52C27.5 52.8 30 53 31.5 52.4" stroke="#176B43" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M42.5 52C40.5 52.8 38 53 36.5 52.4" stroke="#176B43" strokeWidth="1.4" strokeLinecap="round" />
      </svg>

      {/* Right leaf motif */}
      <svg width="16" height="44" viewBox="0 0 20 58" fill="none">
        <circle cx="10" cy="4" r="2" fill="#2A8A5C" />
        <circle cx="10" cy="11" r="1.3" fill="#2A8A5C" />
        <path
          d="M10 17C14 25 14 39 10 47C6 39 6 25 10 17Z"
          stroke="#2A8A5C"
          strokeWidth="1.4"
          fill="#D4EFE0"
          fillOpacity="0.8"
        />
        <line x1="10" y1="20" x2="10" y2="44" stroke="#2A8A5C" strokeWidth="1" />
        <circle cx="10" cy="53" r="1.8" fill="#2A8A5C" />
      </svg>
    </div>
  );
}

function WaveAccent({ className }: { className?: string }) {
  return (
    <svg width="38" height="12" viewBox="0 0 38 12" fill="none" className={className} aria-hidden="true">
      <path
        d="M2 7C6.5 2 11 11 16 6C21 1 25.5 10 30.5 5.5C33 3.5 34.5 4.5 36 6"
        stroke="#3B9B6D"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

const THINKING_LABEL: Record<SupportedLanguageCode, string> = {
  en: 'Thinking...',
  te: 'ఆలోచిస్తున్నాను...',
  hi: 'सोच रहा हूँ...',
};

const LISTENING_LABEL: Record<SupportedLanguageCode, string> = {
  en: 'Listening...',
  te: 'వింటున్నాను...',
  hi: 'सुन रहा हूँ...',
};

const QUICK_QUESTIONS: Record<SupportedLanguageCode, string[]> = {
  en: [
    'Open my complaints',
    'Open water supply',
    'How do I submit a complaint?',
    'Open notifications',
  ],
  te: [
    'నా ఫిర్యాదులు తెరవండి',
    'నీటి సరఫరా తెరవండి',
    'ఫిర్యాదు ఎలా నమోదు చేయాలి?',
    'నోటిఫికేషన్లు తెరవండి',
  ],
  hi: [
    'मेरी शिकायतें खोलें',
    'जल आपूर्ति खोलें',
    'शिकायत कैसे दर्ज करें?',
    'सूचनाएँ खोलें',
  ],
};

function createWelcomeMessage(lang: SupportedLanguageCode): AssistantChatMessage {
  const text =
    lang === 'te'
      ? 'నమస్కారం! JANASEVA AI గురించి అడగండి, ఫిర్యాదు స్థితిని తెలుసుకోండి లేదా "నా ఫిర్యాదులు తెరవండి" వంటి వాయిస్ ఆదేశాలు ఇవ్వండి.'
      : lang === 'hi'
        ? 'नमस्ते! JANASEVA AI के बारे में पूछें, शिकायत की स्थिति जानें, या "मेरी शिकायतें खोलें" जैसे वॉयस कमांड बोलें।'
        : 'Hello! Ask me about JANASEVA AI, check complaint status, or say commands like "Open my complaints" or "Open water supply".';
  return {
    id: `init-${lang}`,
    sender: 'assistant',
    text,
    createdAt: new Date().toISOString(),
  };
}

export function HelpChatWidget() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const currentUser = useAppStore((s) => s.getCurrentUser());
  const complaints = useAppStore((s) => s.complaints);
  const myComplaints = complaints.filter((c) => c.citizenId === currentUser?.id);

  const [open, setOpen] = useState(false);
  const [view, setView] = useState<'welcome' | 'chat'>('welcome');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<AssistantChatMessage[]>(() => [createWelcomeMessage(language)]);
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lastQuery, setLastQuery] = useState<string | null>(null);
  const [errorQuery, setErrorQuery] = useState<string | null>(null);

  // Voice & TTS state
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [listening, setListening] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<{ stop: () => void; abort: () => void } | null>(null);
  const inFlightRef = useRef(false);
  const lastSubmittedRef = useRef<{ query: string; ts: number } | null>(null);

  const scrollToBottom = () => {
    requestAnimationFrame(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    });
  };

  useEffect(() => {
    if (open) scrollToBottom();
  }, [open, messages, loading]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    setListening(false);
  }, []);

  const stopAllSpeech = useCallback(() => {
    stopSpeaking();
    setSpeakingMsgId(null);
  }, []);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      stopListening();
      stopAllSpeech();
    };
  }, [stopListening, stopAllSpeech]);

  const playSpeech = useCallback(
    (msgId: string, text: string) => {
      if (!isSpeechSynthesisSupported()) {
        setVoiceNotice(
          language === 'te'
            ? 'ఈ బ్రౌజర్‌లో వాయిస్ రీడౌట్ అందుబాటులో లేదు.'
            : language === 'hi'
              ? 'इस ब्राउज़र में वॉयस रीडआउट उपलब्ध नहीं है।'
              : 'Text-to-speech is not supported in this browser.',
        );
        return;
      }

      // Unlock speech queue inside direct user gesture and pause mic while AI speaks
      primeSpeechSynthesis();
      stopListening();
      setVoiceNotice(null);

      const result = speakText(text, language, {
        onStart: () => setSpeakingMsgId(msgId),
        onEnd: () => setSpeakingMsgId((cur) => (cur === msgId ? null : cur)),
        onError: (msg) => {
          setVoiceNotice(msg);
          setSpeakingMsgId((cur) => (cur === msgId ? null : cur));
        },
      });

      if (!result.supported) {
        setSpeakingMsgId(null);
        setVoiceNotice(result.message ?? 'Voice readout unavailable.');
      } else if (result.usedFallbackVoice && result.message) {
        setVoiceNotice(result.message);
      }
    },
    [language, stopListening],
  );

  const stopOngoing = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    stopAllSpeech();
    setLoading(false);
    inFlightRef.current = false;
  };

  const sendQuery = async (
    raw: string,
    options?: { isRegenerate?: boolean; fromVoice?: boolean },
  ) => {
    const q = raw.trim();
    if (!q || inFlightRef.current || loading) return;

    // Prevent accidental duplicate requests within 800ms
    const now = Date.now();
    if (
      !options?.isRegenerate &&
      lastSubmittedRef.current &&
      lastSubmittedRef.current.query.toLowerCase() === q.toLowerCase() &&
      now - lastSubmittedRef.current.ts < 800
    ) {
      return;
    }
    lastSubmittedRef.current = { query: q, ts: now };

    // Unlock speech queue inside direct user gesture
    primeSpeechSynthesis();

    // Stop any previous speech before starting a new response
    stopAllSpeech();
    setVoiceNotice(null);
    setErrorQuery(null);
    setLastQuery(q);

    // Show user's question immediately
    if (!options?.isRegenerate) {
      const userMsg: AssistantChatMessage = {
        id: `u-${now}`,
        sender: 'user',
        text: q,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput('');
    }

    // 1. Check centralized Citizen Portal navigation intent FIRST (instant, zero API call!)
    const navIntent = resolveNavigationIntent(
      q,
      myComplaints.map((c) => c.id),
    );
    if (navIntent) {
      const confirmText = navIntent.confirmation[language] ?? navIntent.confirmation.en;
      const navMsg: AssistantChatMessage = {
        id: `nav-${Date.now()}`,
        sender: 'assistant',
        text: confirmText,
        actionRoute: navIntent.type === 'route' ? navIntent.route : undefined,
        actionLabel: navIntent.label[language] ?? navIntent.label.en,
        source: 'rag-fallback',
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, navMsg]);

      if (navIntent.type === 'open_notifications') {
        dispatchOpenNotifications();
      } else if (navIntent.route) {
        navigate(navIntent.route);
      }

      if (autoSpeak || options?.fromVoice) {
        playSpeech(navMsg.id, confirmText);
      }
      return;
    }

    // 2. Otherwise query the server-side AI RAG proxy with minimum 2s loading experience
    inFlightRef.current = true;
    setLoading(true);
    const controller = new AbortController();
    abortRef.current = controller;
    const startTime = Date.now();
    const MIN_LOADING_MS = 2000;

    try {
      const historySnapshot = messages.slice(-4);
      const reply = await askJanasevaAssistant({
        query: q,
        language,
        complaints: myComplaints,
        history: historySnapshot,
        signal: controller.signal,
      });

      const elapsed = Date.now() - startTime;
      if (elapsed < MIN_LOADING_MS) {
        await new Promise<void>((resolve) => {
          const timer = window.setTimeout(resolve, MIN_LOADING_MS - elapsed);
          controller.signal.addEventListener('abort', () => {
            window.clearTimeout(timer);
            resolve();
          });
        });
      }

      if (controller.signal.aborted) return;

      const assistantMsg: AssistantChatMessage = {
        id: `a-${Date.now()}`,
        sender: 'assistant',
        text: reply.text,
        actionRoute: reply.actionRoute,
        actionLabel: reply.actionLabel,
        source: reply.source,
        createdAt: new Date().toISOString(),
      };
      setLoading(false);
      setMessages((prev) => [...prev, assistantMsg]);

      // Automatically speak aloud when voice input was used or auto-speak is enabled
      if (autoSpeak || options?.fromVoice) {
        playSpeech(assistantMsg.id, reply.text);
      }
    } catch {
      if (!controller.signal.aborted) {
        setLoading(false);
        setErrorQuery(q);
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            sender: 'assistant',
            text:
              language === 'te'
                ? 'క్షమించండి, సమాధానం పొందడంలో సమస్య వచ్చింది. దయచేసి మళ్లీ ప్రయత్నించండి.'
                : language === 'hi'
                  ? 'क्षमा करें, उत्तर प्राप्त करने में समस्या आई। कृपया पुनः प्रयास करें।'
                  : 'Sorry, I could not generate a response right now. Please try again.',
            source: 'error',
            createdAt: new Date().toISOString(),
          },
        ]);
      }
    } finally {
      abortRef.current = null;
      inFlightRef.current = false;
    }
  };

  const handleRegenerate = () => {
    if (!lastQuery || loading || inFlightRef.current) return;
    stopAllSpeech();
    setMessages((prev) => {
      const copy = [...prev];
      if (copy.length > 0 && copy[copy.length - 1].sender === 'assistant') {
        copy.pop();
      }
      return copy;
    });
    void sendQuery(lastQuery, { isRegenerate: true });
  };

  const handleNewConversation = () => {
    stopOngoing();
    stopListening();
    setVoiceNotice(null);
    setErrorQuery(null);
    setLastQuery(null);
    setInput('');
    setMessages([createWelcomeMessage(language)]);
    setView('welcome');
  };

  const handleSelectLanguage = async (code: SupportedLanguageCode) => {
    stopOngoing();
    stopListening();
    setVoiceNotice(null);
    setErrorQuery(null);
    setLastQuery(null);
    setInput('');
    await switchAppLanguage(code);
    setLanguage(code, true);
    setMessages([createWelcomeMessage(code)]);
    setView('chat');
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  const toggleVoiceInput = () => {
    if (listening) {
      stopListening();
      return;
    }

    // Stop AI speech before listening so the mic doesn't capture it
    stopAllSpeech();
    setVoiceNotice(null);

    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceNotice(
        language === 'te'
          ? 'ఈ బ్రౌజర్‌లో వాయిస్ రికగ్నిషన్ అందుబాటులో లేదు. దయచేసి టైప్ చేయండి.'
          : language === 'hi'
            ? 'इस ब्राउज़र में वॉइस रिकग्निशन उपलब्ध नहीं है। कृपया टाइप करें।'
            : 'Speech recognition is not supported in this browser. Please type your question.',
      );
      return;
    }

    try {
      const rec = new SpeechRec() as {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: ((e: { error?: string }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
        abort: () => void;
      };
      rec.lang = LANGUAGE_MAP[language]?.speechLang ?? 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript ?? '';
        stopListening();
        if (transcript.trim()) {
          void sendQuery(transcript.trim(), { fromVoice: true });
        }
      };
      rec.onerror = (e) => {
        stopListening();
        if (e.error === 'not-allowed') {
          setVoiceNotice('Microphone permission was denied.');
        } else if (e.error === 'language-not-supported') {
          setVoiceNotice(`${LANGUAGE_MAP[language]?.name ?? 'Selected'} speech recognition is not available on this device.`);
        } else if (e.error !== 'no-speech' && e.error !== 'aborted') {
          setVoiceNotice('Could not recognize speech. Please try again.');
        }
      };
      rec.onend = () => {
        recognitionRef.current = null;
        setListening(false);
      };
      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      stopListening();
      setVoiceNotice('Unable to start microphone right now.');
    }
  };

  const quickQuestions = QUICK_QUESTIONS[language] ?? QUICK_QUESTIONS.en;

  return (
    <div className="no-print fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {open ? (
        <div
          role="dialog"
          aria-label={t('help.title', 'Help and Support')}
          className="flex w-[calc(100vw-2rem)] max-w-[335px] flex-col overflow-hidden rounded-2xl border border-[#B8DFC8] bg-[#F4FBF7] shadow-modal"
          style={{ maxHeight: 'min(500px, calc(100vh - 3rem))' }}
        >
          {/* Platform Emerald Green Header */}
          <div className="flex items-center justify-between bg-gradient-to-r from-[#0E4F32] via-[#176B43] to-[#238858] px-3.5 py-2.5 text-white">
            <div className="flex items-center gap-2 min-w-0">
              <img
                src="/images/branding/ai-assistant.jpg"
                alt="JANASEVA AI Assistant"
                className="h-8 w-8 shrink-0 rounded-full border-2 border-white bg-white object-cover object-top shadow-sm"
              />
              <div className="leading-tight min-w-0">
                <p className="text-sm font-extrabold tracking-tight truncate">JANASEVA AI Bot</p>
                <p className="text-[10px] font-medium text-emerald-100 truncate">
                  {t('help.title', 'Help and Support')} · {LANGUAGE_MAP[language]?.nativeName}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {view === 'chat' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      if (autoSpeak) stopAllSpeech();
                      setAutoSpeak((v) => !v);
                    }}
                    title={autoSpeak ? 'Auto voice response: ON' : 'Auto voice response: OFF'}
                    aria-label={autoSpeak ? 'Disable automatic voice response' : 'Enable automatic voice response'}
                    aria-pressed={autoSpeak}
                    className={cn(
                      'rounded-lg p-1.5 transition',
                      autoSpeak ? 'bg-white/25 text-white' : 'text-white/75 hover:bg-white/15 hover:text-white',
                    )}
                  >
                    {autoSpeak ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={handleNewConversation}
                    title="Change language / New chat"
                    aria-label="Change language or start new conversation"
                    className="rounded-lg p-1.5 text-white/90 hover:bg-white/15 hover:text-white"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  stopAllSpeech();
                  stopListening();
                  setOpen(false);
                }}
                aria-label="Minimize chat"
                title="Minimize"
                className="rounded-lg p-1.5 text-white/90 hover:bg-white/15 hover:text-white"
              >
                <Minus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  stopAllSpeech();
                  stopListening();
                  setOpen(false);
                }}
                aria-label="Close chat"
                title="Close"
                className="rounded-lg p-1.5 text-white/90 hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <DecorativeDivider />

          {view === 'welcome' ? (
            /* Welcome & Language Selection Screen */
            <div className="flex flex-1 flex-col items-center justify-between overflow-y-auto bg-[#F4FBF7] px-5 py-3.5 text-center">
              <div className="space-y-2">
                <NamasteIllustration />

                <div className="flex items-center justify-center gap-1.5">
                  <WaveAccent className="w-7" />
                  <h2 className="text-2xl font-extrabold tracking-tight text-[#0E4F32]">
                    నమస్కారం!
                  </h2>
                  <WaveAccent className="w-7 -scale-x-100" />
                </div>

                <div className="space-y-1">
                  <p className="text-[14px] font-bold leading-snug text-[#0E4F32]">
                    ఆంధ్రప్రదేశ్ ప్రజా ఫిర్యాదుల పరిష్కార
                    <br />
                    వ్యవస్థకు స్వాగతం.
                  </p>
                  <p className="text-xs font-extrabold text-[#176B43]">
                    Welcome to JANASEVA AI
                  </p>
                </div>

                <div className="space-y-1 text-[11.5px] leading-relaxed text-[#335C48]">
                  <p>
                    ఫిర్యాదు నమోదు చేయడానికి, అభిప్రాయాన్ని తెలియజేయడానికి లేదా ఫిర్యాదు స్థితిని తనిఖీ చేయడానికి భాషను ఎంచుకోండి.
                  </p>
                  <p>
                    Select language to file a grievance, submit feedback, or check grievance status.
                  </p>
                </div>
              </div>

              <div className="mt-4 w-full space-y-2">
                {[
                  { code: 'te' as SupportedLanguageCode, label: 'తెలుగు' },
                  { code: 'hi' as SupportedLanguageCode, label: 'हिन्दी' },
                  { code: 'en' as SupportedLanguageCode, label: 'English' },
                ].map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => void handleSelectLanguage(opt.code)}
                    className={cn(
                      'w-full rounded-xl border-2 px-4 py-2 text-sm font-extrabold text-[#0E4F32] shadow-sm transition',
                      'bg-gradient-to-b from-white to-[#DFF2E7] hover:from-[#F0FAF4] hover:to-[#CBEAD8] hover:shadow-md active:scale-[0.99]',
                      language === opt.code ? 'border-[#176B43]' : 'border-[#7BBFA0]',
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Active Chat View */
            <>
              {/* Voice availability / warning notice */}
              {voiceNotice && (
                <div className="flex items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-medium text-amber-900">
                  <span>{voiceNotice}</span>
                  <button type="button" onClick={() => setVoiceNotice(null)} aria-label="Dismiss notice" className="shrink-0">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {/* Active recording indicator */}
              {listening && (
                <div className="flex items-center justify-between border-b border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-[#DC2626]">
                  <span className="inline-flex items-center gap-2">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
                      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#DC2626]" />
                    </span>
                    {LISTENING_LABEL[language] ?? LISTENING_LABEL.en} ({LANGUAGE_MAP[language]?.nativeName})
                  </span>
                  <button type="button" onClick={stopListening} className="underline text-[11px]">
                    Stop
                  </button>
                </div>
              )}

              {/* Messages */}
              <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-[#F4FBF7] p-3.5">
                {messages.map((m, idx) => {
                  const isLastAssistant = m.sender === 'assistant' && idx === messages.length - 1 && !loading;
                  const isSpeakingThis = speakingMsgId === m.id;
                  const isNavMsg = m.id.startsWith('nav-');

                  return (
                    <div key={m.id} className={cn('flex flex-col gap-1', m.sender === 'user' ? 'items-end' : 'items-start')}>
                      <div
                        className={cn(
                          'max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed shadow-sm',
                          m.sender === 'user'
                            ? 'bg-gradient-to-r from-[#0E4F32] to-[#176B43] text-white'
                            : m.source === 'error'
                              ? 'border border-red-200 bg-red-50 text-[#DC2626]'
                              : 'border border-[#C9E5D5] bg-white text-[#172033]',
                        )}
                      >
                        <p className="whitespace-pre-wrap break-words">{m.text}</p>
                        {m.actionRoute && (
                          <Link
                            to={m.actionRoute}
                            className="mt-2 inline-flex items-center gap-1 rounded-lg bg-[#E8F5ED] px-2.5 py-1 text-[11px] font-bold text-[#0E4F32] hover:underline"
                          >
                            {isNavMsg && <Navigation className="h-3 w-3" />}
                            {m.actionLabel ?? 'Open'} <ArrowRight className="h-3 w-3" />
                          </Link>
                        )}
                      </div>

                      {m.sender === 'assistant' && m.source !== 'error' && m.id !== messages[0]?.id && (
                        <div className="flex items-center gap-1 px-1">
                          {isSpeakingThis ? (
                            <button
                              type="button"
                              onClick={stopAllSpeech}
                              title="Stop speaking"
                              aria-label="Stop speaking"
                              className="inline-flex items-center gap-1 rounded-md bg-red-50 px-1.5 py-0.5 text-[10px] font-bold text-[#DC2626]"
                            >
                              <Square className="h-2.5 w-2.5 fill-current" /> Stop
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => playSpeech(m.id, m.text)}
                              title="Listen / Replay"
                              aria-label="Listen to response"
                              className="rounded-md p-1 text-[#4B7A63] hover:bg-[#DFF2E7] hover:text-[#0E4F32]"
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleCopy(m.id, m.text)}
                            title="Copy"
                            aria-label="Copy response"
                            className="rounded-md p-1 text-[#4B7A63] hover:bg-[#DFF2E7] hover:text-[#0E4F32]"
                          >
                            {copiedId === m.id ? <Check className="h-3.5 w-3.5 text-[#176B43]" /> : <Copy className="h-3.5 w-3.5" />}
                          </button>
                          {isLastAssistant && lastQuery && !isNavMsg && (
                            <button
                              type="button"
                              onClick={handleRegenerate}
                              title="Regenerate"
                              aria-label="Regenerate response"
                              className="rounded-md p-1 text-[#4B7A63] hover:bg-[#DFF2E7] hover:text-[#0E4F32]"
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      )}

                      {m.source === 'error' && errorQuery && idx === messages.length - 1 && (
                        <button
                          type="button"
                          onClick={() => void sendQuery(errorQuery, { isRegenerate: true })}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-[11px] font-bold text-[#DC2626] hover:bg-red-50"
                        >
                          <RefreshCw className="h-3 w-3" /> Retry
                        </button>
                      )}
                    </div>
                  );
                })}

                {/* Minimum 2-second animated three-dot Thinking indicator */}
                {loading && (
                  <div className="flex items-start" role="status" aria-live="polite">
                    <div className="inline-flex items-center gap-2.5 rounded-2xl border border-[#C9E5D5] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#176B43]">
                      <span className="flex items-center gap-1" aria-hidden="true">
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0E4F32] [animation-delay:-0.3s]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#176B43] [animation-delay:-0.15s]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#238858]" />
                      </span>
                      <span>{THINKING_LABEL[language] ?? THINKING_LABEL.en}</span>
                    </div>
                  </div>
                )}

                {/* Quick suggestions */}
                {!loading && messages.length <= 2 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {quickQuestions.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => void sendQuery(q)}
                        className="rounded-full border border-[#7BBFA0] bg-gradient-to-b from-white to-[#E5F4EC] px-3 py-1.5 text-[11px] font-bold text-[#0E4F32] transition hover:border-[#176B43] hover:from-[#F0FAF4] hover:to-[#CBEAD8]"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Input Bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendQuery(input);
                }}
                className="flex items-center gap-2 border-t border-[#C9E5D5] bg-white p-2.5"
              >
                <button
                  type="button"
                  onClick={toggleVoiceInput}
                  disabled={loading}
                  aria-label={listening ? 'Stop voice input' : 'Ask with voice'}
                  title={listening ? 'Listening...' : 'Voice input'}
                  className={cn(
                    'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition',
                    listening
                      ? 'border-red-300 bg-red-50 text-[#DC2626] ring-2 ring-red-200'
                      : 'border-[#B8DFC8] bg-[#F4FBF7] text-[#176B43] hover:border-[#176B43] hover:bg-[#E8F5ED]',
                  )}
                >
                  {listening ? <MicOff className="h-4 w-4 animate-pulse" /> : <Mic className="h-4 w-4" />}
                </button>
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  disabled={loading}
                  placeholder={t('help.placeholder', 'Ask or say a command...')}
                  className="h-10 flex-1 rounded-xl border border-[#B8DFC8] bg-white px-3 text-xs text-[#172033] placeholder:text-[#6B907E] focus:border-[#176B43] focus:outline-none disabled:opacity-60"
                />
                {loading ? (
                  <button
                    type="button"
                    onClick={stopOngoing}
                    aria-label="Stop response"
                    title="Stop response"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DC2626] text-white hover:bg-red-700"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!input.trim()}
                    aria-label={t('help.send', 'Send')}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-[#0E4F32] to-[#176B43] text-white transition hover:opacity-95 disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                )}
              </form>
            </>
          )}

          <DecorativeDivider />
        </div>
      ) : (
        /* Floating Bot Button (shown only when chat is closed) */
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open help bot"
          className="group relative flex h-14 w-14 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-[#0E4F32] to-[#238858] text-white shadow-lg transition hover:scale-105"
        >
          <img
            src="/images/branding/ai-assistant.jpg"
            alt="Help bot"
            className="h-full w-full rounded-full object-cover object-top"
          />
          <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#176B43] ring-2 ring-white">
            <MessageCircle className="h-3 w-3 text-white" />
          </span>
        </button>
      )}
    </div>
  );
}
