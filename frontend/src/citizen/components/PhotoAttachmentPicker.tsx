import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Camera, Trash2, Upload, Video } from 'lucide-react';
import type { MediaAttachment } from '@/types';
import { formatBytes, processImageFile, processVideoFile } from '@/utils/file';
import { saveMediaBlob } from '@/utils/mediaStorage';
import { CameraCaptureModal } from './CameraCaptureModal';
import { TimestampedPhoto } from '@/shared/TimestampedPhoto';

interface PhotoAttachmentPickerProps {
  attachments: MediaAttachment[];
  onChange: (next: MediaAttachment[]) => void;
  maxPhotos?: number;
  required?: boolean;
  error?: string | null;
}

export function PhotoAttachmentPicker({
  attachments,
  onChange,
  maxPhotos = 4,
  required = false,
  error: externalError,
}: PhotoAttachmentPickerProps) {
  const { t } = useTranslation();
  const uploadRef = useRef<HTMLInputElement>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const mediaItems = attachments.filter((a) => a.kind === 'photo' || a.kind === 'video');

  const handleUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setBusy(true);
    setError(null);
    const next = [...attachments];
    for (const file of Array.from(fileList).slice(0, maxPhotos - mediaItems.length)) {
      const isVideo = file.type.startsWith('video/');
      const { attachment, error: err } = isVideo
        ? await processVideoFile(file)
        : await processImageFile(file);
      if (err) {
        setError(err);
      } else {
        // Persist real file blob into IndexedDB instead of bloating LocalStorage
        const key = `${isVideo ? 'video' : 'photo'}-${attachment.id}`;
        const saved = await saveMediaBlob(key, file);
        next.push({
          ...attachment,
          storageKey: saved ? key : undefined,
          persisted: saved,
        });
      }
    }
    onChange(next);
    setBusy(false);
  };

  const handleCapture = (att: MediaAttachment) => {
    onChange([...attachments, att]);
  };

  const handleRemove = (id: string) => {
    onChange(attachments.filter((a) => a.id !== id));
  };

  return (
    <div
      className={`space-y-3 rounded-2xl transition ${externalError ? 'border-2 border-red-400 bg-red-50/40 p-3.5' : ''}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#172033]">
            {t('camera.sectionTitleMedia', 'Photograph or Video')}
            {required && <span className="ml-1 text-[#DC2626]">*</span>}
          </h3>
          <p className="text-[11px] text-[#64748B]">
            {t('camera.mediaHint', 'JPG, PNG, WebP (max 10 MB) or MP4, WebM, MOV video (max 50 MB)')}
          </p>
        </div>
        <span className="text-xs text-[#64748B]">
          {mediaItems.length} / {maxPhotos}
        </span>
      </div>

      <input
        ref={uploadRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/*,video/mp4,video/webm,video/quicktime,video/*"
        multiple
        className="sr-only"
        onChange={(e) => {
          handleUpload(e.target.files);
          e.target.value = '';
        }}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          disabled={busy || mediaItems.length >= maxPhotos}
          onClick={() => setCameraOpen(true)}
          className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-[#176B43] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#0E4F32] disabled:opacity-50"
        >
          <Camera className="h-5 w-5" />
          {t('camera.takePhoto', 'Take Photo')}
        </button>
        <button
          type="button"
          disabled={busy || mediaItems.length >= maxPhotos}
          onClick={() => uploadRef.current?.click()}
          className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border-2 border-[#CBD5E1] bg-white px-5 py-3 text-sm font-bold text-[#172033] transition hover:border-[#176B43] disabled:opacity-50"
        >
          <Upload className="h-5 w-5 text-[#176B43]" />
          {t('camera.uploadPhotoOrVideo', 'Upload Photo / Video')}
        </button>
      </div>

      {(error || externalError) && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-[#DC2626]">
          {error || externalError}
        </p>
      )}

      {mediaItems.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {mediaItems.map((att) => (
            <div key={att.id} className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#F1F5F3]">
              <TimestampedPhoto
                attachment={att}
                alt={att.name}
                className="aspect-[4/3] w-full"
              />
              {att.kind === 'video' && (
                <span className="pointer-events-none absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-slate-900/80 px-2 py-0.5 text-[10px] font-bold text-white">
                  <Video className="h-3 w-3" />
                  {att.durationSec ? `${att.durationSec}s` : 'Video'}
                </span>
              )}
              <button
                type="button"
                onClick={() => handleRemove(att.id)}
                aria-label={`${t('camera.remove', 'Remove')} ${att.name}`}
                className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-[#DC2626] shadow-sm hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <div className="flex items-center justify-between gap-2 bg-slate-900/70 px-2 py-1 text-[10px] text-white">
                <span className="truncate font-semibold">
                  {att.kind === 'video'
                    ? 'Video'
                    : att.timestampSource === 'captured'
                      ? 'Captured'
                      : att.timestampSource === 'metadata'
                        ? 'Photo date'
                        : 'Uploaded'}
                </span>
                <span className="shrink-0">{formatBytes(att.sizeBytes)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <CameraCaptureModal open={cameraOpen} onClose={() => setCameraOpen(false)} onCapture={handleCapture} />
    </div>
  );
}
