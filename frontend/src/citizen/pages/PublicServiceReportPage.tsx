import { useCallback, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  Mic,
  Paperclip,
  Send,
  ShieldCheck,
  Square,
  Trash2,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { CATEGORY_MAP } from '@/demo/departments';
import {
  GOVERNMENT_DEPARTMENTS_LIST,
  PUBLIC_SERVICE_SUBCATEGORIES,
  buildNormalizedEntityId,
} from '@/demo/collectiveEscalation';
import { useVoiceRecorder, type VoiceStopPayload } from '@/hooks/useVoiceRecorder';
import { PhotoAttachmentPicker } from '@/citizen/components/PhotoAttachmentPicker';
import { LocationPicker } from '@/citizen/components/LocationPicker';
import { SubmissionSuccess } from '@/citizen/components/SubmissionSuccess';
import { saveMediaBlob } from '@/utils/mediaStorage';
import { computeFileFingerprint, formatBytes } from '@/utils/file';
import { formatDuration } from '@/utils/format';
import { uid } from '@/utils/cn';
import type { Complaint, GeoLocation, MediaAttachment } from '@/types';

const COPY = {
  en: {
    title: 'Public Service Accountability',
    subtitle: 'Report government office delays, staff unavailability, or misconduct. Photos are optional.',
    dept: 'Government Department',
    officeName: 'Government Office Name',
    officeLocation: 'Office Location / Address',
    subcategory: 'Problem Subcategory',
    description: 'Problem Description',
    voiceBtn: 'Record Voice (auto-stops after 4s silence)',
    stopBtn: 'Stop Recording',
    optionalPhoto: 'Optional Photo or Video Evidence',
    optionalDoc: 'Optional Supporting Document (PDF / Image / DOC)',
    confidential: 'Keep my identity confidential from the reported office',
    confidentialNote: 'The reported office will not independently investigate or close its own misconduct case.',
    reviewBtn: 'Review Before Submitting',
    editBtn: 'Edit Details',
    submitBtn: 'Submit Complaint',
    reviewTitle: 'Review Your Complaint',
  },
  te: {
    title: 'ప్రజా సేవా జవాబుదారీతనం',
    subtitle: 'ప్రభుత్వ కార్యాలయాల ఆలస్యం, సిబ్బంది అందుబాటులో లేకపోవడం లేదా దుష్ప్రవర్తనపై ఫిర్యాదు చేయండి. ఫోటో అవసరం లేదు.',
    dept: 'ప్రభుత్వ శాఖ',
    officeName: 'ప్రభుత్వ కార్యాలయం పేరు',
    officeLocation: 'కార్యాలయం చిరునామా',
    subcategory: 'సమస్య ఉప-వర్గం',
    description: 'సమస్య వివరణ',
    voiceBtn: 'వాయిస్ రికార్డ్ చేయండి (4 సెకన్ల నిశ్శబ్దం తర్వాత ఆగుతుంది)',
    stopBtn: 'రికార్డింగ్ ఆపండి',
    optionalPhoto: 'ఐచ్ఛిక ఫోటో లేదా వీడియో ఆధారం',
    optionalDoc: 'ఐచ్ఛిక సహాయక పత్రం (PDF / చిత్రం / DOC)',
    confidential: 'ఫిర్యాదు చేసిన కార్యాలయానికి నా గుర్తింపును గోప్యంగా ఉంచండి',
    confidentialNote: 'ఫిర్యాదు ఎదుర్కొంటున్న కార్యాలయం స్వయంగా తనపై విచారణ నిర్వహించదు.',
    reviewBtn: 'సమర్పించే ముందు సమీక్షించండి',
    editBtn: 'వివరాలు సవరించండి',
    submitBtn: 'ఫిర్యాదు సమర్పించండి',
    reviewTitle: 'మీ ఫిర్యాదును సమీక్షించండి',
  },
  hi: {
    title: 'लोक सेवा जवाबदेही',
    subtitle: 'सरकारी कार्यालयों में देरी, कर्मचारी अनुपलब्धता या दुर्व्यवहार की रिपोर्ट करें। फोटो अनिवार्य नहीं है।',
    dept: 'सरकारी विभाग',
    officeName: 'सरकारी कार्यालय का नाम',
    officeLocation: 'कार्यालय का स्थान / पता',
    subcategory: 'समस्या उप-श्रेणी',
    description: 'समस्या का विवरण',
    voiceBtn: 'आवाज़ रिकॉर्ड करें (4 सेकंड मौन के बाद स्वतः रुक जाएगा)',
    stopBtn: 'रिकॉर्डिंग रोकें',
    optionalPhoto: 'वैकल्पिक फोटो या वीडियो साक्ष्य',
    optionalDoc: 'वैकल्पिक सहायक दस्तावेज़ (PDF / छवि / DOC)',
    confidential: 'संबंधित कार्यालय से मेरी पहचान गोपनीय रखें',
    confidentialNote: 'संबंधित कार्यालय अपने विरुद्ध शिकायत की स्वतंत्र जांच या बंद नहीं करेगा।',
    reviewBtn: 'जमा करने से पहले समीक्षा करें',
    editBtn: 'विवरण संपादित करें',
    submitBtn: 'शिकायत दर्ज करें',
    reviewTitle: 'अपनी शिकायत की समीक्षा करें',
  },
};

export function PublicServiceReportPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const language = useAppStore((s) => s.language);
  const submitComplaint = useAppStore((s) => s.submitComplaint);
  const txt = COPY[language] ?? COPY.en;
  const catMeta = CATEGORY_MAP.public_service_accountability;
  const docInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<'form' | 'review'>('form');
  const [govDept, setGovDept] = useState<string>(GOVERNMENT_DEPARTMENTS_LIST[0]);
  const [officeName, setOfficeName] = useState('');
  const [officeLocationText, setOfficeLocationText] = useState('');
  const [subcategory, setSubcategory] = useState<string>(PUBLIC_SERVICE_SUBCATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<MediaAttachment[]>([]);
  const [documents, setDocuments] = useState<MediaAttachment[]>([]);
  const [location, setLocation] = useState<Partial<GeoLocation>>({});
  const [confidential, setConfidential] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<Complaint | null>(null);

  const handleVoiceAutoStop = useCallback((payload: VoiceStopPayload) => {
    if (payload.transcript) {
      setDescription((prev) => (prev ? `${prev} ${payload.transcript}` : payload.transcript));
    }
  }, []);

  const recorder = useVoiceRecorder(language, { onAutoStop: handleVoiceAutoStop });

  const handleDocUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const added: MediaAttachment[] = [];
    for (const file of Array.from(files).slice(0, 3 - documents.length)) {
      if (file.size > 10 * 1024 * 1024) {
        setError('Supporting document must be smaller than 10 MB.');
        continue;
      }
      const buf = await file.arrayBuffer();
      const fingerprint = await computeFileFingerprint(buf);
      const id = uid('DOC');
      const key = `doc-${id}`;
      const saved = await saveMediaBlob(key, file);
      added.push({
        id,
        name: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
        url: URL.createObjectURL(file),
        storageKey: saved ? key : undefined,
        fingerprint,
        capturedAt: new Date().toISOString(),
        timestampSource: 'uploaded',
        persisted: saved,
        kind: 'document',
      });
    }
    setDocuments((prev) => [...prev, ...added]);
  };

  const handleReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!officeName.trim()) {
      setError('Please enter the government office name.');
      return;
    }
    if (!location.district?.trim() || !location.mandal?.trim()) {
      setError('Please provide the district and mandal (manually or via map).');
      return;
    }
    if (description.trim().length < 8) {
      setError('Please describe the problem (at least 8 characters) by typing or recording voice.');
      return;
    }
    setError(null);
    setStep('review');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = () => {
    const officeId = buildNormalizedEntityId(
      'OFF',
      officeName.trim(),
      location.mandal?.trim() || '',
      location.district?.trim() || '',
    );

    const finalLocation: GeoLocation = {
      lat: location.lat ?? 16.5062,
      lng: location.lng ?? 80.648,
      state: location.state?.trim() || 'Andhra Pradesh',
      district: location.district?.trim() || '',
      mandal: location.mandal?.trim() || '',
      villageOrWard: location.villageOrWard?.trim() || location.locality?.trim() || '',
      landmark: officeLocationText.trim() || officeName.trim(),
      street: location.street?.trim() || officeLocationText.trim(),
      locality: location.locality?.trim() || undefined,
      pinCode: location.pinCode?.trim() || undefined,
      country: location.country?.trim() || 'India',
      source: location.source ?? 'manual',
    };

    const created = submitComplaint({
      title: `${subcategory} — ${officeName.trim()}`,
      description: description.trim(),
      voiceTranscript: recorder.transcript || undefined,
      category: 'public_service_accountability',
      categoryConfirmedByUser: true,
      inputMethod: recorder.transcript ? 'voice' : 'text',
      location: finalLocation,
      attachments: [...photos, ...documents],
      language,
      confidentialIdentity: confidential,
      publicServiceDetails: {
        governmentDepartment: govDept,
        officeName: officeName.trim(),
        officeId,
        officeLocationText: officeLocationText.trim() || finalLocation.villageOrWard,
        subcategory,
        confidentialIdentity: confidential,
        reportedOfficeBlockedFromSelfClose: true,
      },
    });
    setSubmitted(created);
  };

  if (submitted) return <SubmissionSuccess complaint={submitted} />;

  return (
    <div className="w-full space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => (step === 'review' ? setStep('form') : navigate('/citizen'))}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm font-bold text-[#176B43] hover:bg-[#E8F5ED]"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('common.back', 'Back')}
        </button>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card sm:p-6 space-y-6">
        <div className="flex items-center gap-3 border-b border-[#E2E8F0] pb-4">
          <img
            src={catMeta.image}
            alt={txt.title}
            className="h-14 w-14 shrink-0 rounded-xl border border-[#E2E8F0] object-cover"
          />
          <div>
            <h1 className="text-xl font-extrabold text-[#172033]">{txt.title}</h1>
            <p className="mt-0.5 text-xs text-[#64748B]">{txt.subtitle}</p>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-[#E8F5ED]/60 px-3.5 py-2.5 text-xs text-[#0E4F32]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{txt.confidentialNote}</span>
        </div>

        {step === 'review' ? (
          <div className="space-y-4">
            <h2 className="text-base font-extrabold text-[#172033]">{txt.reviewTitle}</h2>
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E2E8F0] bg-[#F7F9F8] p-4 text-xs sm:grid-cols-2">
              <div><span className="text-[#64748B]">{txt.dept}:</span> <strong className="block text-[#172033]">{govDept}</strong></div>
              <div><span className="text-[#64748B]">{txt.officeName}:</span> <strong className="block text-[#172033]">{officeName}</strong></div>
              <div><span className="text-[#64748B]">{txt.subcategory}:</span> <strong className="block text-[#172033]">{subcategory}</strong></div>
              <div><span className="text-[#64748B]">Location:</span> <strong className="block text-[#172033]">{[location.villageOrWard, location.mandal, location.district].filter(Boolean).join(', ')}</strong></div>
              <div className="sm:col-span-2"><span className="text-[#64748B]">{txt.description}:</span> <p className="mt-1 text-sm text-[#172033]">{description}</p></div>
              <div><span className="text-[#64748B]">Attachments:</span> <strong className="block text-[#172033]">{photos.length} media, {documents.length} doc(s) (optional)</strong></div>
              <div><span className="text-[#64748B]">Identity:</span> <strong className="block text-[#0E4F32]">{confidential ? 'Confidential' : 'Standard'}</strong></div>
            </div>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={() => setStep('form')} className="min-h-[46px] rounded-xl border border-[#CBD5E1] bg-white px-5 text-sm font-bold text-[#172033]">
                {txt.editBtn}
              </button>
              <button type="button" onClick={handleSubmit} className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#176B43] px-6 text-sm font-bold text-white hover:bg-[#0E4F32]">
                <Send className="h-4 w-4" /> {txt.submitBtn}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleReview} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="text-xs font-bold text-[#172033]">
                {txt.dept} *
                <select value={govDept} onChange={(e) => setGovDept(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm font-medium">
                  {GOVERNMENT_DEPARTMENTS_LIST.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </label>
              <label className="text-xs font-bold text-[#172033]">
                {txt.subcategory} *
                <select value={subcategory} onChange={(e) => setSubcategory(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm font-medium">
                  {PUBLIC_SERVICE_SUBCATEGORIES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
              <label className="text-xs font-bold text-[#172033]">
                {txt.officeName} *
                <input
                  value={officeName}
                  onChange={(e) => setOfficeName(e.target.value)}
                  placeholder="e.g., Tahsildar / MRO Office"
                  className="mt-1 h-10 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm"
                  required
                />
              </label>
              <label className="text-xs font-bold text-[#172033]">
                {txt.officeLocation}
                <input
                  value={officeLocationText}
                  onChange={(e) => setOfficeLocationText(e.target.value)}
                  placeholder="Street, landmark, floor or counter number"
                  className="mt-1 h-10 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm"
                />
              </label>
            </div>

            <LocationPicker value={location} onChange={(next) => setLocation((prev) => ({ ...prev, ...next }))} />

            {/* Description + Voice */}
            <div className="space-y-2 border-t border-[#E2E8F0] pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="ps-desc" className="text-sm font-bold text-[#172033]">{txt.description} *</label>
                <button
                  type="button"
                  onClick={() => (recorder.isRecording ? recorder.stop() : recorder.start())}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    recorder.isRecording ? 'bg-[#DC2626] text-white' : 'bg-[#E8F5ED] text-[#0E4F32] hover:bg-[#d5ecdf]'
                  }`}
                >
                  {recorder.isRecording ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                  {recorder.isRecording
                    ? `${txt.stopBtn} (${formatDuration(recorder.durationSec)})`
                    : txt.voiceBtn}
                </button>
              </div>
              {recorder.isRecording && recorder.silenceRemainingSec !== null && (
                <p className="text-[11px] font-semibold text-amber-700">
                  Silence detected — auto-stopping in {recorder.silenceRemainingSec}s
                </p>
              )}
              <textarea
                id="ps-desc"
                rows={4}
                maxLength={1500}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what happened, date/time of visit, and any pending application details..."
                className="w-full rounded-xl border border-[#CBD5E1] bg-[#F7F9F8] p-3.5 text-sm focus:border-[#176B43] focus:bg-white focus:outline-none"
                required
              />
            </div>

            {/* Optional photo/video */}
            <div className="border-t border-[#E2E8F0] pt-4">
              <PhotoAttachmentPicker attachments={photos} onChange={setPhotos} required={false} />
            </div>

            {/* Optional Supporting Document */}
            <div className="space-y-2 border-t border-[#E2E8F0] pt-4">
              <h3 className="text-sm font-bold text-[#172033]">{txt.optionalDoc}</h3>
              <input
                ref={docInputRef}
                type="file"
                accept=".pdf,.doc,.docx,image/*"
                multiple
                className="sr-only"
                onChange={(e) => { handleDocUpload(e.target.files); e.target.value = ''; }}
              />
              <button
                type="button"
                disabled={documents.length >= 3}
                onClick={() => docInputRef.current?.click()}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 text-xs font-bold text-[#172033] hover:border-[#176B43] disabled:opacity-50"
              >
                <Paperclip className="h-4 w-4 text-[#176B43]" /> Attach Document ({documents.length}/3)
              </button>
              {documents.length > 0 && (
                <div className="space-y-1.5">
                  {documents.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F7F9F8] px-3 py-2 text-xs">
                      <span className="flex items-center gap-2 truncate font-medium text-[#172033]">
                        <FileText className="h-4 w-4 text-[#176B43]" />
                        {doc.name} ({formatBytes(doc.sizeBytes)})
                      </span>
                      <button type="button" onClick={() => setDocuments((p) => p.filter((d) => d.id !== doc.id))} className="text-[#DC2626]">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <label className="flex items-start gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F7F9F8] p-3.5 text-xs font-semibold text-[#172033]">
              <input
                type="checkbox"
                checked={confidential}
                onChange={(e) => setConfidential(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#176B43]"
              />
              <span>{txt.confidential}</span>
            </label>

            {error && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-[#DC2626]">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#176B43] px-6 text-sm font-bold text-white hover:bg-[#0E4F32]"
            >
              <CheckCircle2 className="h-4 w-4" /> {txt.reviewBtn}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
