import { useCallback, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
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
  EDUCATION_INSTITUTION_TYPES,
  EDUCATION_SUBCATEGORIES,
  buildNormalizedEntityId,
  detectUrgentSafetyException,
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
    title: 'Education & Student Welfare',
    subtitle: 'Students, parents, guardians, and staff can report issues in government schools, colleges, and hostels. Photos are optional.',
    privacyNote: 'Student identity is protected. Avoid entering student names or phone numbers in the description.',
    instType: 'Institution Type',
    instName: 'Institution Name',
    instAddress: 'Institution Address',
    group: 'Issue Area',
    subcategory: 'Problem Subcategory',
    obsDate: 'Date of Observation',
    description: 'Problem Description',
    voiceBtn: 'Record Voice (auto-stops after 4s silence)',
    stopBtn: 'Stop Recording',
    optionalDoc: 'Optional Supporting Document (PDF / Image / DOC)',
    confidential: 'Keep reporter identity confidential (recommended for students)',
    manualEsc: 'Small institution (<100 students): request manual supervisory review',
    reviewBtn: 'Review Before Submitting',
    editBtn: 'Edit Details',
    submitBtn: 'Submit Complaint',
    reviewTitle: 'Review Your Report',
  },
  te: {
    title: 'విద్య & విద్యార్థి సంక్షేమం',
    subtitle: 'ప్రభుత్వ పాఠశాలలు, కళాశాలలు మరియు హాస్టళ్లలోని సమస్యలను విద్యార్థులు, తల్లిదండ్రులు మరియు సిబ్బంది నివేదించవచ్చు. ఫోటో అవసరం లేదు.',
    privacyNote: 'విద్యార్థి గుర్తింపు సురక్షితంగా ఉంచబడుతుంది. వివరణలో విద్యార్థి పేర్లు లేదా ఫోన్ నంబర్లు రాయకండి.',
    instType: 'విద్యా సంస్థ రకం',
    instName: 'విద్యా సంస్థ పేరు',
    instAddress: 'సంస్థ చిరునామా',
    group: 'సమస్య విభాగం',
    subcategory: 'సమస్య ఉప-వర్గం',
    obsDate: 'గమనించిన తేదీ',
    description: 'సమస్య వివరణ',
    voiceBtn: 'వాయిస్ రికార్డ్ చేయండి (4 సెకన్ల నిశ్శబ్దం తర్వాత ఆగుతుంది)',
    stopBtn: 'రికార్డింగ్ ఆపండి',
    optionalDoc: 'ఐచ్ఛిక సహాయక పత్రం (PDF / చిత్రం / DOC)',
    confidential: 'ఫిర్యాదుదారు గుర్తింపును గోప్యంగా ఉంచండి (విద్యార్థులకు సిఫార్సు చేయబడింది)',
    manualEsc: 'చిన్న విద్యా సంస్థ (<100 మంది విద్యార్థులు): మాన్యువల్ సమీక్ష కోరండి',
    reviewBtn: 'సమర్పించే ముందు సమీక్షించండి',
    editBtn: 'వివరాలు సవరించండి',
    submitBtn: 'ఫిర్యాదు సమర్పించండి',
    reviewTitle: 'మీ ఫిర్యాదును సమీక్షించండి',
  },
  hi: {
    title: 'शिक्षा एवं छात्र कल्याण',
    subtitle: 'छात्र, अभिभावक और कर्मचारी सरकारी स्कूलों, कॉलेजों और छात्रावासों की समस्याएँ दर्ज कर सकते हैं। फोटो अनिवार्य नहीं है।',
    privacyNote: 'छात्र की पहचान सुरक्षित रखी जाती है। विवरण में छात्र के नाम या फोन नंबर न लिखें।',
    instType: 'संस्थान का प्रकार',
    instName: 'संस्थान का नाम',
    instAddress: 'संस्थान का पता',
    group: 'समस्या क्षेत्र',
    subcategory: 'समस्या उप-श्रेणी',
    obsDate: 'अवलोकन की तिथि',
    description: 'समस्या का विवरण',
    voiceBtn: 'आवाज़ रिकॉर्ड करें (4 सेकंड मौन के बाद स्वतः रुक जाएगा)',
    stopBtn: 'रिकॉर्डिंग रोकें',
    optionalDoc: 'वैकल्पिक सहायक दस्तावेज़ (PDF / छवि / DOC)',
    confidential: 'रिपोर्टर की पहचान गोपनीय रखें (छात्रों के लिए अनुशंसित)',
    manualEsc: 'छोटा संस्थान (<100 छात्र): मैन्युअल पर्यवेक्षी समीक्षा का अनुरोध करें',
    reviewBtn: 'जमा करने से पहले समीक्षा करें',
    editBtn: 'विवरण संपादित करें',
    submitBtn: 'शिकायत दर्ज करें',
    reviewTitle: 'अपनी रिपोर्ट की समीक्षा करें',
  },
};

