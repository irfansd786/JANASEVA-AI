import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Camera, Trash2, Upload, UserCheck } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { SUPPORTED_LANGUAGES } from '@/i18n/languages';
import { switchAppLanguage } from '@/i18n';
import { processImageFile } from '@/utils/file';
import { BrandLogo } from '@/shared/BrandLogo';
import type { SupportedLanguageCode } from '@/types';

const schema = z.object({
  fullName: z.string().min(2, 'Enter your full name (at least 2 characters).'),
  mobile: z.string().regex(/^\d{10}$/, 'Enter a valid 10-digit mobile number.'),
  language: z.enum(['te', 'hi', 'en']),
  state: z.string().min(2, 'Enter your state.'),
  district: z.string().min(2, 'Enter your district.'),
  mandal: z.string().min(2, 'Enter your mandal or area.'),
  villageOrCity: z.string().min(2, 'Enter your village, town, or city.'),
});

type FormValues = z.infer<typeof schema>;

export function CitizenRegisterPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const registerCitizen = useAppStore((s) => s.registerCitizen);
  const currentLang = useAppStore((s) => s.language);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>();
  const [photoError, setPhotoError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      language: currentLang,
      state: '',
      district: '',
      mandal: '',
      villageOrCity: '',
    },
  });

  const handleAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    const { attachment, error } = await processImageFile(file);
    if (error) {
      setPhotoError(error);
      return;
    }
    setAvatarUrl(attachment.url);
  };

  const onSubmit = async (values: FormValues) => {
    const langCode = values.language as SupportedLanguageCode;
    await switchAppLanguage(langCode);
    registerCitizen({
      fullName: values.fullName,
      mobile: values.mobile,
      language: langCode,
      state: values.state,
      district: values.district,
      mandal: values.mandal,
      villageOrCity: values.villageOrCity,
      avatarUrl,
    });
    navigate('/citizen');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FCFBFC]">
      <header className="border-b border-[#E2E8F0] bg-white">
        <div className="flex w-full items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <BrandLogo subtitle={t('app.portalLabel', 'Citizen Portal')} />
          <Link to="/login" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#176B43] hover:underline">
            <ArrowLeft className="h-4 w-4" />
            {t('common.back', 'Back')}
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-8">
        <div className="rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-card sm:p-8">
          <h1 className="text-2xl font-extrabold text-[#172033]">
            {t('auth.registerTitle', 'Citizen Registration')}
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {t('auth.registerSubtitle', 'Create your local citizen account to report and track civic issues.')}
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5">
            {/* Top Center Circular Profile Photograph */}
            <div className="flex flex-col items-center justify-center gap-3 border-b border-[#E2E8F0] pb-6 text-center">
              <div className="relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-4 border-[#E8F5ED] bg-[#E8F5ED] text-[#176B43] shadow-sm ring-2 ring-[#176B43]/20">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Profile preview" className="h-full w-full object-cover" />
                ) : (
                  <Camera className="h-10 w-10" />
                )}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-bold text-[#172033] transition hover:border-[#176B43] hover:bg-[#F7F9F8]">
                  <Upload className="h-3.5 w-3.5 text-[#176B43]" />
                  <span>{avatarUrl ? 'Change Photo' : 'Upload Profile Photo'}</span>
                  <input type="file" accept="image/*" onChange={handleAvatar} className="sr-only" />
                </label>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setAvatarUrl(undefined);
                      setPhotoError(null);
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-[#DC2626] transition hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
              <p className="text-[11px] text-[#64748B]">{t('common.optional', 'Optional')} · JPG, PNG or WebP</p>
              {photoError && <p className="text-xs font-medium text-[#DC2626]">{photoError}</p>}
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-[#172033]">{t('auth.fullName', 'Full Name')} *</label>
              <input
                {...register('fullName')}
                placeholder="Enter your full name"
                className="h-12 w-full rounded-xl border border-[#CBD5E1] px-4 text-base focus:border-[#176B43] focus:outline-none"
              />
              {errors.fullName && <p className="mt-1 text-xs text-[#DC2626]">{errors.fullName.message}</p>}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-semibold text-[#172033]">{t('auth.mobileLabel', 'Mobile Number')} *</label>
                <input
                  {...register('mobile')}
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="10-digit mobile number"
                  className="h-12 w-full rounded-xl border border-[#CBD5E1] px-4 text-base focus:border-[#176B43] focus:outline-none"
                />
                {errors.mobile && <p className="mt-1 text-xs text-[#DC2626]">{errors.mobile.message}</p>}
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-[#172033]">{t('nav.language', 'Language')} *</label>
                <select
                  {...register('language')}
                  className="h-12 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 text-base focus:border-[#176B43] focus:outline-none"
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.nativeName} ({l.name})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-semibold text-[#172033]">{t('auth.state', 'State')} *</label>
                <input
                  {...register('state')}
                  placeholder="Enter state"
                  className="h-12 w-full rounded-xl border border-[#CBD5E1] px-4 text-base focus:border-[#176B43] focus:outline-none"
                />
                {errors.state && <p className="mt-1 text-xs text-[#DC2626]">{errors.state.message}</p>}
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-[#172033]">{t('auth.district', 'District')} *</label>
                <input
                  {...register('district')}
                  placeholder="Enter district"
                  className="h-12 w-full rounded-xl border border-[#CBD5E1] px-4 text-base focus:border-[#176B43] focus:outline-none"
                />
                {errors.district && <p className="mt-1 text-xs text-[#DC2626]">{errors.district.message}</p>}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-semibold text-[#172033]">{t('auth.mandal', 'Mandal / Area')} *</label>
                <input
                  {...register('mandal')}
                  placeholder="Enter mandal or area"
                  className="h-12 w-full rounded-xl border border-[#CBD5E1] px-4 text-base focus:border-[#176B43] focus:outline-none"
                />
                {errors.mandal && <p className="mt-1 text-xs text-[#DC2626]">{errors.mandal.message}</p>}
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-[#172033]">{t('auth.village', 'Village / Town / City')} *</label>
                <input
                  {...register('villageOrCity')}
                  placeholder="Enter village, town, or city"
                  className="h-12 w-full rounded-xl border border-[#CBD5E1] px-4 text-base focus:border-[#176B43] focus:outline-none"
                />
                {errors.villageOrCity && <p className="mt-1 text-xs text-[#DC2626]">{errors.villageOrCity.message}</p>}
              </div>
            </div>

            <button
              type="submit"
              className="mt-2 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#176B43] px-6 py-3 text-base font-bold text-white transition hover:bg-[#0E4F32]"
            >
              <UserCheck className="h-5 w-5" />
              {t('auth.registerButton', 'Create Account')}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-[#64748B]">
            <Link to="/login" className="font-semibold text-[#176B43] hover:underline">
              {t('auth.backToLogin', 'Already registered? Sign in')}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
