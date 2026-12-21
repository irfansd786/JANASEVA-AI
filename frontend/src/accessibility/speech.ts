import type { SupportedLanguageCode } from '@/types';
import { LANGUAGE_MAP } from '@/i18n/languages';

export interface SpeechResult {
  supported: boolean;
  usedFallbackVoice: boolean;
  voiceAvailableForLang: boolean;
  message?: string;
}

/** Keep a module-level reference so Chromium does not GC the utterance mid-speech */
let activeUtterance: SpeechSynthesisUtterance | null = null;
let pendingSpeakTimer: number | null = null;
let startWatchdogTimer: number | null = null;
let speechGeneration = 0;
let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesListenerAttached = false;

interface VoiceCandidate {
  voice: SpeechSynthesisVoice | null;
  lang: string;
}

function clearTimers(): void {
  if (pendingSpeakTimer !== null) {
    window.clearTimeout(pendingSpeakTimer);
    pendingSpeakTimer = null;
  }
  if (startWatchdogTimer !== null) {
    window.clearTimeout(startWatchdogTimer);
    startWatchdogTimer = null;
  }
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

function loadVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSynthesisSupported()) return [];
  try {
    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      cachedVoices = voices;
    }
    if (!voicesListenerAttached && typeof window.speechSynthesis.addEventListener === 'function') {
      voicesListenerAttached = true;
      window.speechSynthesis.addEventListener('voiceschanged', () => {
        try {
          const updated = window.speechSynthesis.getVoices();
          if (updated.length > 0) cachedVoices = updated;
        } catch {
          // ignore
        }
      });
    }
    return cachedVoices;
  } catch {
    return cachedVoices;
  }
}

// Preload voices eagerly in the background so they are ready on the first click
if (typeof window !== 'undefined' && isSpeechSynthesisSupported()) {
  loadVoices();
}

/** Call inside a direct user gesture (click/submit) to unlock browser audio/TTS queues */
export function primeSpeechSynthesis(): void {
  if (!isSpeechSynthesisSupported()) return;
  try {
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
    // Trigger asynchronous voice list loading in Chromium
    loadVoices();
  } catch {
    // ignore
  }
}

function isSameCandidate(a: VoiceCandidate, b: VoiceCandidate): boolean {
  if (a.voice && b.voice) {
    return a.voice.voiceURI === b.voice.voiceURI && a.voice.name === b.voice.name;
  }
  return a.voice === null && b.voice === null && a.lang === b.lang;
}

function pushUniqueCandidate(list: VoiceCandidate[], candidate: VoiceCandidate): void {
  if (!list.some((existing) => isSameCandidate(existing, candidate))) {
    list.push(candidate);
  }
}

function buildVoiceCandidates(langCode: SupportedLanguageCode): {
  candidates: VoiceCandidate[];
  voicesLoaded: boolean;
  hasLangVoice: boolean;
} {
  const meta = LANGUAGE_MAP[langCode] ?? LANGUAGE_MAP.en;
  const targetLang = meta.speechLang.toLowerCase();
  const targetPrefix = meta.code.toLowerCase();
  const voices = loadVoices();
  const candidates: VoiceCandidate[] = [];

  const exactLocal = voices.filter((v) => v.localService && v.lang.toLowerCase() === targetLang);
  const prefixLocal = voices.filter((v) => v.localService && v.lang.toLowerCase().startsWith(targetPrefix));
  const exactRemote = voices.filter((v) => !v.localService && v.lang.toLowerCase() === targetLang);
  const prefixRemote = voices.filter((v) => !v.localService && v.lang.toLowerCase().startsWith(targetPrefix));

  // Strongly prefer local OS voices first: remote/network voices frequently fail in Chromium
  for (const v of exactLocal) pushUniqueCandidate(candidates, { voice: v, lang: v.lang });
  for (const v of prefixLocal) pushUniqueCandidate(candidates, { voice: v, lang: v.lang });
  for (const v of exactRemote) pushUniqueCandidate(candidates, { voice: v, lang: v.lang });
  for (const v of prefixRemote) pushUniqueCandidate(candidates, { voice: v, lang: v.lang });

  const hasLangVoice = exactLocal.length > 0 || prefixLocal.length > 0 || exactRemote.length > 0 || prefixRemote.length > 0;

  if (langCode === 'en') {
    const anyEnLocal = voices.filter((v) => v.localService && v.lang.toLowerCase().startsWith('en'));
    const defaultLocal = voices.find((v) => v.localService && v.default);
    const firstLocal = voices.find((v) => v.localService);
    const defaultAny = voices.find((v) => v.default);
    const firstAny = voices[0];

    for (const v of anyEnLocal) pushUniqueCandidate(candidates, { voice: v, lang: v.lang });
    if (defaultLocal) pushUniqueCandidate(candidates, { voice: defaultLocal, lang: defaultLocal.lang });
    if (firstLocal) pushUniqueCandidate(candidates, { voice: firstLocal, lang: firstLocal.lang });
    if (defaultAny) pushUniqueCandidate(candidates, { voice: defaultAny, lang: defaultAny.lang });
    if (firstAny) pushUniqueCandidate(candidates, { voice: firstAny, lang: firstAny.lang });
  }

  // Fallback to browser-selected voice without forcing a specific Voice object
  pushUniqueCandidate(candidates, { voice: null, lang: meta.speechLang });
  if (langCode === 'en' && meta.speechLang !== 'en-US') {
    pushUniqueCandidate(candidates, { voice: null, lang: 'en-US' });
  }
  pushUniqueCandidate(candidates, { voice: null, lang: '' });

  return {
    candidates,
    voicesLoaded: voices.length > 0,
    hasLangVoice: hasLangVoice || langCode === 'en',
  };
}

