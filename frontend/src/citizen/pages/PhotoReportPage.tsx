import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, Camera, Info, Trash2, Upload } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { formatBytes, processImageFile } from '@/utils/file';
import { ListenButton } from '@/shared/ListenButton';
import { CATEGORY_MAP } from '@/demo/departments';

export function PhotoReportPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const reportBuffer = useAppStore((s) => s.reportBuffer);
  const updateReportBuffer = useAppStore((s) => s.updateReportBuffer);

  const cameraRef = useRef<HTMLInputElement>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setBusy(true);
    setError(null);
    const added = [...reportBuffer.attachments];
    for (const file of Array.from(fileList).slice(0, 4)) {
      const { attachment, error: err } = await processImageFile(file);
      if (err) {
        setError(err);
      } else {
        added.push(attachment);
      }
    }
    updateReportBuffer({ attachments: added.slice(0, 4), inputMethod: 'photo' });
    setBusy(false);
  };

  const removePhoto = (id: string) => {
    updateReportBuffer({ attachments: reportBuffer.attachments.filter((a) => a.id !== id) });
  };

  const handleContinue = () => {
    if (reportBuffer.attachments.length === 0 && !reportBuffer.description.trim()) {
      setError('Please add at least one photo or write a short note describing the problem.');
      return;
    }
    navigate('/citizen/report/confirm');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-2 text-sm font-bold text-[#176B43] hover:bg-[#E8F5ED]"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('common.back', 'Back')}
        </button>
        <ListenButton compact text={t('photo.subtitle', 'Add a photo of the problem. A clear photo helps officers locate and repair faster.')} />
      </div>

      <div className="rounded-3xl border border-[#E2E8F0] bg-white p-5 shadow-card sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl font-extrabold text-[#172033]">
              {t('photo.title', 'Add a photo of the problem')}
            </h1>
            <p className="mt-1 citizen-body text-[#64748B]">
              {t('photo.subtitle', 'A clear photo helps officers locate and repair the issue faster.')}
            </p>
          </div>
          {reportBuffer.category && (
            <span className="rounded-full bg-[#E8F5ED] px-3 py-1 text-xs font-bold text-[#0E4F32]">
              {CATEGORY_MAP[reportBuffer.category].shortLabel}
            </span>
          )}
        </div>

        {/* Hidden real file inputs */}
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <input
          ref={uploadRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
        />

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Preview area */}
          <div className="flex flex-col gap-3">
            {reportBuffer.attachments.length > 0 ? (
              <div className="grid grid-cols-2 gap-2.5">
                {reportBuffer.attachments.map((att, idx) => (
                  <div
                    key={att.id}
                    className={`relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#F1F5F3] ${idx === 0 ? 'col-span-2 aspect-[16/10]' : 'aspect-[4/3]'}`}
                  >
                    <img src={att.url} alt={att.name} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removePhoto(att.id)}
                      aria-label={`Remove ${att.name}`}
                      className="absolute right-2 top-2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-[#DC2626] shadow-sm hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-slate-900/55 px-2.5 py-1 text-[11px] text-white">
                      <span className="truncate">{att.name}</span>
                      <span>{formatBytes(att.sizeBytes)}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex aspect-[4/3] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#CBD5E1] bg-[#F7F9F8] p-6 text-center">
                <Camera className="h-12 w-12 text-[#94A3B8]" />
                <p className="mt-2 text-sm font-semibold text-[#475569]">No photograph added yet</p>
                <p className="mt-1 text-xs text-[#64748B]">Up to 4 photos · Auto-compressed on device</p>
              </div>
            )}
          </div>

          {/* Controls */}
          <div className="flex flex-col gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => cameraRef.current?.click()}
              className="inline-flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#176B43] px-5 py-3 text-base font-bold text-white transition hover:bg-[#0E4F32]"
            >
              <Camera className="h-5 w-5" />
              {t('photo.takePhoto', 'Take Photo')}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => uploadRef.current?.click()}
              className="inline-flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-2xl border-2 border-[#CBD5E1] bg-white px-5 py-3 text-base font-bold text-[#172033] transition hover:border-[#176B43]"
            >
              <Upload className="h-5 w-5 text-[#176B43]" />
              {t('photo.uploadPhoto', 'Upload from Device')}
            </button>

            <div className="mt-2">
              <label htmlFor="photo-note" className="mb-1.5 block text-sm font-bold text-[#172033]">
                {t('photo.noteLabel', 'Short note (optional)')}
              </label>
              <textarea
                id="photo-note"
                rows={3}
                value={reportBuffer.description}
                onChange={(e) => {
                  updateReportBuffer({ description: e.target.value });
                  setError(null);
                }}
                placeholder={t('photo.notePlaceholder', 'Add landmark or extra details...')}
                className="w-full rounded-2xl border border-[#CBD5E1] p-3.5 text-base focus:border-[#176B43] focus:outline-none"
              />
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {t('photo.demoDisclosure', 'Note: Images are NOT analyzed by a live vision AI. Category confirmation happens on the next step.')}
              </span>
            </div>

            {error && <p role="alert" className="text-sm font-semibold text-[#DC2626]">{error}</p>}

            <button
              type="button"
              onClick={handleContinue}
              className="mt-auto inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#176B43] px-6 py-3 text-base font-bold text-white hover:bg-[#0E4F32]"
            >
              <span>{t('photo.continue', 'Continue')}</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
