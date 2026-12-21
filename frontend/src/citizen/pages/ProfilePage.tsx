import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { formatRelativeTime } from '@/utils/format';
import type { CitizenUser } from '@/types';

type TabId = 'edit' | 'drafts';

export function ProfilePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as TabId) || 'edit';

  const currentUser = useAppStore((s) => s.getCurrentUser()) as CitizenUser | null;
  const updateCitizenProfile = useAppStore((s) => s.updateCitizenProfile);
  const drafts = useAppStore((s) => s.drafts);
  const deleteDraft = useAppStore((s) => s.deleteDraft);
  const updateReportBuffer = useAppStore((s) => s.updateReportBuffer);

  const [activeTab, setActiveTab] = useState<TabId>(initialTab);
  const [fullName, setFullName] = useState(currentUser?.fullName ?? '');
  const [district, setDistrict] = useState(currentUser?.district ?? '');
  const [mandal, setMandal] = useState(currentUser?.mandal ?? '');
  const [village, setVillage] = useState(currentUser?.villageOrCity ?? '');
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    const param = searchParams.get('tab') as TabId | null;
    if (param === 'edit' || param === 'drafts') {
      setActiveTab(param);
    }
  }, [searchParams]);

  const myDrafts = drafts.filter((d) => d.citizenId === currentUser?.id);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || fullName.trim().length < 2) return;
    updateCitizenProfile(currentUser.id, {
      fullName: fullName.trim(),
      district: district.trim(),
      mandal: mandal.trim(),
      villageOrCity: village.trim(),
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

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

      <div className="mx-auto max-w-4xl space-y-5 pb-6">
        <h1 className="text-center text-3xl font-extrabold text-[#172033]">
          {t('profile.title', 'Profile & Settings')}
        </h1>

        {activeTab === 'edit' && (
        <form onSubmit={handleSave} className="rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-card space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold text-[#172033]">
              {t('auth.fullName', 'Full Name')}
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="mt-1 h-11 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm font-normal" />
            </label>
            <label className="text-sm font-semibold text-[#172033]">
              {t('auth.mobileLabel', 'Mobile Number')}
              <input value={currentUser?.mobile ?? ''} disabled className="mt-1 h-11 w-full rounded-xl border border-[#E2E8F0] bg-[#F7F9F8] px-3 text-sm font-normal text-[#64748B]" />
            </label>
            <label className="text-sm font-semibold text-[#172033]">
              {t('auth.village', 'Village / Town / City')}
              <input value={village} onChange={(e) => setVillage(e.target.value)} className="mt-1 h-11 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm font-normal" />
            </label>
            <label className="text-sm font-semibold text-[#172033]">
              {t('auth.mandal', 'Mandal / Area')}
              <input value={mandal} onChange={(e) => setMandal(e.target.value)} className="mt-1 h-11 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm font-normal" />
            </label>
            <label className="text-sm font-semibold text-[#172033]">
              {t('auth.district', 'District')}
              <input value={district} onChange={(e) => setDistrict(e.target.value)} className="mt-1 h-11 w-full rounded-xl border border-[#CBD5E1] px-3 text-sm font-normal" />
            </label>
          </div>
          <div className="flex items-center gap-3 pt-2">
            <button type="submit" className="min-h-[46px] rounded-xl bg-[#176B43] px-6 text-sm font-bold text-white hover:bg-[#0E4F32]">
              {t('profile.saveChanges', 'Save Changes')}
            </button>
            {savedNotice && <span className="text-sm font-bold text-[#176B43]">Saved!</span>}
          </div>
        </form>
      )}

      {activeTab === 'drafts' && (
        <div className="rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-card space-y-3">
          {myDrafts.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#64748B]">{t('profile.noDrafts', 'No saved drafts yet.')}</p>
          ) : (
            myDrafts.map((d) => (
              <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] p-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[#172033]">{d.description || 'Untitled draft'}</p>
                  <p className="text-xs text-[#64748B]">{formatRelativeTime(d.updatedAt)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      updateReportBuffer({
                        draftId: d.id,
                        description: d.description,
                        category: d.category,
                        attachments: d.attachments,
                        location: d.location ?? {},
                      });
                      navigate('/citizen/report/text');
                    }}
                    className="rounded-xl bg-[#E8F5ED] px-4 py-2 text-xs font-bold text-[#0E4F32]"
                  >
                    {t('profile.resume', 'Resume')}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteDraft(d.id)}
                    aria-label={t('profile.delete', 'Delete')}
                    className="rounded-xl p-2 text-[#DC2626] hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
      </div>
    </div>
  );
}