export function getVoiceForLanguage(langCode: SupportedLanguageCode): {
  voice: SpeechSynthesisVoice | null;
  exact: boolean;
  voicesLoaded: boolean;
} {
  if (!isSpeechSynthesisSupported()) {
    return { voice: null, exact: false, voicesLoaded: false };
  }
  const voices = loadVoices();
  if (voices.length === 0) {
    return { voice: null, exact: false, voicesLoaded: false };
  }
  const meta = LANGUAGE_MAP[langCode] ?? LANGUAGE_MAP.en;
  const targetLang = meta.speechLang.toLowerCase();
  const targetPrefix = meta.code.toLowerCase();

  // Prefer local service voices over remote voices for reliability
  const exactLocal = voices.find((v) => v.localService && v.lang.toLowerCase() === targetLang);
  if (exactLocal) return { voice: exactLocal, exact: true, voicesLoaded: true };
  const exactAny = voices.find((v) => v.lang.toLowerCase() === targetLang);
  if (exactAny) return { voice: exactAny, exact: true, voicesLoaded: true };

  const prefixLocal = voices.find((v) => v.localService && v.lang.toLowerCase().startsWith(targetPrefix));
  if (prefixLocal) return { voice: prefixLocal, exact: false, voicesLoaded: true };
  const prefixAny = voices.find((v) => v.lang.toLowerCase().startsWith(targetPrefix));
  if (prefixAny) return { voice: prefixAny, exact: false, voicesLoaded: true };

  // For English, fall back to any English or default system voice
  if (langCode === 'en') {
    const anyEnLocal = voices.find((v) => v.localService && v.lang.toLowerCase().startsWith('en'));
    if (anyEnLocal) return { voice: anyEnLocal, exact: false, voicesLoaded: true };
    const anyEn = voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    if (anyEn) return { voice: anyEn, exact: false, voicesLoaded: true };
    const def = voices.find((v) => v.default) ?? voices[0];
    if (def) return { voice: def, exact: false, voicesLoaded: true };
  }
  return { voice: null, exact: false, voicesLoaded: true };
}

