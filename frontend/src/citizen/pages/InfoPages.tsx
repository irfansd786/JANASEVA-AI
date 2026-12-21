import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, FileCheck, Lock, Shield } from 'lucide-react';

export function AboutPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="w-full space-y-6">
      <div>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-bold text-[#176B43] hover:bg-[#E8F5ED]"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('common.back', 'Back')}
        </button>
      </div>

      <div className="mx-auto max-w-4xl space-y-6 pb-8">
        <h1 className="text-center text-3xl font-extrabold text-[#172033]">
          {t('footer.about', 'About JANASEVA AI')}
        </h1>

        <div className="space-y-3 text-center">
          <p className="text-base leading-relaxed text-[#475569]">
            <strong>JANASEVA AI</strong> is an accessible, multilingual citizen grievance platform built to make reporting everyday civic issues effortless. Citizens can describe problems by voice or text in <strong>Telugu, Hindi, or English</strong>, capture real photographs using their device camera, and pinpoint locations accurately on an interactive map.
          </p>
          <p className="text-sm leading-relaxed text-[#475569]">
            Every complaint moves through a transparent lifecycle from registration to officer action, resolution evidence upload, and citizen verification — empowering communities to confirm repairs or reopen unresolved issues so civic accountability stays visible.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card">
            <h2 className="text-sm font-bold text-[#0E4F32]">Accessible Reporting</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">Voice recording with stop commands and 4-second silence detection, real camera capture, and guided text entry.</p>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card">
            <h2 className="text-sm font-bold text-[#0E4F32]">Location Precision</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">High-accuracy GPS detection with reverse geocoding and manual address-to-map synchronization.</p>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card">
            <h2 className="text-sm font-bold text-[#0E4F32]">Transparent Tracking</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">Clear stage-by-stage timeline, before/after verification, and citizen-controlled reopening.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TermsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="w-full space-y-6">
      <div>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-bold text-[#176B43] hover:bg-[#E8F5ED]"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('common.back', 'Back')}
        </button>
      </div>

      <div className="mx-auto max-w-4xl space-y-5 pb-8">
        <div className="flex items-center justify-center gap-2.5">
          <FileCheck className="h-7 w-7 text-[#176B43]" />
          <h1 className="text-center text-3xl font-extrabold text-[#172033]">Terms and Conditions</h1>
        </div>
        <p className="text-center text-sm leading-relaxed text-[#475569]">
          By using JANASEVA AI, you agree to submit accurate descriptions, genuine photographs, and honest location details related to public civic issues.
        </p>
        <ul className="list-disc space-y-2.5 pl-6 text-sm leading-relaxed text-[#475569]">
          <li><strong>Responsible Use:</strong> Do not upload abusive, misleading, or unrelated photographs or personal data belonging to others.</li>
          <li><strong>Prototype Scope:</strong> This version runs locally in your browser for Innovision AP 2026 demonstration purposes and is not an official government portal.</li>
          <li><strong>Citizen Verification:</strong> Please inspect resolution photographs honestly before marking an issue as Solved or reopening it with a clear reason.</li>
          <li><strong>Data Retention:</strong> Local browser data persists on your device until cleared by you or reset by an administrator.</li>
        </ul>
      </div>
    </div>
  );
}

export function SecurityPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="w-full space-y-6">
      <div>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-bold text-[#176B43] hover:bg-[#E8F5ED]"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('common.back', 'Back')}
        </button>
      </div>

      <div className="mx-auto max-w-4xl space-y-5 pb-8">
        <div className="flex items-center justify-center gap-2.5">
          <Lock className="h-7 w-7 text-[#176B43]" />
          <h1 className="text-center text-3xl font-extrabold text-[#172033]">Security</h1>
        </div>
        <p className="text-center text-sm leading-relaxed text-[#475569]">
          JANASEVA AI is designed with transparency and minimal data exposure across browser permissions and local storage.
        </p>
        <ul className="list-disc space-y-2.5 pl-6 text-sm leading-relaxed text-[#475569]">
          <li><strong>Permission-Gated Hardware Access:</strong> Microphone, camera, and geolocation are requested only on direct user action and all active media tracks are stopped immediately after capture or closing.</li>
          <li><strong>Local Storage Isolation:</strong> Login sessions are scoped per tab using <code>SessionStorage</code>. Complaint records live in <code>LocalStorage</code>, and real photos/voice blobs are stored in <code>IndexedDB</code> rather than large Base64 payloads.</li>
          <li><strong>Simulated Authentication Notice:</strong> The current prototype uses simulated verification code <code>123456</code> without a backend server. Do not enter real passwords or sensitive personal documents.</li>
          <li><strong>Production Readiness:</strong> Role-based authentication, TLS encryption, server-side validation, and secure object storage are recommended before live public deployment.</li>
        </ul>
      </div>
    </div>
  );
}

export function PrivacyPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="w-full space-y-6">
      <div>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-bold text-[#176B43] hover:bg-[#E8F5ED]"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('common.back', 'Back')}
        </button>
      </div>

      <div className="mx-auto max-w-4xl space-y-5 pb-8">
        <div className="flex items-center justify-center gap-2.5">
          <Shield className="h-7 w-7 text-[#176B43]" />
          <h1 className="text-center text-3xl font-extrabold text-[#172033]">{t('footer.privacy', 'Privacy')}</h1>
        </div>
        <p className="text-center text-sm leading-relaxed text-[#475569]">
          All complaint records, drafts, and account details created in this Citizen Portal are stored strictly inside your own browser (<code>LocalStorage</code>, <code>SessionStorage</code>, and <code>IndexedDB</code> for voice recordings and photographs).
        </p>
        <ul className="list-disc space-y-2.5 pl-6 text-sm leading-relaxed text-[#475569]">
          <li>Microphone and camera permissions are requested only when you tap Speak Your Problem or Take Photo, and media tracks are released as soon as you finish.</li>
          <li>Location permission is optional. Reverse and forward geocoding query OpenStreetMap Nominatim only when you request location lookup or enter address details.</li>
          <li>No real SMS, external database, or paid third-party AI API receives your personal information.</li>
        </ul>
      </div>
    </div>
  );
}
