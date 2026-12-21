import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Globe, Info, KeyRound, Phone, UserPlus } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { DEMO_OTP } from '@/demo/users';
import { verifyDemoOtp } from '@/demo/mockAuth';
import { BrandLogo } from '@/shared/BrandLogo';

export function CitizenLoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const loginAsCitizen = useAppStore((s) => s.loginAsCitizenByMobile);
  const citizens = useAppStore((s) => s.citizens);

  const [step, setStep] = useState<'mobile' | 'otp'>('mobile');
  const [mobile, setMobile] = useState('');
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = window.setInterval(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [countdown]);

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const clean = mobile.replace(/\D/g, '');
    if (clean.length !== 10) {
      setError(t('auth.invalidMobile', 'Please enter a valid 10-digit mobile number.'));
      return;
    }
    const found = citizens.find((c) => c.mobile === clean);
    if (!found) {
      setError(t('auth.notRegistered', 'No account found for this mobile number. Please register first.'));
      return;
    }
    setStep('otp');
    setCountdown(30);
    setDigits(['', '', '', '', '', '']);
    setTimeout(() => inputRefs.current[0]?.focus(), 80);
  };

  const handleDigitChange = (index: number, value: string) => {
    setError(null);
    const clean = value.replace(/\D/g, '');
    // If box is already filled, require user to delete it first instead of shifting/changing other boxes
    if (digits[index] !== '' && clean.length >= 1) {
      return;
    }
    const single = clean.slice(0, 1);
    const next = [...digits];
    next[index] = single;
    setDigits(next);
    if (single && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleDigitPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    setError(null);
    const next = ['', '', '', '', '', ''];
    pasted.split('').forEach((ch, idx) => {
      next[idx] = ch;
    });
    setDigits(next);
    const focusIdx = Math.min(5, pasted.length - 1);
    inputRefs.current[focusIdx]?.focus();
  };

  const handleDigitKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      const next = [...digits];
      if (next[index]) {
        // Clear current box first
        next[index] = '';
        setDigits(next);
      } else if (index > 0) {
        // Move back and clear previous box
        next[index - 1] = '';
        setDigits(next);
        inputRefs.current[index - 1]?.focus();
      }
      return;
    }
    if (e.key === 'Delete') {
      e.preventDefault();
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }
    if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    }
    if (e.key === 'ArrowRight' && index < 5) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const code = digits.join('');
    if (code.length !== 6 || !verifyDemoOtp(code)) {
      setError(t('auth.invalidOtp', `Invalid code. Enter ${DEMO_OTP} to sign in.`));
      return;
    }
    const user = loginAsCitizen(mobile);
    if (!user) {
      setError(t('auth.notRegistered', 'Account not found. Please register.'));
      return;
    }
    navigate('/citizen');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FCFBFC]">
      <header className="border-b border-[#E2E8F0] bg-white">
        <div className="flex w-full items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <BrandLogo compact subtitle={t('app.portalLabel', 'Citizen Portal')} />
          <Link
            to="/language"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#172033] hover:bg-[#F7F9F8]"
          >
            <Globe className="h-4 w-4 text-[#176B43]" />
            <span>{t('nav.language', 'Language')}</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-6">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-card">
          <h1 className="text-xl font-extrabold text-[#172033]">
            {t('auth.citizenLoginTitle', 'Citizen Sign In')}
          </h1>
          <p className="mt-1 text-xs text-[#64748B]">
            {t('auth.citizenLoginSubtitle', 'Enter your mobile number and verification code to continue.')}
          </p>

          {step === 'mobile' ? (
            <form onSubmit={handleSendOtp} className="mt-5 space-y-4">
              <div>
                <label htmlFor="citizen-mobile" className="mb-1 block text-xs font-semibold text-[#172033]">
                  {t('auth.mobileLabel', 'Mobile Number')}
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                  <input
                    id="citizen-mobile"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                    placeholder={t('auth.mobilePlaceholder', 'Enter 10-digit mobile number')}
                    className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-white pl-10 pr-4 text-sm font-medium text-[#172033] focus:border-[#176B43] focus:outline-none"
                  />
                </div>
              </div>

              {error && (
                <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[#DC2626]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#176B43] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#0E4F32]"
              >
                <span>{t('auth.sendOtp', 'Send Code')}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerify} className="mt-5 space-y-4">
              <div>
                <label className="mb-2 block text-xs font-semibold text-[#172033]">
                  {t('auth.otpLabel', 'Enter 6-digit Code')}
                </label>
                <div className="grid grid-cols-6 gap-2" dir="ltr">
                  {digits.map((d, i) => (
                    <input
                      key={i}
                      ref={(el) => {
                        inputRefs.current[i] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={d}
                      aria-label={`Code digit ${i + 1}`}
                      onChange={(e) => handleDigitChange(i, e.target.value)}
                      onKeyDown={(e) => handleDigitKeyDown(i, e)}
                      onPaste={handleDigitPaste}
                      className="h-11 w-full rounded-xl border-2 border-[#CBD5E1] bg-white text-center text-lg font-bold text-[#172033] focus:border-[#176B43] focus:outline-none"
                    />
                  ))}
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-[11px] text-[#64748B]">
                  <KeyRound className="h-3.5 w-3.5 shrink-0" />
                  {t('auth.otpHint', 'Simulated verification: enter 123456 to continue (no SMS is sent).')}
                </p>
              </div>

              {error && (
                <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[#DC2626]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#176B43] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#0E4F32]"
              >
                <span>{t('auth.verifyOtp', 'Verify & Continue')}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <div className="flex items-center justify-between text-xs">
                <button type="button" onClick={() => setStep('mobile')} className="font-semibold text-[#64748B] hover:text-[#172033]">
                  Change number
                </button>
                <button
                  type="button"
                  disabled={countdown > 0}
                  onClick={() => setCountdown(30)}
                  className="font-semibold text-[#176B43] disabled:text-[#94A3B8]"
                >
                  {countdown > 0 ? t('auth.resendIn', { seconds: countdown, defaultValue: `Resend in ${countdown}s` }) : t('auth.resendOtp', 'Resend Code')}
                </button>
              </div>
            </form>
          )}

          <div className="mt-5 border-t border-[#E2E8F0] pt-4 text-center">
            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#176B43] hover:underline"
            >
              <UserPlus className="h-4 w-4" />
              {t('auth.newCitizen', 'New citizen? Register here')}
            </Link>
          </div>

          <p className="mt-3 flex items-start gap-2 rounded-xl bg-[#F7F9F8] p-2.5 text-[11px] leading-snug text-[#64748B]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#176B43]" />
            <span>
              {t('app.prototypeDisclosure', 'Prototype authentication is simulated. No real SMS or OTP is delivered.')}
            </span>
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-[#64748B]">
          <Link to="/officer/login" className="font-semibold hover:text-[#176B43] hover:underline">
            {t('auth.officerLoginLink', 'Officer Login')}
          </Link>
          <span aria-hidden="true">·</span>
          <Link to="/admin/login" className="font-semibold hover:text-[#176B43] hover:underline">
            {t('auth.adminLoginLink', 'Admin Login')}
          </Link>
        </div>
      </main>
    </div>
  );
}
