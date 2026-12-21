import { useEffect, useState } from 'react';
import type { MediaAttachment } from '@/types';
import { loadMediaBlob } from '@/utils/mediaStorage';

export function useResolvedMediaUrl(attachment?: MediaAttachment | null): string | null {
  const [url, setUrl] = useState<string | null>(attachment?.url || null);

  useEffect(() => {
    if (!attachment) {
      setUrl(null);
      return;
    }
    if (attachment.url) {
      setUrl(attachment.url);
      return;
    }
    if (!attachment.storageKey) {
      setUrl(null);
      return;
    }
    let active = true;
    let objectUrl: string | null = null;
    loadMediaBlob(attachment.storageKey).then((blob) => {
      if (!active || !blob) return;
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [attachment?.id, attachment?.url, attachment?.storageKey]);

  return url;
}

export function StoredImage({
  attachment,
  alt,
  className,
}: {
  attachment: MediaAttachment;
  alt: string;
  className?: string;
}) {
  const src = useResolvedMediaUrl(attachment);
  if (!src) return null;
  return <img src={src} alt={alt} className={className} />;
}

export function StoredVideo({
  attachment,
  className,
}: {
  attachment: MediaAttachment;
  className?: string;
}) {
  const src = useResolvedMediaUrl(attachment);
  if (!src) return null;
  return (
    <video
      controls
      playsInline
      preload="metadata"
      src={src}
      className={className ?? 'h-full w-full object-cover'}
    />
  );
}

export function StoredAudio({ attachment, className }: { attachment: MediaAttachment; className?: string }) {
  const src = useResolvedMediaUrl(attachment);
  if (!src) return null;
  return <audio controls src={src} className={className ?? 'w-full'} preload="metadata" />;
}
