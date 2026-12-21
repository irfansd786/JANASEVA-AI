import { useCallback, useEffect, useRef, useState } from 'react';
import type { SupportedLanguageCode } from '@/types';
import { LANGUAGE_MAP } from '@/i18n/languages';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [idx: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [idx: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null) as (new () => SpeechRecognitionLike) | null;
}

const STOP_COMMANDS: Record<SupportedLanguageCode, string[]> = {
  en: ['stop recording', 'stop'],
  te: ['రికార్డింగ్ ఆపు', 'ఆపండి', 'ఆపు'],
  hi: ['रिकॉर्डिंग बंद करो', 'रिकॉर्डिंग रोको', 'रुकिए', 'रुको'],
};

const SILENCE_THRESHOLD_RMS = 0.04; // calibrated to avoid laptop fan / room hum false triggers
const SILENCE_DURATION_MS = 4000;
const SPEECH_HOLD_MS = 200;
const UI_WAVE_INTERVAL_MS = 70;

/**
 * Checks whether a spoken segment ends with a standalone stop command in the selected language,
 * avoiding false matches inside ordinary complaint words.
 */
export function matchAndStripStopCommand(
  text: string,
  language: SupportedLanguageCode,
): { matched: boolean; cleaned: string } {
  const trimmed = text.trim();
  if (!trimmed) return { matched: false, cleaned: '' };
  const commands = STOP_COMMANDS[language] ?? STOP_COMMANDS.en;
  const lower = trimmed.toLowerCase();

  for (const cmd of commands) {
    const cmdLower = cmd.toLowerCase();
    // Exact standalone command
    if (lower === cmdLower || lower === `${cmdLower}.` || lower === `${cmdLower}!`) {
      return { matched: true, cleaned: '' };
    }
    // Trailing standalone phrase separated by whitespace/punctuation
    const escaped = cmdLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(?:^|[\\s.,!?;।]+)${escaped}[\\s.,!?;।]*$`, 'i');
    if (regex.test(trimmed)) {
      const cleaned = trimmed.replace(regex, '').trim();
      return { matched: true, cleaned };
    }
  }
  return { matched: false, cleaned: trimmed };
}

export interface VoiceStopPayload {
  audioBlob: Blob | null;
  audioUrl: string | null;
  transcript: string;
  durationSec: number;
  reason: 'manual' | 'command' | 'silence';
}

export function useVoiceRecorder(
  language: SupportedLanguageCode,
  options?: { onAutoStop?: (payload: VoiceStopPayload) => void },
) {
  const [isRecording, setIsRecording] = useState(false);
  const [durationSec, setDurationSec] = useState(0);
  const [silenceRemainingSec, setSilenceRemainingSec] = useState<number | null>(null);
  const [transcript, setTranscript] = useState('');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stopReason, setStopReason] = useState<'manual' | 'command' | 'silence' | null>(null);
  const [sttSupported] = useState(() => Boolean(getSpeechRecognitionCtor()));
  const [micSupported] = useState(
    () => typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia),
  );
  const [audioLevels, setAudioLevels] = useState<number[]>(Array(16).fill(14));

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const stoppingRef = useRef(false);
  const durationRef = useRef(0);
  const transcriptRef = useRef('');
  const speechDetectedRef = useRef(false);
  const silenceStartRef = useRef<number | null>(null);
  const onAutoStopRef = useRef(options?.onAutoStop);
  onAutoStopRef.current = options?.onAutoStop;

  const stopInternal = useCallback((reason: 'manual' | 'command' | 'silence') => {
    if (stoppingRef.current) return;
    stoppingRef.current = true;
    setStopReason(reason);
    setSilenceRemainingSec(null);

    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    recognitionRef.current = null;

    const finalize = (blob: Blob | null, url: string | null) => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      try {
        audioCtxRef.current?.close();
      } catch {
        // ignore
      }
      audioCtxRef.current = null;
      setAudioLevels(Array(16).fill(14));
      setIsRecording(false);

      const finalCleaned = matchAndStripStopCommand(transcriptRef.current, language).cleaned;
      transcriptRef.current = finalCleaned;
      setTranscript(finalCleaned);

      if (reason !== 'manual') {
        onAutoStopRef.current?.({
          audioBlob: blob,
          audioUrl: url,
          transcript: finalCleaned,
          durationSec: durationRef.current,
          reason,
        });
      }
    };

    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.onstop = () => {
        const blob =
          chunksRef.current.length > 0
            ? new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' })
            : null;
        const url = blob ? URL.createObjectURL(blob) : null;
        if (blob) setAudioBlob(blob);
        if (url) {
          setAudioUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return url;
          });
        }
        finalize(blob, url);
      };
      try {
        recorder.stop();
      } catch {
        finalize(null, null);
      }
    } else {
      finalize(null, null);
    }
  }, [language]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore
      }
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // ignore
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
      try {
        audioCtxRef.current?.close();
      } catch {
        // ignore
      }
    };
  }, []);

  const start = useCallback(async () => {
    setError(null);
    setStopReason(null);
    setSilenceRemainingSec(null);
    chunksRef.current = [];
    durationRef.current = 0;
    setDurationSec(0);
    stoppingRef.current = false;
    speechDetectedRef.current = false;
    silenceStartRef.current = null;

    if (!micSupported) {
      setError('Microphone recording is not available in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Real audio waveform + 4-second silence detection via Web Audio API
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.78;
        source.connect(analyser);

        const freqData = new Uint8Array(analyser.frequencyBinCount);
        const timeData = new Uint8Array(analyser.fftSize);
        let lastWaveUpdate = 0;
        let lastSilenceSec: number | null = null;
        let activeSpeechStart: number | null = null;

        const tick = () => {
          if (stoppingRef.current) return;

          analyser.getByteFrequencyData(freqData);
          analyser.getByteTimeDomainData(timeData);

          let sumSq = 0;
          for (let i = 0; i < timeData.length; i++) {
            const norm = (timeData[i] - 128) / 128;
            sumSq += norm * norm;
          }
          const rms = Math.sqrt(sumSq / timeData.length);
          const now = Date.now();

          if (now - lastWaveUpdate >= UI_WAVE_INTERVAL_MS) {
            lastWaveUpdate = now;
            const half = 8;
            const halfBars: number[] = [];
            for (let i = 0; i < half; i++) {
              const idx = Math.min(freqData.length - 1, i * 2 + 1);
              const v = freqData[idx] ?? 0;
              const normalized = rms < SILENCE_THRESHOLD_RMS * 0.8 ? 14 : Math.max(14, Math.min(100, Math.round((v / 255) * 100)));
              halfBars.push(normalized);
            }
            setAudioLevels([...halfBars.slice().reverse(), ...halfBars]);
          }

          if (rms >= SILENCE_THRESHOLD_RMS) {
            if (activeSpeechStart === null) activeSpeechStart = now;
            if (now - activeSpeechStart >= SPEECH_HOLD_MS) {
              speechDetectedRef.current = true;
            }
            silenceStartRef.current = null;
            if (lastSilenceSec !== null) {
              lastSilenceSec = null;
              setSilenceRemainingSec(null);
            }
          } else {
            activeSpeechStart = null;
            if (speechDetectedRef.current) {
              if (silenceStartRef.current === null) {
                silenceStartRef.current = now;
              }
              const elapsed = now - silenceStartRef.current;
              const remaining = Math.max(0, Math.ceil((SILENCE_DURATION_MS - elapsed) / 1000));
              if (remaining !== lastSilenceSec) {
                lastSilenceSec = remaining;
                setSilenceRemainingSec(remaining);
              }
              if (elapsed >= SILENCE_DURATION_MS) {
                stopInternal('silence');
                return;
              }
            }
          }

          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      } catch {
        // If Web Audio API fails, manual Stop button remains available
      }

      if (typeof MediaRecorder !== 'undefined') {
        const recorder = new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunksRef.current.push(e.data);
        };
        recorder.start(250);
      }

      const SpeechCtor = getSpeechRecognitionCtor();
      if (SpeechCtor) {
        const rec = new SpeechCtor();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = LANGUAGE_MAP[language]?.speechLang ?? 'en-IN';
        let finalAccum = '';

        rec.onresult = (event) => {
          if (stoppingRef.current) return;
          let interim = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const piece = event.results[i][0]?.transcript ?? '';
            if (event.results[i].isFinal) {
              // Check if latest finalized phrase is a stop command
              const cmdCheck = matchAndStripStopCommand(piece, language);
              if (cmdCheck.matched) {
                finalAccum = `${finalAccum} ${cmdCheck.cleaned}`.trim();
                transcriptRef.current = finalAccum;
                setTranscript(finalAccum);
                stopInternal('command');
                return;
              }
              finalAccum = `${finalAccum} ${piece}`.trim();
            } else {
              interim += piece;
            }
          }
          const combined = `${finalAccum} ${interim}`.trim();
          if (combined.length > 0) {
            speechDetectedRef.current = true;
            silenceStartRef.current = null;
          }
          // Only trigger stop command check on final or standalone clear interim match
          const cmdInterim = matchAndStripStopCommand(interim, language);
          if (cmdInterim.matched && interim.trim().length > 0) {
            finalAccum = `${finalAccum} ${cmdInterim.cleaned}`.trim();
            transcriptRef.current = finalAccum;
            setTranscript(finalAccum);
            stopInternal('command');
            return;
          }
          transcriptRef.current = combined;
          setTranscript(combined);
        };

        rec.onerror = (e) => {
          if (e.error === 'not-allowed') {
            setError('Speech recognition permission denied. Your audio recording still works.');
          }
        };

        try {
          rec.start();
          recognitionRef.current = rec;
        } catch {
          // Audio recording continues
        }
      }

      setIsRecording(true);
      timerRef.current = window.setInterval(() => {
        durationRef.current += 1;
        setDurationSec(durationRef.current);
      }, 1000);
    } catch {
      setError('Microphone permission was denied or no microphone was found.');
      setIsRecording(false);
    }
  }, [language, micSupported, stopInternal]);

  const stop = useCallback(() => {
    stopInternal('manual');
  }, [stopInternal]);

  const setTranscriptSafe = useCallback((value: string) => {
    transcriptRef.current = value;
    setTranscript(value);
  }, []);

  const reset = useCallback(() => {
    stoppingRef.current = true;
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    try {
      recognitionRef.current?.abort();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    try {
      audioCtxRef.current?.close();
    } catch {
      // ignore
    }
    audioCtxRef.current = null;
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    setAudioBlob(null);
    transcriptRef.current = '';
    setTranscript('');
    durationRef.current = 0;
    setDurationSec(0);
    setSilenceRemainingSec(null);
    setStopReason(null);
    setError(null);
    setIsRecording(false);
    setAudioLevels(Array(20).fill(14));
  }, [audioUrl]);

  return {
    isRecording,
    durationSec,
    silenceRemainingSec,
    stopReason,
    transcript,
    setTranscript: setTranscriptSafe,
    audioUrl,
    audioBlob,
    error,
    sttSupported,
    micSupported,
    audioLevels,
    start,
    stop,
    reset,
  };
}