export function EducationWelfareReportPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const language = useAppStore((s) => s.language);
  const submitComplaint = useAppStore((s) => s.submitComplaint);
  const txt = COPY[language] ?? COPY.en;
  const catMeta = CATEGORY_MAP.education_welfare;
  const docInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<'form' | 'review'>('form');
  const [institutionType, setInstitutionType] = useState<string>(EDUCATION_INSTITUTION_TYPES[0]);
  const [institutionName, setInstitutionName] = useState('');
  const [institutionAddress, setInstitutionAddress] = useState('');
  const [group, setGroup] = useState<'infrastructure' | 'food_nutrition' | 'educational_service'>('infrastructure');
  const [subcategory, setSubcategory] = useState<string>(EDUCATION_SUBCATEGORIES.infrastructure[0]);
  const [dateOfObservation, setDateOfObservation] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<MediaAttachment[]>([]);
  const [documents, setDocuments] = useState<MediaAttachment[]>([]);
  const [location, setLocation] = useState<Partial<GeoLocation>>({});
  const [confidential, setConfidential] = useState(true);
  const [smallInstManualEsc, setSmallInstManualEsc] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<Complaint | null>(null);

  const urgentCheck = detectUrgentSafetyException({ subcategory, description });

  const handleVoiceAutoStop = useCallback((payload: VoiceStopPayload) => {
    if (payload.transcript) {
      setDescription((prev) => (prev ? `${prev} ${payload.transcript}` : payload.transcript));
    }
  }, []);

  const recorder = useVoiceRecorder(language, { onAutoStop: handleVoiceAutoStop });

  const handleGroupChange = (nextGroup: 'infrastructure' | 'food_nutrition' | 'educational_service') => {
    setGroup(nextGroup);
    setSubcategory(EDUCATION_SUBCATEGORIES[nextGroup][0]);
  };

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
    if (!institutionName.trim()) {
      setError('Please enter the institution name.');
      return;
    }
    if (!location.district?.trim() || !location.mandal?.trim()) {
      setError('Please provide the district and mandal.');
      return;
    }
    if (description.trim().length < 8) {
      setError('Please describe the problem (at least 8 characters).');
      return;
    }
    setError(null);
    setStep('review');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = () => {
    const institutionId = buildNormalizedEntityId(
      'EDU',
      institutionName.trim(),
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
      landmark: institutionAddress.trim() || institutionName.trim(),
      street: location.street?.trim() || institutionAddress.trim(),
      locality: location.locality?.trim() || undefined,
      pinCode: location.pinCode?.trim() || undefined,
      country: location.country?.trim() || 'India',
      source: location.source ?? 'manual',
    };

    const created = submitComplaint({
      title: `${subcategory} — ${institutionName.trim()}`,
      description: description.trim(),
      voiceTranscript: recorder.transcript || undefined,
      category: 'education_welfare',
      categoryConfirmedByUser: true,
      inputMethod: recorder.transcript ? 'voice' : 'text',
      location: finalLocation,
      attachments: [...photos, ...documents],
      language,
      confidentialIdentity: confidential,
      isUrgentSafetyCase: urgentCheck.isUrgent,
      manualEscalationRequested: smallInstManualEsc,
      educationDetails: {
        institutionType,
        institutionName: institutionName.trim(),
        institutionId,
        institutionAddress: institutionAddress.trim() || finalLocation.villageOrWard,
        subcategoryGroup: group,
        subcategory,
        dateOfObservation,
        confidentialIdentity: confidential,
        urgentSafetyException: urgentCheck.isUrgent,
        urgentReason: urgentCheck.reason,
        smallInstitutionManualEscalation: smallInstManualEsc,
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

        <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 text-xs text-blue-900">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]" />
          <span>{txt.privacyNote}</span>
        </div>

        {urgentCheck.isUrgent && (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-[#DC2626]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{urgentCheck.reason}</span>
          </div>
        )}

        {step === 'review' ? (
          <div className="space-y-4">
            <h2 className="text-base font-extrabold text-[#172033]">{txt.reviewTitle}</h2>
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E2E8F0] bg-[#F7F9F8] p-4 text-xs sm:grid-cols-2">
              <div><span className="text-[#64748B]">{txt.instType}:</span> <strong className="block text-[#172033]">{institutionType}</strong></div>
              <div><span className="text-[#64748B]">{txt.instName}:</span> <strong className="block text-[#172033]">{institutionName}</strong></div>
              <div><span className="text-[#64748B]">{txt.subcategory}:</span> <strong className="block text-[#172033]">{subcategory}</strong></div>
              <div><span className="text-[#64748B]">{txt.obsDate}:</span> <strong className="block text-[#172033]">{dateOfObservation}</strong></div>
              <div className="sm:col-span-2"><span className="text-[#64748B]">{txt.description}:</span> <p className="mt-1 text-sm text-[#172033]">{description}</p></div>
              <div><span className="text-[#64748B]">Escalation Path:</span> <strong className="block text-[#0E4F32]">{urgentCheck.isUrgent ? 'Immediate Confidential Safety Review' : smallInstManualEsc ? 'Manual Supervisory Review' : 'Standard Collective Tracking (100 threshold)'}</strong></div>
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
                {txt.instType} *
                <select value={institutionType} onChange={(e) => setInstitutionType(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm font-medium">
                  {EDUCATION_INSTITUTION_TYPES.map((it) => <option key={it} value={it}>{it}</option>)}
                </select>
              </label>
              <label className="text-xs font-bold text-[#172033]">
                {txt.obsDate} *
                <input type="date" value={dateOfObservation} onChange={(e) => setDateOfObservation(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm" required />
              </label>
              <label className="text-xs font-bold text-[#172033]">
                {txt.instName} *
                <input value={institutionName} onChange={(e) => setInstitutionName(e.target.value)} placeholder="e.g., ZPHS High School" className="mt-1 h-10 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm" required />
              </label>
              <label className="text-xs font-bold text-[#172033]">
                {txt.instAddress}
                <input value={institutionAddress} onChange={(e) => setInstitutionAddress(e.target.value)} placeholder="Campus road or landmark" className="mt-1 h-10 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm" />
              </label>
              <label className="text-xs font-bold text-[#172033]">
                {txt.group} *
                <select value={group} onChange={(e) => handleGroupChange(e.target.value as typeof group)} className="mt-1 h-10 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm font-medium">
                  <option value="infrastructure">Infrastructure Problems</option>
                  <option value="food_nutrition">Food &amp; Nutrition Problems</option>
                  <option value="educational_service">Educational Service Problems</option>
                </select>
              </label>
              <label className="text-xs font-bold text-[#172033]">
                {txt.subcategory} *
                <select value={subcategory} onChange={(e) => setSubcategory(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm font-medium">
                  {EDUCATION_SUBCATEGORIES[group].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
            </div>

            <LocationPicker value={location} onChange={(next) => setLocation((prev) => ({ ...prev, ...next }))} />

            {/* Description + Voice */}
            <div className="space-y-2 border-t border-[#E2E8F0] pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="edu-desc" className="text-sm font-bold text-[#172033]">{txt.description} *</label>
                <button
                  type="button"
                  onClick={() => (recorder.isRecording ? recorder.stop() : recorder.start())}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    recorder.isRecording ? 'bg-[#DC2626] text-white' : 'bg-[#E8F5ED] text-[#0E4F32] hover:bg-[#d5ecdf]'
                  }`}
                >
                  {recorder.isRecording ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                  {recorder.isRecording ? `${txt.stopBtn} (${formatDuration(recorder.durationSec)})` : txt.voiceBtn}
                </button>
              </div>
              {recorder.isRecording && recorder.silenceRemainingSec !== null && (
                <p className="text-[11px] font-semibold text-amber-700">
                  Silence detected — auto-stopping in {recorder.silenceRemainingSec}s
                </p>
              )}
              <textarea
                id="edu-desc"
                rows={4}
                maxLength={1500}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the issue observed (do not include student personal names or phone numbers)..."
                className="w-full rounded-xl border border-[#CBD5E1] bg-[#F7F9F8] p-3.5 text-sm focus:border-[#176B43] focus:bg-white focus:outline-none"
                required
              />
            </div>

            <div className="border-t border-[#E2E8F0] pt-4">
              <PhotoAttachmentPicker attachments={photos} onChange={setPhotos} required={false} />
            </div>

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

            <div className="space-y-2">
              <label className="flex items-start gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F7F9F8] p-3.5 text-xs font-semibold text-[#172033]">
                <input type="checkbox" checked={confidential} onChange={(e) => setConfidential(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#176B43]" />
                <span>{txt.confidential}</span>
              </label>
              <label className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 text-xs font-semibold text-amber-900">
                <input type="checkbox" checked={smallInstManualEsc} onChange={(e) => setSmallInstManualEsc(e.target.checked)} className="mt-0.5 h-4 w-4 accent-amber-600" />
                <span>{txt.manualEsc}</span>
              </label>
            </div>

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