export function stopSpeaking(): void {
  speechGeneration += 1;
  clearTimers();
  activeUtterance = null;
  if (!isSpeechSynthesisSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

export function speakText(
  text: string,
  langCode: SupportedLanguageCode,
  options?: { rate?: number; onEnd?: () => void; onStart?: () => void; onError?: (msg: string) => void },
): SpeechResult {
  if (!isSpeechSynthesisSupported()) {
    const msg = 'Voice readout is not supported on this browser.';
    options?.onError?.(msg);
    options?.onEnd?.();
    return {
      supported: false,
      usedFallbackVoice: false,
      voiceAvailableForLang: false,
      message: msg,
    };
  }

  const cleanText = text.replace(/\s+/g, ' ').trim();
  if (!cleanText) {
    options?.onEnd?.();
    return { supported: true, usedFallbackVoice: false, voiceAvailableForLang: true };
  }

  try {
    speechGeneration += 1;
    const myGen = speechGeneration;
    clearTimers();
    const synth = window.speechSynthesis;
    const needsCancel = synth.speaking || synth.pending;

    const meta = LANGUAGE_MAP[langCode] ?? LANGUAGE_MAP.en;
    const { candidates, voicesLoaded, hasLangVoice } = buildVoiceCandidates(langCode);
    const usedFallbackVoice = voicesLoaded && !hasLangVoice && langCode !== 'en';
    const voiceAvailableForLang = !usedFallbackVoice;

    let finished = false;
    const finish = () => {
      if (finished || myGen !== speechGeneration) return;
      finished = true;
      clearTimers();
      activeUtterance = null;
      options?.onEnd?.();
    };

    // Limit retries so we don't cycle through dozens of voices if audio hardware is muted/broken
    const maxAttempts = Math.min(candidates.length, 4);

    const attemptSpeak = (attemptIndex: number) => {
      if (finished || myGen !== speechGeneration) return;

      const candidate = candidates[attemptIndex] ?? { voice: null, lang: meta.speechLang };

      try {
        if (synth.paused) {
          synth.resume();
        }

        const utterance = new SpeechSynthesisUtterance(cleanText);
        if (candidate.lang) {
          utterance.lang = candidate.lang;
        }
        utterance.rate = options?.rate ?? 0.96;
        utterance.volume = 1;
        utterance.pitch = 1;
        if (candidate.voice) {
          utterance.voice = candidate.voice;
        }

        let started = false;
        activeUtterance = utterance;

        utterance.onstart = () => {
          if (myGen !== speechGeneration || activeUtterance !== utterance) return;
          started = true;
          if (startWatchdogTimer !== null) {
            window.clearTimeout(startWatchdogTimer);
            startWatchdogTimer = null;
          }
          options?.onStart?.();
        };

        utterance.onend = () => {
          if (myGen !== speechGeneration || activeUtterance !== utterance) return;
          finish();
        };

        utterance.onerror = (ev) => {
          if (myGen !== speechGeneration || activeUtterance !== utterance) return;
          // Ignore intentional cancellation
          if (ev.error === 'canceled' || ev.error === 'interrupted') {
            finish();
            return;
          }

          if (ev.error === 'not-allowed') {
            options?.onError?.('Browser blocked autoplay audio. Click the speaker icon to listen.');
            finish();
            return;
          }

          // Try the next voice/lang candidate before giving up
          if (attemptIndex + 1 < maxAttempts) {
            console.warn(
              `[speech] TTS attempt ${attemptIndex + 1} failed (${ev.error}) with voice="${candidate.voice?.name ?? 'default'}" lang="${candidate.lang || 'default'}"; retrying fallback.`,
            );
            try {
              synth.cancel();
            } catch {
              // ignore
            }
            clearTimers();
            pendingSpeakTimer = window.setTimeout(() => {
              attemptSpeak(attemptIndex + 1);
            }, 80);
            return;
          }

          console.warn(
            `[speech] TTS failed after ${attemptIndex + 1} attempt(s) (${ev.error}).`,
          );
          const msg = voiceAvailableForLang
            ? 'Browser could not play audio. Check system volume or click Listen again.'
            : `${meta.name} voice is unavailable on this device.`;
          options?.onError?.(msg);
          finish();
        };

        synth.speak(utterance);

        // Watchdog: never leave UI stuck on "Stop" if the browser silently drops speech
        startWatchdogTimer = window.setTimeout(() => {
          if (!started && !finished && myGen === speechGeneration) {
            if (synth.paused) {
              try {
                synth.resume();
              } catch {
                // ignore
              }
            }
            if (!synth.speaking && !synth.pending) {
              if (attemptIndex + 1 < maxAttempts) {
                try {
                  synth.cancel();
                } catch {
                  // ignore
                }
                attemptSpeak(attemptIndex + 1);
                return;
              }
              options?.onError?.(
                voiceAvailableForLang
                  ? 'Audio playback was blocked or unavailable. Click the speaker icon to retry.'
                  : `${meta.name} voice is not installed on this device.`,
              );
              finish();
            }
          }
        }, 2500);
      } catch {
        if (attemptIndex + 1 < maxAttempts) {
          attemptSpeak(attemptIndex + 1);
          return;
        }
        options?.onError?.('Unable to play voice readout right now.');
        finish();
      }
    };

    if (needsCancel) {
      synth.cancel();
      // Small delay avoids Chromium's bug where cancel() + immediate speak() silently drops audio
      pendingSpeakTimer = window.setTimeout(() => attemptSpeak(0), 80);
    } else {
      attemptSpeak(0);
    }

    return {
      supported: true,
      usedFallbackVoice,
      voiceAvailableForLang,
      message: usedFallbackVoice
        ? `${meta.name} voice is not installed on this device. Reading may fall back to the default browser voice.`
        : undefined,
    };
  } catch {
    const msg = 'Unable to play voice readout right now.';
    options?.onError?.(msg);
    options?.onEnd?.();
    return {
      supported: false,
      usedFallbackVoice: false,
      voiceAvailableForLang: false,
      message: msg,
    };
  }
}
