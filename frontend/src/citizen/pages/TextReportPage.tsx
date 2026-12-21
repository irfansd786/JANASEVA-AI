import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Mic, Save, Send } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { CATEGORIES, CATEGORY_MAP } from '@/demo/departments';
import { PhotoAttachmentPicker } from '@/citizen/components/PhotoAttachmentPicker';
import { LocationPicker } from '@/citizen/components/LocationPicker';
import { SubmissionSuccess } from '@/citizen/components/SubmissionSuccess';
import { cn } from '@/utils/cn';
import type { Complaint, ComplaintCategoryId, GeoLocation, MediaAttachment } from '@/types';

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

export function TextReportPage() {
  const { categoryId } = useParams();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const language = useAppStore((s) => s.language);
  const currentUser = useAppStore((s) => s.getCurrentUser());
  const reportBuffer = useAppStore((s) => s.reportBuffer);
  const updateReportBuffer = useAppStore((s) => s.updateReportBuffer);
  const saveDraft = useAppStore((s) => s.saveDraft);
  const submitComplaint = useAppStore((s) => s.submitComplaint);

  const preselectedCat = categoryId && categoryId in CATEGORY_MAP
    ? (categoryId as ComplaintCategoryId)
    : undefined;

  const [category, setCategory] = useState<ComplaintCategoryId | undefined>(
    preselectedCat ?? reportBuffer.category,
  );
  const [description, setDescription] = useState(reportBuffer.description || '');
  const [photos, setPhotos] = useState<MediaAttachment[]>(
    reportBuffer.attachments.filter((a) => a.kind === 'photo' || a.kind === 'video'),
  );
  const [location, setLocation] = useState<Partial<GeoLocation>>(reportBuffer.location || {});
  const [descError, setDescError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [draftMsg, setDraftMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<Complaint | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (preselectedCat) setCategory(preselectedCat);
  }, [preselectedCat]);

  useEffect(() => {
    updateReportBuffer({ description, category, attachments: photos, location });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [description, category, photos, location]);

  const missingLocKeys = REQUIRED_LOC_KEYS.filter((k) => !String(location[k] ?? '').trim());
  const isFormReady =
    description.trim().length >= 8 &&
    photos.length > 0 &&
    missingLocKeys.length === 0;

  const handleSaveDraft = () => {
    const saved = saveDraft({
      id: reportBuffer.draftId,
      citizenId: currentUser?.id ?? '',
      inputMethod: 'text',
      description,
      category,
      attachments: photos,
      location,
    });
    updateReportBuffer({ draftId: saved.id });
    setDraftMsg(t('text.draftSaved', 'Draft saved on this device.'));
    setTimeout(() => setDraftMsg(null), 3500);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const nextFieldErrors: Record<string, string> = {};
    let hasErr = false;

    if (description.trim().length < 8) {
      setDescError(t('text.validationDesc', 'Please enter a complaint description (at least 8 characters).'));
      hasErr = true;
    } else {
      setDescError(null);
    }

    if (photos.length === 0) {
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
      description: description.trim(),
      category,
      categoryConfirmedByUser: Boolean(category),
      inputMethod: 'text',
      location: finalLocation,
      attachments: photos,
      language,
    });
    setSubmitted(created);
    setSubmitting(false);
  };

  if (submitted) {
    return <SubmissionSuccess complaint={submitted} />;
  }

  const preCatMeta = preselectedCat ? CATEGORY_MAP[preselectedCat] : undefined;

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

        <button
          type="button"
          onClick={() => navigate('/citizen/report/voice')}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#E8F5ED] px-3.5 text-xs font-bold text-[#0E4F32] hover:bg-[#d5ecdf]"
        >
          <Mic className="h-4 w-4" />
          {t('home.speakTitle', 'Speak Your Problem')}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card sm:p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4">
          <div className="flex items-center gap-3">
            {preCatMeta && (
              <img
                src={preCatMeta.image}
                alt={t(preCatMeta.labelKey, preCatMeta.defaultLabel)}
                className="h-12 w-12 shrink-0 rounded-xl border border-[#E2E8F0] object-cover"
              />
            )}
            <div>
              <h1 className="text-xl font-extrabold text-[#172033]">
                {preCatMeta ? t(preCatMeta.labelKey, preCatMeta.defaultLabel) : t('text.title', 'Tell Your Problem')}
              </h1>
              <p className="mt-0.5 text-xs text-[#64748B]">
                {t('text.subtitle', 'All marked fields (*) and a photograph are required before submitting.')}
              </p>
            </div>
          </div>
        </div>

        {/* Category selector when not pre-selected via route */}
        {!preCatMeta && (
          <div className="max-w-md">
            <label htmlFor="cat-select" className="mb-1 block text-xs font-bold text-[#172033]">
              {t('text.categoryLabel', 'Category')} <span className="font-normal text-[#94A3B8]">({t('common.optional', 'Optional')})</span>
            </label>
            <select
              id="cat-select"
              value={category ?? ''}
              onChange={(e) => setCategory((e.target.value || undefined) as ComplaintCategoryId | undefined)}
              className="h-10 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm font-medium text-[#172033] focus:border-[#176B43] focus:outline-none"
            >
              <option value="">{t('text.categoryPlaceholder', 'Choose a category')}</option>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {t(c.labelKey, c.defaultLabel)}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Problem Description */}
        <div className="space-y-1.5">
          <label htmlFor="text-description" className="block text-sm font-bold text-[#172033]">
            {t('text.descriptionLabel', 'Problem Description')} <span className="text-[#DC2626]">*</span>
          </label>
          <textarea
            id="text-description"
            rows={4}
            maxLength={1500}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (e.target.value.trim().length >= 8) setDescError(null);
            }}
            placeholder={t('text.placeholder', 'Describe what the problem is and where it is located...')}
            className={`w-full rounded-xl border p-3.5 text-sm text-[#172033] focus:outline-none ${
              descError ? 'border-2 border-[#DC2626] bg-red-50/50' : 'border-[#CBD5E1] bg-[#F7F9F8] focus:border-[#176B43] focus:bg-white'
            }`}
          />
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>{descError ? <span className="font-semibold text-[#DC2626]">{descError}</span> : ' '}</span>
            <span>{description.length} / 1500</span>
          </div>
        </div>

        {/* Photograph (REQUIRED) */}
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

        {/* Real Location Detection & Auto-Map */}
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

        {draftMsg && (
          <p role="status" className="rounded-xl bg-[#E8F5ED] px-4 py-2 text-xs font-semibold text-[#0E4F32]">
            {draftMsg}
          </p>
        )}

        <div className="flex flex-col gap-3 border-t border-[#E2E8F0] pt-4 sm:flex-row">
          <button
            type="button"
            onClick={handleSaveDraft}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-[#CBD5E1] bg-white px-5 py-2.5 text-sm font-bold text-[#172033] hover:bg-[#F7F9F8]"
          >
            <Save className="h-4 w-4 text-[#64748B]" />
            {t('text.saveDraft', 'Save Draft')}
          </button>
          <button
            type="submit"
            className={cn(
              'inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-2xl px-8 py-3 text-base font-bold transition',
              isFormReady
                ? 'border border-[#22C55E] bg-[#4ADE80] text-[#052E16] shadow-sm hover:bg-[#22C55E] hover:text-white'
                : 'border border-[#86EFAC] bg-[#DCFCE7] text-[#14532D] hover:bg-[#BBF7D0]',
            )}
          >
            <Send className="h-4 w-4" />
            {t('text.submit', 'Submit Complaint')}
          </button>
        </div>
      </form>
    </div>
  );
}
