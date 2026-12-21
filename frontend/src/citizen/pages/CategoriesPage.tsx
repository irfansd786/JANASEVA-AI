import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Volume2 } from 'lucide-react';
import { CATEGORIES } from '@/demo/departments';
import { useAppStore } from '@/store/useAppStore';
import { speakText } from '@/accessibility/speech';
import { ListenButton } from '@/shared/ListenButton';
import { CategoryIcon } from '@/shared/CategoryIcon';

export function CategoriesPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const language = useAppStore((s) => s.language);
  const updateReportBuffer = useAppStore((s) => s.updateReportBuffer);

  const handleChoose = (catId: (typeof CATEGORIES)[number]['id']) => {
    if (catId === 'public_service_accountability' || catId === 'education_welfare') {
      navigate(`/citizen/report/category/${catId}`);
      return;
    }
    updateReportBuffer({ category: catId });
    navigate('/citizen/report/photo');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/citizen')}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-2 text-sm font-bold text-[#176B43] hover:bg-[#E8F5ED]"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('common.back', 'Back')}
        </button>
        <ListenButton text={t('categories.title', 'What is the problem?') + ' ' + t('categories.subtitle', 'Choose a category below.')} />
      </div>

      <div>
        <h1 className="text-2xl font-extrabold text-[#172033] sm:text-3xl">
          {t('categories.title', 'What is the problem?')}
        </h1>
        <p className="mt-1 citizen-body text-[#64748B]">
          {t('categories.subtitle', 'Choose a category below, or skip if you already described it.')}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        {CATEGORIES.map((cat) => {
          const label = t(cat.labelKey, cat.defaultLabel);
          return (
            <div
              key={cat.id}
              className="group relative flex flex-col overflow-hidden rounded-2xl border-2 border-[#E2E8F0] bg-white shadow-card transition hover:border-[#176B43] hover:shadow-card-hover"
            >
              <button
                type="button"
                onClick={() => handleChoose(cat.id)}
                className="flex flex-1 flex-col text-left"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#F1F5F3]">
                  <img
                    src={cat.image}
                    alt={label}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 items-start gap-2.5 p-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E8F5ED] text-[#176B43]">
                    <CategoryIcon category={cat.id} className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-bold leading-snug text-[#172033] sm:text-base">{label}</span>
                </div>
              </button>
              <button
                type="button"
                onClick={() => speakText(label, language)}
                aria-label={`Listen to ${label}`}
                className="absolute right-2 top-2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#176B43] shadow-sm hover:bg-white"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>

      <div className="flex justify-center pt-2">
        <button
          type="button"
          onClick={() => navigate('/citizen/report/text')}
          className="inline-flex min-h-[48px] items-center justify-center rounded-2xl border border-[#CBD5E1] bg-white px-6 py-2.5 text-sm font-bold text-[#172033] hover:bg-[#F7F9F8]"
        >
          Skip and describe in words
        </button>
      </div>
    </div>
  );
}
