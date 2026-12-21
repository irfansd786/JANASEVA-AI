import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Mic, Play, RotateCcw, Send, Square } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { useVoiceRecorder, type VoiceStopPayload } from '@/hooks/useVoiceRecorder';
import { LANGUAGE_MAP } from '@/i18n/languages';
import { PhotoAttachmentPicker } from '@/citizen/components/PhotoAttachmentPicker';
import { LocationPicker } from '@/citizen/components/LocationPicker';
import { SubmissionSuccess } from '@/citizen/components/SubmissionSuccess';
import { saveMediaBlob } from '@/utils/mediaStorage';
import { computeFileFingerprint } from '@/utils/file';
import { formatDuration } from '@/utils/format';
import { cn, uid } from '@/utils/cn';
import type { Complaint, GeoLocation, MediaAttachment } from '@/types';

const REQUIRED_LOC_KEYS: Array<keyof GeoLocation> = [
  'street',
  'locality',
  'villageOrWard',
  'mandal',
  'district',
  'state',
  'pinCode',
  'country',
];

export function VoiceReportPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const language = useAppStore((s) => s.language);
  const submitComplaint = useAppStore((s) => s.submitComplaint);
  const langMeta = LANGUAGE_MAP[language] ?? LANGUAGE_MAP.en;

  const [step, setStep] = useState<'record' | 'details'>('record');
  const [description, setDescription] = useState('');
  const [savedAudioBlob, setSavedAudioBlob] = useState<Blob | null>(null);
  const [savedAudioUrl, setSavedAudioUrl] = useState<string | null>(null);
  const [savedDuration, setSavedDuration] = useState(0);
  const [photos, setPhotos] = useState<MediaAttachment[]>([]);
  const [location, setLocation] = useState<Partial<GeoLocation>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState<Complaint | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const moveToDetails = useCallback((payload: VoiceStopPayload) => {
    setSavedAudioBlob(payload.audioBlob);
    setSavedAudioUrl(payload.audioUrl);
    setSavedDuration(payload.durationSec);
    setDescription(payload.transcript);
    setStep('details');
  }, []);

  const recorder = useVoiceRecorder(language, { onAutoStop: moveToDetails });

  const hasTextOrAudio = description.trim().length > 0 || Boolean(savedAudioBlob || recorder.audioBlob);
  const hasPhoto = photos.length > 0;
  const missingLocKeys = REQUIRED_LOC_KEYS.filter((k) => !String(location[k] ?? '').trim());
  const isFormReady = hasTextOrAudio && hasPhoto && missingLocKeys.length === 0;

  const handleManualStop = () => {
    recorder.stop();
    setTimeout(() => {
      setDescription(recorder.transcript);
      setSavedAudioBlob(recorder.audioBlob);
      setSavedAudioUrl(recorder.audioUrl);
      setSavedDuration(recorder.durationSec);
      setStep('details');
    }, 300);
  };

  const handleRecordAgain = () => {
    recorder.reset();
    setSavedAudioBlob(null);
    setSavedAudioUrl(null);
    setSavedDuration(0);
    setDescription('');
    setFormError(null);
    setStep('record');
  };

  const handleReplay = () => {
    const src = savedAudioUrl || recorder.audioUrl;
    if (!src) return;
    new Audio(src).play().catch(() => {});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const nextFieldErrors: Record<string, string> = {};
    let hasErr = false;

    if (!hasTextOrAudio) {
      setFormError(t('voice.noAudioOrText', 'Please record your voice or enter a short complaint description.'));
      hasErr = true;
    } else {
      setFormError(null);
    }

    if (!hasPhoto) {
      setPhotoError('Please take or upload at least one photo or video.');
      hasErr = true;
    } else {
      setPhotoError(null);
    }

    for (const k of REQUIRED_LOC_KEYS) {
      if (!String(location[k] ?? '').trim()) {
        nextFieldErrors[k] = 'Required';
        hasErr = true;
      }
    }
    setFieldErrors(nextFieldErrors);

    if (hasErr) return;

    setSubmitting(true);
    const attachments: MediaAttachment[] = [...photos];
    const audioBlob = savedAudioBlob || recorder.audioBlob;
    if (audioBlob) {
      const id = uid('AUD');
      const key = `audio-${id}`;
      const persisted = await saveMediaBlob(key, audioBlob);
      const buf = await audioBlob.arrayBuffer();
      const fingerprint = await computeFileFingerprint(buf);
      attachments.push({
        id,
        name: `voice-complaint-${id}.webm`,
        mimeType: audioBlob.type || 'audio/webm',
        sizeBytes: audioBlob.size,
        url: '',
        storageKey: persisted ? key : undefined,
        fingerprint,
        capturedAt: new Date().toISOString(),
        persisted,
        kind: 'audio',
        durationSec: savedDuration || recorder.durationSec,
      });
    }

    const finalLocation: GeoLocation = {
      lat: location.lat ?? 0,
      lng: location.lng ?? 0,
      houseNumber: location.houseNumber?.trim() || undefined,
      street: location.street?.trim() || undefined,
      locality: location.locality?.trim() || undefined,
      villageOrWard: location.villageOrWard?.trim() || location.locality?.trim() || '',
      mandal: location.mandal?.trim() || '',
      district: location.district?.trim() || '',
      state: location.state?.trim() || '',
      pinCode: location.pinCode?.trim() || undefined,
      country: location.country?.trim() || undefined,
      formattedAddress: location.formattedAddress,
      accuracyMeters: location.accuracyMeters,
      landmark: location.landmark?.trim() || '',
      source: location.source ?? 'manual',
    };

    const created = submitComplaint({
      description: description.trim() || 'Voice complaint recording attached.',
      voiceTranscript: description.trim() || undefined,
      categoryConfirmedByUser: false,
      inputMethod: 'voice',
      location: finalLocation,
      attachments,
      language,
    });

    setSubmitted(created);
    setSubmitting(false);
  };

  if (submitted) {
    return <SubmissionSuccess complaint={submitted} />;
  }

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate('/citizen')}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm font-bold text-[#176B43] hover:bg-[#E8F5ED]"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('common.back', 'Back')}
        </button>
        <span className="rounded-full bg-[#E8F5ED] px-3 py-1 text-xs font-bold text-[#0E4F32]">
          {t('voice.selectedLanguage', 'Speaking language')}: {langMeta.nativeName} ({langMeta.speechLang})
        </span>
      </div>

      {step === 'record' ? (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card sm:p-8">
          <div className="mx-auto max-w-2xl text-center">
            <h1 className="text-xl font-extrabold text-[#172033] sm:text-2xl">
              {t('voice.title', 'Speak Your Problem')}
            </h1>
            <p className="mt-1.5 text-sm text-[#64748B]">
              {t('voice.subtitle', 'Tap the microphone and speak naturally. Recording stops automatically after 4 seconds of silence or when you say "Stop recording".')}
            </p>
          </div>

          {/* Symmetric Glitch-Free Live Waveform */}
          <div className="my-8 flex flex-col items-center">
            <div className="flex w-full max-w-lg items-center justify-center gap-4 sm:gap-6">
              <div className="flex h-16 flex-1 items-center justify-end gap-1.5" aria-hidden="true">
                {recorder.audioLevels.slice(0, 8).map((lv, idx) => (
                  <span
                    key={idx}
                    style={{ height: recorder.isRecording ? `${Math.max(10, Math.round(lv * 0.56))}px` : '10px' }}
                    className={cn(
                      'w-1.5 rounded-full transition-[height] duration-75',
                      recorder.isRecording ? 'bg-[#176B43]' : 'bg-[#CBD5E1]',
                    )}
                  />
                ))}
              </div>

              <div className="relative shrink-0">
                {recorder.isRecording && (
                  <span className="animate-pulse-ring absolute inset-0 rounded-full bg-[#176B43]/30" aria-hidden="true" />
                )}
                <button
                  type="button"
                  onClick={() => (recorder.isRecording ? handleManualStop() : recorder.start())}
                  aria-label={recorder.isRecording ? t('voice.stopButton', 'Stop Recording') : t('voice.tapToStart', 'Tap to start speaking')}
                  className={cn(
                    'relative flex h-24 w-24 items-center justify-center rounded-full text-white shadow-lg transition sm:h-28 sm:w-28',
                    recorder.isRecording ? 'bg-[#DC2626] hover:bg-red-700' : 'bg-[#176B43] hover:bg-[#0E4F32]',
                  )}
                >
                  {recorder.isRecording ? <Square className="h-9 w-9 fill-white" /> : <Mic className="h-11 w-11" />}
                </button>
              </div>

              <div className="flex h-16 flex-1 items-center justify-start gap-1.5" aria-hidden="true">
                {recorder.audioLevels.slice(8, 16).map((lv, idx) => (
                  <span
                    key={idx}
                    style={{ height: recorder.isRecording ? `${Math.max(10, Math.round(lv * 0.56))}px` : '10px' }}
                    className={cn(
                      'w-1.5 rounded-full transition-[height] duration-75',
                      recorder.isRecording ? 'bg-[#176B43]' : 'bg-[#CBD5E1]',
                    )}
                  />
                ))}
              </div>
            </div>

            <div className="mt-5 text-center">
              <p className={cn('text-base font-extrabold', recorder.isRecording ? 'text-[#DC2626]' : 'text-[#0E4F32]')}>
                {recorder.isRecording
                  ? `${t('voice.listening', 'Listening... Speak clearly')} · ${formatDuration(recorder.durationSec)}`
                  : t('voice.tapToStart', 'Tap to start speaking')}
              </p>

              {/* Fixed-height slot prevents vertical jumping / glitching */}
              <div className="mt-2 flex h-7 items-center justify-center">
                {recorder.isRecording && recorder.silenceRemainingSec !== null && recorder.silenceRemainingSec > 0 ? (
                  <p className="rounded-full border border-amber-200 bg-amber-50 px-3 py-0.5 text-xs font-bold text-amber-800">
                    {t('voice.silenceCountdown', {
                      seconds: recorder.silenceRemainingSec,
                      defaultValue: `Silence detected — stopping in ${recorder.silenceRemainingSec}s`,
                    })}
                  </p>
                ) : (
                  <p className="text-xs text-[#64748B]">
                    {t('voice.stopCommandHint', 'Say "Stop recording" or tap Stop anytime.')}
                  </p>
                )}
              </div>
            </div>

            {recorder.isRecording && (
              <button
                type="button"
                onClick={handleManualStop}
                className="mt-4 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-[#DC2626] px-7 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-red-700"
              >
                <Square className="h-4 w-4 fill-white" />
                {t('voice.stopButton', 'Stop Recording')}
              </button>
            )}

            {!recorder.sttSupported && (
              <p className="mt-4 max-w-lg rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs text-amber-900">
                {t('voice.sttUnavailable', 'Live speech-to-text is unavailable in this browser. Your audio recording is saved — please type or review the description below.')}
              </p>
            )}

            {recorder.error && (
              <div role="alert" className="mt-4 max-w-lg rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-center text-xs font-medium text-[#DC2626]">
                <p>{recorder.error}</p>
                <button
                  type="button"
                  onClick={() => setStep('details')}
                  className="mt-2 inline-flex rounded-xl bg-[#176B43] px-4 py-2 text-xs font-bold text-white"
                >
                  {t('voice.continue', 'Enter complaint manually')}
                </button>
              </div>
            )}
          </div>

          {recorder.transcript && (
            <div className="mx-auto max-w-2xl rounded-2xl border border-[#E2E8F0] bg-[#F7F9F8] p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-[#64748B]">Live transcript</p>
              <p className="mt-1 text-sm text-[#172033]">{recorder.transcript}</p>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card sm:p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
            <div>
              <h1 className="text-xl font-extrabold text-[#172033]">
                {t('voice.detailsTitle', 'Complete Your Complaint')}
              </h1>
              <p className="mt-0.5 text-xs text-[#64748B]">
                {t('voice.detailsSubtitle', 'All marked fields (*) and a photograph are required before submitting.')}
              </p>
            </div>
            <button
              type="button"
              onClick={handleRecordAgain}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-bold text-[#172033] hover:bg-[#F7F9F8]"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#176B43]" />
              {t('voice.recordAgain', 'Record Again')}
            </button>
          </div>

          {/* 1. Recorded Complaint */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="voice-desc" className="text-sm font-bold text-[#172033]">
                {t('voice.transcriptLabel', 'Complaint description')} <span className="text-[#DC2626]">*</span>
              </label>
            </div>
            {(savedAudioUrl || recorder.audioUrl) && (
              <audio controls src={savedAudioUrl || recorder.audioUrl || undefined} className="w-full" />
            )}
            <textarea
              id="voice-desc"
              rows={3}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                setFormError(null);
              }}
              placeholder={t('voice.transcriptPlaceholder', 'Type or correct your problem description here...')}
              className={`w-full rounded-xl border p-3.5 text-sm text-[#172033] focus:outline-none ${
                formError ? 'border-2 border-[#DC2626] bg-red-50/50' : 'border-[#CBD5E1] bg-[#F7F9F8] focus:border-[#176B43] focus:bg-white'
              }`}
            />
            {formError && <p role="alert" className="text-xs font-semibold text-[#DC2626]">{formError}</p>}
          </div>

          {/* 2. Photograph (REQUIRED) */}
          <div className="border-t border-[#E2E8F0] pt-5">
            <PhotoAttachmentPicker
              attachments={photos}
              onChange={(next) => {
                setPhotos(next);
                if (next.length > 0) setPhotoError(null);
              }}
              required
              error={photoError}
            />
          </div>

          {/* 3. Problem Location */}
          <div className="border-t border-[#E2E8F0] pt-5">
            <LocationPicker
              value={location}
              onChange={(next) => {
                setLocation(next);
                setFieldErrors((prev) => {
                  const copy = { ...prev };
                  for (const k of REQUIRED_LOC_KEYS) {
                    if (String(next[k] ?? '').trim()) delete copy[k];
                  }
                  return copy;
                });
              }}
              fieldErrors={fieldErrors}
            />
          </div>

          {/* 4. Submit (Light green shades) */}
          <div className="border-t border-[#E2E8F0] pt-4">
            <button
              type="submit"
              className={cn(
                'inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl px-8 py-3 text-base font-bold transition',
                isFormReady
                  ? 'border border-[#22C55E] bg-[#4ADE80] text-[#052E16] shadow-sm hover:bg-[#22C55E] hover:text-white'
                  : 'border border-[#86EFAC] bg-[#DCFCE7] text-[#14532D] hover:bg-[#BBF7D0]',
              )}
            >
              <Send className="h-4 w-4" />
              {t('submit.button', 'Submit Complaint')}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
