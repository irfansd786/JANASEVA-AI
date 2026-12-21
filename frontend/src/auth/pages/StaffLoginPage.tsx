import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { BrandLogo } from '@/shared/BrandLogo';

export function StaffLoginPage({ portal }: { portal: 'officer' | 'admin' }) {
  const isOfficer = portal === 'officer';
  const navigate = useNavigate();
  const loginAsOfficer = useAppStore((s) => s.loginAsOfficer);
  const loginAsAdmin = useAppStore((s) => s.loginAsAdmin);

  const defaultEmail = isOfficer ? 'officer@janaseva.example' : 'admin@janaseva.example';
  const defaultPassword = isOfficer ? 'Officer@123' : 'Admin@123';

  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }
    const user = isOfficer ? loginAsOfficer(email, password) : loginAsAdmin(email, password);
    if (!user) {
      setError(`Invalid demonstration credentials. Try ${defaultEmail} / ${defaultPassword}`);
      return;
    }
    navigate(isOfficer ? '/officer' : '/admin');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#E8F5ED]">
      <header className="w-full border-b border-[#CBE5D6] bg-white">
        <div className="flex w-full items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <BrandLogo subtitle={isOfficer ? 'Government Officer Portal' : 'Super Admin Portal'} />
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#B8DFC8] bg-[#E8F5ED] px-3.5 py-2 text-sm font-semibold text-[#0E4F32] transition hover:bg-[#d8efe2]"
          >
            <ArrowLeft className="h-4 w-4" />
            Citizen Sign In
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
        <div className="rounded-3xl border border-[#CBE5D6] bg-white p-6 shadow-card sm:p-8">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#E8F5ED] px-3 py-1 text-xs font-bold text-[#0E4F32]">
            {isOfficer ? <ShieldCheck className="h-4 w-4" /> : <ShieldAlert className="h-4 w-4" />}
            {isOfficer ? 'Authorized Officer Access (Demo)' : 'Super Administrator Access (Demo)'}
          </div>

          <h1 className="text-2xl font-extrabold text-[#172033]">
            {isOfficer ? 'Government Officer Login' : 'Super Admin Login'}
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Simulated role login for Innovision AP 2026. Not production-grade authentication.
          </p>

          <div className="mt-4 rounded-xl border border-emerald-200 bg-[#F1F8F4] px-3.5 py-2.5 text-xs text-[#0E4F32]">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div>Email: <strong>{defaultEmail}</strong></div>
                <div>Password: <strong>{defaultPassword}</strong></div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEmail(defaultEmail);
                  setPassword(defaultPassword);
                }}
                className="rounded-lg bg-[#176B43] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#0E4F32]"
              >
                Auto-fill
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="staff-email" className="mb-1.5 block text-sm font-semibold text-[#172033]">
                Official Email (Demo)
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#94A3B8]" />
                <input
                  id="staff-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-12 w-full rounded-xl border border-[#CBD5E1] pl-11 pr-4 text-sm focus:border-[#176B43] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="staff-password" className="mb-1.5 block text-sm font-semibold text-[#172033]">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#94A3B8]" />
                <input
                  id="staff-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter demo password"
                  className="h-12 w-full rounded-xl border border-[#CBD5E1] pl-11 pr-11 text-sm focus:border-[#176B43] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#64748B] hover:bg-[#F7F9F8]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-[#DC2626]">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="inline-flex min-h-[50px] w-full items-center justify-center rounded-2xl bg-[#176B43] px-6 py-3 text-base font-bold text-white transition hover:bg-[#0E4F32]"
            >
              Sign In to {isOfficer ? 'Officer Portal' : 'Admin Dashboard'}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-[#64748B]">
            Switch role:{' '}
            <Link to={isOfficer ? '/admin/login' : '/officer/login'} className="font-semibold text-[#176B43] hover:underline">
              {isOfficer ? 'Super Admin Login' : 'Government Officer Login'}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
