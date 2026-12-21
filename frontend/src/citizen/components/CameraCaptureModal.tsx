import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Camera, RefreshCw, RotateCcw, Check, X } from 'lucide-react';
import type { MediaAttachment } from '@/types';
import { computeFileFingerprint } from '@/utils/file';
import { saveMediaBlob } from '@/utils/mediaStorage';
import { uid } from '@/utils/cn';

interface CameraCaptureModalProps {
  open: boolean;
  onClose: () => void;
  onCapture: (attachment: MediaAttachment) => void;
}

export function CameraCaptureModal({ open, onClose, onCapture }: CameraCaptureModalProps) {
  const { t } = useTranslation();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [starting, setStarting] = useState(false);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async (mode: 'environment' | 'user') => {
    stopStream();
    setError(null);
    setStarting(true);

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setError(t('camera.unavailable', 'No camera was found on this device. Use Upload from Device instead.'));
      setStarting(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: mode }, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
    } catch (err) {
      const domErr = err as DOMException;
      if (domErr?.name === 'NotAllowedError' || domErr?.name === 'PermissionDeniedError') {
        setError(t('camera.permissionDenied', 'Camera permission was denied. Please allow camera access or upload a photo from your device.'));
      } else if (domErr?.name === 'NotReadableError' || domErr?.name === 'TrackStartError') {
        setError(t('camera.inUse', 'The camera is currently being used by another application.'));
      } else {
        setError(t('camera.unavailable', 'No camera was found on this device. Use Upload from Device instead.'));
      }
    } finally {
      setStarting(false);
    }
  }, [stopStream, t]);

  useEffect(() => {
    if (!open) {
      stopStream();
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      setCapturedBlob(null);
      setError(null);
      return;
    }
    if (!previewUrl) {
      startCamera(facingMode);
    }
    return () => {
      stopStream();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, facingMode]);

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const maxDim = 1024;
    const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
    const width = Math.round(video.videoWidth * scale);
    const height = Math.round(video.videoHeight * scale);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        setCapturedBlob(blob);
        setPreviewUrl(url);
        stopStream();
      },
      'image/jpeg',
      0.8,
    );
  };

  const handleRetake = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setCapturedBlob(null);
    startCamera(facingMode);
  };

  const handleUsePhoto = async () => {
    if (!capturedBlob || !previewUrl) return;
    const arrBuf = await capturedBlob.arrayBuffer();
    const fingerprint = await computeFileFingerprint(arrBuf);
    const id = uid('MED');
    const storageKey = `photo-${id}`;
    const saved = await saveMediaBlob(storageKey, capturedBlob);

    const attachment: MediaAttachment = {
      id,
      name: `camera-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.jpg`,
      mimeType: 'image/jpeg',
      sizeBytes: capturedBlob.size,
      url: previewUrl,
      storageKey: saved ? storageKey : undefined,
      fingerprint,
      capturedAt: new Date().toISOString(),
      timestampSource: 'captured',
      persisted: saved,
      kind: 'photo',
    };
    onCapture(attachment);
    setPreviewUrl(null);
    setCapturedBlob(null);
    stopStream();
    onClose();
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={t('camera.modalTitle', 'Capture Photograph')}
    >
      <div className="flex w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-3.5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#172033]">
            <Camera className="h-5 w-5 text-[#176B43]" />
            {t('camera.modalTitle', 'Capture Photograph')}
          </h2>
          <button
            type="button"
            onClick={() => {
              stopStream();
              onClose();
            }}
            aria-label={t('camera.close', 'Close')}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#64748B] hover:bg-[#F7F9F8]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative flex aspect-[4/3] w-full items-center justify-center bg-slate-900">
          {error ? (
            <div className="max-w-sm p-6 text-center text-sm text-white">
              <p>{error}</p>
            </div>
          ) : previewUrl ? (
            <img src={previewUrl} alt="Captured preview" className="h-full w-full object-contain" />
          ) : (
            <>
              <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
              {starting && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-900/60 text-sm font-semibold text-white">
                  Starting camera...
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] bg-[#F7F9F8] p-4">
          {previewUrl ? (
            <>
              <button
                type="button"
                onClick={handleRetake}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl border border-[#CBD5E1] bg-white px-5 py-2.5 text-sm font-bold text-[#172033] hover:bg-slate-50"
              >
                <RotateCcw className="h-4 w-4" />
                {t('camera.retake', 'Retake')}
              </button>
              <button
                type="button"
                onClick={handleUsePhoto}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#176B43] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0E4F32]"
              >
                <Check className="h-4 w-4" />
                {t('camera.usePhoto', 'Use Photo')}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={Boolean(error)}
                onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#172033] disabled:opacity-45"
              >
                <RefreshCw className="h-4 w-4" />
                <span className="hidden sm:inline">{t('camera.switchCamera', 'Switch Camera')}</span>
              </button>
              <button
                type="button"
                disabled={Boolean(error) || starting}
                onClick={handleCapture}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#176B43] px-6 py-2.5 text-base font-bold text-white hover:bg-[#0E4F32] disabled:opacity-45"
              >
                <Camera className="h-5 w-5" />
                {t('camera.capture', 'Capture Photo')}
              </button>
              <button
                type="button"
                onClick={() => {
                  stopStream();
                  onClose();
                }}
                className="inline-flex min-h-[48px] items-center justify-center rounded-2xl border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#64748B]"
              >
                {t('camera.close', 'Close')}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
