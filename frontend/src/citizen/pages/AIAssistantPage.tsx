import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Globe, MessageCircle, Mic, PenLine } from 'lucide-react';

export function AIAssistantPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="w-full space-y-6">
      <div>
        <button
          type="button"
          onClick={() => navigate('/citizen')}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-bold text-[#176B43] hover:bg-[#E8F5ED]"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('common.back', 'Back')}
        </button>
      </div>

      <div className="mx-auto max-w-4xl space-y-6 pb-8">
        <div className="space-y-2 text-center">
          <h1 className="text-3xl font-extrabold text-[#172033]">
            {t('help.title', 'Help and Support')}
          </h1>
          <p className="text-sm leading-relaxed text-[#475569]">
            Need help using JANASEVA AI? Use the quick guides below or click the assistant button at the bottom-right corner anytime to chat.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-3">
          <Link
            to="/citizen/report/voice"
            className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card transition hover:border-[#176B43]"
          >
            <Mic className="h-6 w-6 text-[#176B43]" />
            <h2 className="mt-3 text-sm font-bold text-[#0E4F32]">Speak Your Problem</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
              Record your complaint in Telugu, Hindi, or English and attach a photo and location.
            </p>
          </Link>

          <Link
            to="/citizen/report/text"
            className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card transition hover:border-[#176B43]"
          >
            <PenLine className="h-6 w-6 text-[#176B43]" />
            <h2 className="mt-3 text-sm font-bold text-[#0E4F32]">Tell Your Problem</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
              Write your issue clearly, choose a category, capture a photo, and pinpoint the location.
            </p>
          </Link>

          <Link
            to="/citizen/complaints/table"
            className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-card transition hover:border-[#176B43]"
          >
            <Globe className="h-6 w-6 text-[#176B43]" />
            <h2 className="mt-3 text-sm font-bold text-[#0E4F32]">Track &amp; Verify</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
              Check progress on all your grievances, filter by status, or confirm resolved repairs.
            </p>
          </Link>
        </div>

        <p className="flex items-center justify-center gap-2 pt-2 text-xs text-[#64748B]">
          <MessageCircle className="h-4 w-4 text-[#176B43]" />
          Tap the floating chat icon in the bottom-right corner to talk with our Help Bot from any page.
        </p>
      </div>
    </div>
  );
}
