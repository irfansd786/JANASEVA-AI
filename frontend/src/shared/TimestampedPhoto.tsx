import type { MediaAttachment } from '@/types';
import { formatPhotoTimestamp } from '@/utils/format';
import { StoredImage, StoredVideo } from '@/citizen/components/StoredMedia';
import { cn } from '@/utils/cn';

interface TimestampedPhotoProps {
  attachment?: MediaAttachment | null;
  src?: string | null;
  alt: string;
  timestamp?: string | null;
  timestampSource?: 'captured' | 'uploaded' | 'metadata';
  className?: string;
  imgClassName?: string;
  compact?: boolean;
  /** Optional fallback UI when no image is available */
  fallback?: React.ReactNode;
}

/**
 * Displays a photograph with a subtle bottom-right date & time overlay.
 * Preserves the original photograph unmodified; timestamps originate from the device/metadata.
 */
export function TimestampedPhoto({
  attachment,
  src,
  alt,
  timestamp,
  timestampSource,
  className,
  imgClassName,
  compact = false,
  fallback = null,
}: TimestampedPhotoProps) {
  const effectiveTimestamp = timestamp ?? attachment?.capturedAt ?? null;
  const effectiveSource = timestampSource ?? attachment?.timestampSource ?? 'uploaded';
  const sourceLabel = effectiveSource === 'captured' ? 'Captured' : effectiveSource === 'metadata' ? 'Photo date' : 'Uploaded';

  const hasMedia = Boolean(src || (attachment && (attachment.url || attachment.storageKey)));
  if (!hasMedia) {
    return <>{fallback}</>;
  }

  const formatted = effectiveTimestamp ? formatPhotoTimestamp(effectiveTimestamp) : null;

  const isVideo = attachment?.kind === 'video';

  return (
    <div className={cn('relative overflow-hidden bg-slate-100', isVideo && 'bg-slate-900', className)}>
      {attachment ? (
        isVideo ? (
          <StoredVideo
            attachment={attachment}
            className={cn('h-full w-full object-cover', imgClassName)}
          />
        ) : (
          <StoredImage
            attachment={attachment}
            alt={alt}
            className={cn('h-full w-full object-cover', imgClassName)}
          />
        )
      ) : src ? (
        <img
          src={src}
          alt={alt}
          className={cn('h-full w-full object-cover', imgClassName)}
        />
      ) : null}

      {formatted && !isVideo && (
        <div
          title={`${sourceLabel}: ${formatted.dateLine}${formatted.timeLine ? `, ${formatted.timeLine}` : ''} (device timestamp, not independently verified)`}
          className={cn(
            'pointer-events-none absolute bottom-1.5 right-1.5 rounded bg-black/60 text-right leading-tight text-white backdrop-blur-[2px]',
            compact ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-1 text-[10px]',
          )}
        >
          {!compact && (
            <div className="text-[8px] font-semibold uppercase tracking-wide text-white/80">
              {sourceLabel}
            </div>
          )}
          <div className="font-semibold tabular-nums">{formatted.dateLine}</div>
          {formatted.timeLine && <div className="tabular-nums text-white/90">{formatted.timeLine}</div>}
        </div>
      )}
    </div>
  );
}
