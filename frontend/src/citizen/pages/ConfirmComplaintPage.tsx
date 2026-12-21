import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  CheckCircle2,
  LocateFixed,
  MapPin,
  Printer,
  Send,
  Sparkles,
  Users,
  WifiOff,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { CATEGORIES, CATEGORY_MAP } from '@/demo/departments';
import { AP_LOCATIONS } from '@/demo/users';
import { buildSimulatedAnalysis } from '@/demo/mockAI';
import { IncidentMap } from '@/shared/IncidentMap';
import { ListenButton } from '@/shared/ListenButton';
import { PriorityBadge } from '@/shared/StatusBadge';
import type { Complaint, ComplaintCategoryId, GeoLocation } from '@/types';
import { formatDateTime } from '@/utils/format';

export function ConfirmComplaintPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const reportBuffer = useAppStore((s) => s.reportBuffer);
  const updateReportBuffer = useAppStore((s) => s.updateReportBuffer);
  const language = useAppStore((s) => s.language);
  const isOnline = useAppStore((s) => s.isOnline);
  const currentUser = useAppStore((s) => s.getCurrentUser());
  const departments = useAppStore((s) => s.departments);
  const officers = useAppStore((s) => s.officers);
  const complaints = useAppStore((s) => s.complaints);
  const incidents = useAppStore((s) => s.incidents);
  const settings = useAppStore((s) => s.settings);
  const submitComplaint = useAppStore((s) => s.submitComplaint);
  const saveDraft = useAppStore((s) => s.saveDraft);
  const enqueueOffline = useAppStore((s) => s.enqueueOfflineSubmission);

  const [categoryOverride, setCategoryOverride] = useState<ComplaintCategoryId | undefined>(reportBuffer.category);
  const [district, setDistrict] = useState(reportBuffer.location.district || 'Guntur');
  const [mandal, setMandal] = useState(reportBuffer.location.mandal || 'Guntur East');
  const [village, setVillage] = useState(reportBuffer.location.villageOrWard || 'Kothapeta');
  const [landmark, setLandmark] = useState(reportBuffer.location.landmark || '');
  const [lat, setLat] = useState(reportBuffer.location.lat ?? 16.3147);
  const [lng, setLng] = useState(reportBuffer.location.lng ?? 80.4475);
  const [locSource, setLocSource] = useState<GeoLocation['source']>(reportBuffer.location.source ?? 'manual');
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | undefined>();
  const [confirmedReal, setConfirmedReal] = useState(true);
  const [submitted, setSubmitted] = useState<Complaint | null>(null);
  const [offlineSaved, setOfflineSaved] = useState(false);

  const locationObj: GeoLocation = useMemo(
    () => ({ lat, lng, state: 'Andhra Pradesh', district, mandal, villageOrWard: village, landmark, source: locSource }),
    [lat, lng, district, mandal, village, landmark, locSource],
  );

  const analysis = useMemo(
    () =>
      buildSimulatedAnalysis({
        description: reportBuffer.description || reportBuffer.voiceTranscript || '',
        selectedCategory: categoryOverride,
        language,
        location: locationObj,
        departments,
        officers,
        complaints,
        incidents,
        settings,
      }),
    [reportBuffer.description, reportBuffer.voiceTranscript, categoryOverride, language, locationObj, departments, officers, complaints, incidents, settings],
  );

  const effectiveCategory = categoryOverride ?? analysis.suggestedCategory;
  const dept = departments.find((d) => d.id === analysis.suggestedDepartmentId);
  const distMeta = AP_LOCATIONS.find((d) => d.district === district) ?? AP_LOCATIONS[0];

  const handleDistrictChange = (nextDistrict: string) => {
    setDistrict(nextDistrict);
    const meta = AP_LOCATIONS.find((d) => d.district === nextDistrict);
    if (meta) {
      setMandal(meta.mandals[0].name);
      setVillage(meta.mandals[0].villages[0]);
      setLat(Math.round((meta.lat + meta.mandals[0].latOffset) * 10000) / 10000);
      setLng(Math.round((meta.lng + meta.mandals[0].lngOffset) * 10000) / 10000);
      setLocSource('manual');
    }
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('GPS is unavailable on this browser. Please select your location manually or on the map.');
      return;
    }
    setGpsStatus('Requesting device location...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(Math.round(pos.coords.latitude * 10000) / 10000);
        setLng(Math.round(pos.coords.longitude * 10000) / 10000);
        setLocSource('gps');
        setGpsStatus('Location captured via GPS.');
      },
      () => {
        setGpsStatus('Location permission declined. You can still pick your district/mandal or click on the map.');
      },
      { timeout: 8000 },
    );
  };

  const handleSubmit = () => {
    if (!isOnline) {
      const draft = saveDraft({
        id: reportBuffer.draftId,
        citizenId: currentUser?.id ?? 'cit-01',
        inputMethod: reportBuffer.inputMethod,
        description: reportBuffer.description || reportBuffer.voiceTranscript,
        voiceTranscript: reportBuffer.voiceTranscript,
        category: effectiveCategory,
        attachments: reportBuffer.attachments,
        location: locationObj,
        queuedOffline: true,
      });
      enqueueOffline(draft.id, {
        citizenId: draft.citizenId,
        inputMethod: draft.inputMethod,
        description: draft.description,
        voiceTranscript: draft.voiceTranscript,
        category: effectiveCategory,
        attachments: draft.attachments,
        location: locationObj,
      });
      setOfflineSaved(true);
      return;
    }

    const created = submitComplaint({
      description: reportBuffer.description || reportBuffer.voiceTranscript || `${CATEGORY_MAP[effectiveCategory].defaultLabel} issue`,
      voiceTranscript: reportBuffer.voiceTranscript || undefined,
      category: effectiveCategory,
      categoryConfirmedByUser: true,
      inputMethod: reportBuffer.inputMethod,
      location: locationObj,
      attachments: reportBuffer.attachments,
      joinIncidentId: selectedIncidentId,
      language,
    });
    setSubmitted(created);
  };

  if (offlineSaved) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-amber-200 bg-white p-8 text-center shadow-card">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-700">
          <WifiOff className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-extrabold text-[#172033]">Saved Offline &amp; Queued</h1>
        <p className="mt-2 text-sm text-[#475569]">
          Your complaint has <strong>NOT</strong> been officially submitted yet because you are offline. It is safely queued on your device and can be synced from Profile when connectivity returns.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/citizen/profile" className="inline-flex min-h-[48px] items-center rounded-2xl bg-[#176B43] px-6 py-2.5 text-sm font-bold text-white">
            View Offline Queue
          </Link>
          <Link to="/citizen" className="inline-flex min-h-[48px] items-center rounded-2xl border border-[#CBD5E1] px-6 py-2.5 text-sm font-bold text-[#172033]">
            Back Home
          </Link>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-emerald-200 bg-white p-6 shadow-card sm:p-8 print-card">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#E8F5ED] text-[#176B43]">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#172033]">
            {t('confirm.submittedTitle', 'Complaint Submitted!')}
          </h1>
          <p className="mt-1.5 text-sm text-[#64748B]">
            {t('confirm.submittedSubtitle', 'Keep this tracking ID to check progress and verify the repair.')}
          </p>
          <div className="mt-5 inline-block rounded-2xl border-2 border-[#176B43]/30 bg-[#E8F5ED] px-6 py-3">
            <span className="block text-xs font-semibold uppercase tracking-wide text-[#0E4F32]">Tracking ID</span>
            <span className="text-3xl font-extrabold tracking-tight text-[#0E4F32]">{submitted.id}</span>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-3 rounded-2xl border border-[#E2E8F0] bg-[#F7F9F8] p-4 text-sm">
          <div>
            <dt className="text-xs text-[#64748B]">Category</dt>
            <dd className="font-bold text-[#172033]">{CATEGORY_MAP[submitted.category].shortLabel}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#64748B]">Priority</dt>
            <dd><PriorityBadge priority={submitted.priority} /></dd>
          </div>
          <div>
            <dt className="text-xs text-[#64748B]">Location</dt>
            <dd className="font-semibold text-[#172033]">{submitted.location.villageOrWard}, {submitted.location.district}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#64748B]">Submitted</dt>
            <dd className="font-semibold text-[#172033]">{formatDateTime(submitted.createdAt)}</dd>
          </div>
          {submitted.incidentId && (
            <div className="col-span-2">
              <dt className="text-xs text-[#64748B]">Linked Community Incident</dt>
              <dd className="font-bold text-[#176B43]">{submitted.incidentId}</dd>
            </div>
          )}
        </dl>

        <div className="no-print mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            to={`/citizen/track/${submitted.id}`}
            className="inline-flex min-h-[50px] flex-1 items-center justify-center rounded-2xl bg-[#176B43] px-5 py-3 text-base font-bold text-white hover:bg-[#0E4F32]"
          >
            {t('confirm.trackNow', 'Track Complaint')}
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl border border-[#CBD5E1] bg-white px-5 py-3 text-sm font-bold text-[#172033] hover:bg-[#F7F9F8]"
          >
            <Printer className="h-4 w-4" />
            {t('confirm.printAck', 'Print Acknowledgement')}
          </button>
        </div>
        <div className="no-print mt-3 text-center">
          <Link to="/citizen" className="text-sm font-semibold text-[#176B43] hover:underline">
            {t('confirm.backHome', 'Back to Home')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-2 text-sm font-bold text-[#176B43] hover:bg-[#E8F5ED]"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('confirm.editDetails', 'Edit Details')}
        </button>
        <ListenButton
          text={`Confirm your complaint. Suggested category is ${CATEGORY_MAP[effectiveCategory].defaultLabel}. Assigned department is ${dept?.name ?? 'Municipal works'}. Location is ${village}, ${mandal}, ${district}. Tap Submit Complaint when ready.`}
        />
      </div>

      <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5 shadow-card sm:p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-[#172033]">{t('confirm.title', 'Confirm your complaint')}</h1>
          <p className="mt-1 text-sm text-[#64748B]">{t('confirm.subtitle', 'Check details and select a location before submitting.')}</p>
        </div>

        {/* Summary & Suggested AI classification */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
          <div className="md:col-span-5">
            <img
              src={reportBuffer.attachments[0]?.url || CATEGORY_MAP[effectiveCategory].image}
              alt={CATEGORY_MAP[effectiveCategory].defaultLabel}
              className="aspect-[4/3] w-full rounded-2xl border border-[#E2E8F0] object-cover bg-[#F1F5F3]"
            />
            {reportBuffer.attachments.length > 1 && (
              <p className="mt-1.5 text-xs text-[#64748B]">+ {reportBuffer.attachments.length - 1} more supporting photo(s)</p>
            )}
          </div>

          <div className="md:col-span-7 space-y-4">
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F7F9F8] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">Problem Description</p>
              <p className="mt-1 text-base text-[#172033]">
                {reportBuffer.description || reportBuffer.voiceTranscript || 'Photo report without additional text.'}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-emerald-200 bg-[#E8F5ED]/60 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#0E4F32]">
                  <Sparkles className="h-3.5 w-3.5" />
                  {t('confirm.aiSuggestedCategory', 'Suggested Category (Demo)')}
                </div>
                <select
                  value={effectiveCategory}
                  onChange={(e) => {
                    const next = e.target.value as ComplaintCategoryId;
                    setCategoryOverride(next);
                    updateReportBuffer({ category: next });
                  }}
                  aria-label="Confirm or change category"
                  className="mt-2 h-10 w-full rounded-xl border border-[#176B43]/30 bg-white px-2.5 text-sm font-bold text-[#172033]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>{c.defaultLabel}</option>
                  ))}
                </select>
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-3.5 space-y-1.5">
                <div className="text-xs font-semibold text-[#64748B]">{t('confirm.aiSuggestedDept', 'Assigned Department')}</div>
                <div className="text-sm font-bold text-[#172033]">{dept?.name ?? 'Public Infrastructure'}</div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#64748B]">{t('confirm.aiSuggestedPriority', 'Suggested Priority')}:</span>
                  <PriorityBadge priority={analysis.suggestedPriority} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Duplicate Community Incident Detection */}
        {analysis.duplicateCandidates.length > 0 && (
          <div className="rounded-2xl border-2 border-blue-200 bg-blue-50/70 p-4 space-y-3">
            <div className="flex items-start gap-2.5">
              <Users className="mt-0.5 h-5 w-5 shrink-0 text-[#2563EB]" />
              <div>
                <h2 className="text-base font-bold text-[#172033]">
                  {t('confirm.duplicateTitle', 'Similar active issue found nearby!')}
                </h2>
                <p className="text-sm text-[#475569]">
                  {t('confirm.duplicateDesc', 'Join the community incident so departments see everyone affected. Your unique complaint ID is always preserved.')}
                </p>
              </div>
            </div>
            <div className="space-y-2">
              {analysis.duplicateCandidates.map((cand) => {
                const inc = incidents.find((i) => i.id === cand.incidentId);
                const selected = selectedIncidentId === cand.incidentId;
                return (
                  <div
                    key={cand.incidentId}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-3 ${selected ? 'border-[#176B43] ring-2 ring-[#176B43]/20' : 'border-blue-200'}`}
                  >
                    <div>
                      <div className="text-sm font-bold text-[#172033]">
                        {cand.incidentId} · {inc?.title ?? cand.complaintId}
                      </div>
                      <div className="text-xs text-[#64748B]">
                        {cand.reasons.join(' · ')} ({Math.round(cand.score * 100)}% match)
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedIncidentId(selected ? undefined : cand.incidentId)}
                      className={`min-h-[40px] rounded-xl px-4 py-1.5 text-xs font-bold ${selected ? 'bg-[#176B43] text-white' : 'border border-[#176B43] text-[#176B43] hover:bg-[#E8F5ED]'}`}
                    >
                      {selected ? 'Joined ✓' : t('confirm.joinIncident', 'Join this incident')}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Location Section */}
        <section className="space-y-3 border-t border-[#E2E8F0] pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#172033]">
              <MapPin className="h-5 w-5 text-[#176B43]" />
              {t('confirm.locationTitle', 'Location Information (Optional GPS)')}
            </h2>
            <button
              type="button"
              onClick={handleUseGps}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#176B43] bg-[#E8F5ED] px-3.5 py-1.5 text-xs font-bold text-[#0E4F32] hover:bg-[#d5ecdf]"
            >
              <LocateFixed className="h-4 w-4" />
              {t('confirm.useGps', 'Use Current Location')}
            </button>
          </div>
          {gpsStatus && <p className="text-xs font-medium text-[#475569]">{gpsStatus}</p>}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <select
              aria-label="District"
              value={district}
              onChange={(e) => handleDistrictChange(e.target.value)}
              className="h-11 rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm font-medium"
            >
              {AP_LOCATIONS.map((d) => (
                <option key={d.district} value={d.district}>{d.district}</option>
              ))}
            </select>
            <select
              aria-label="Mandal"
              value={mandal}
              onChange={(e) => {
                setMandal(e.target.value);
                const m = distMeta.mandals.find((x) => x.name === e.target.value);
                if (m) setVillage(m.villages[0]);
              }}
              className="h-11 rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm font-medium"
            >
              {distMeta.mandals.map((m) => (
                <option key={m.name} value={m.name}>{m.name}</option>
              ))}
            </select>
            <input
              aria-label="Village or ward"
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              placeholder="Village / Ward"
              className="h-11 rounded-xl border border-[#CBD5E1] px-3 text-sm"
            />
            <input
              aria-label="Landmark"
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              placeholder={t('confirm.landmark', 'Nearby Landmark (optional)')}
              className="h-11 rounded-xl border border-[#CBD5E1] px-3 text-sm"
            />
          </div>

          <IncidentMap
            complaints={complaints.slice(0, 10)}
            selectedCenter={{ lat, lng }}
            pickMode
            onPickLocation={(nLat, nLng) => {
              setLat(nLat);
              setLng(nLng);
              setLocSource('map');
            }}
            heightClass="h-[240px]"
          />
          <p className="text-xs text-[#64748B]">
            Tap anywhere on the map to adjust the pin. Selected coordinates (demo): {lat.toFixed(4)}, {lng.toFixed(4)}
          </p>
        </section>

        <label className="flex items-start gap-2.5 text-sm text-[#475569]">
          <input
            type="checkbox"
            checked={confirmedReal}
            onChange={(e) => setConfirmedReal(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-[#CBD5E1] accent-[#176B43]"
          />
          <span>I confirm this is a demonstration report representing a real type of civic issue.</span>
        </label>

        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            disabled={!confirmedReal}
            onClick={handleSubmit}
            className="inline-flex min-h-[54px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#176B43] px-6 py-3.5 text-lg font-bold text-white shadow-sm transition hover:bg-[#0E4F32] disabled:opacity-50"
          >
            <Send className="h-5 w-5" />
            {isOnline ? t('confirm.submit', 'Submit Complaint') : t('confirm.saveOffline', 'Save Offline Draft')}
          </button>
        </div>
      </div>
    </div>
  );
}
