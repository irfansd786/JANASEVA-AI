import type { MediaAttachment } from '@/types';
import { uid } from './cn';

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB hard input limit for images
const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB hard input limit for videos
const MAX_LOCALSTORAGE_IMAGE_BYTES = 160 * 1024; // keep LocalStorage safe & lean

/** Computes a lightweight deterministic content fingerprint (djb2 + size) for genuine duplicate detection. */
export async function computeFileFingerprint(input: ArrayBuffer | string): Promise<string> {
  const bytes =
    typeof input === 'string'
      ? new TextEncoder().encode(input.slice(0, 40000))
      : new Uint8Array(input.slice(0, 65536));
  let hash = 5381;
  let hash2 = 2166136261;
  const step = Math.max(1, Math.floor(bytes.length / 4096));
  for (let i = 0; i < bytes.length; i += step) {
    hash = ((hash << 5) + hash) ^ bytes[i];
    hash2 ^= bytes[i];
    hash2 = Math.imul(hash2, 16777619);
  }
  const len = typeof input === 'string' ? input.length : input.byteLength;
  return `fp-${(hash >>> 0).toString(16)}-${(hash2 >>> 0).toString(16)}-${len.toString(16)}`;
}

/** Compresses an image file on-device using Canvas to reduce mobile bandwidth and storage footprint. */
export async function processImageFile(file: File): Promise<{ attachment: MediaAttachment; error?: string }> {
  if (!file.type.startsWith('image/')) {
    return {
      attachment: null as unknown as MediaAttachment,
      error: 'Please select a valid image file (JPG, PNG, or WebP).',
    };
  }
  if (file.size > MAX_FILE_BYTES) {
    return {
      attachment: null as unknown as MediaAttachment,
      error: 'File is larger than 10 MB. Please choose a smaller photograph.',
    };
  }

  const rawBuf = await file.arrayBuffer();
  const fingerprint = await computeFileFingerprint(rawBuf);
  const nowIso = new Date().toISOString();
  const hasReliableModified =
    typeof file.lastModified === 'number' &&
    file.lastModified > 946684800000 && // after year 2000
    file.lastModified < Date.now() - 60_000;
  const capturedAt = hasReliableModified ? new Date(file.lastModified).toISOString() : nowIso;
  const timestampSource: MediaAttachment['timestampSource'] = hasReliableModified ? 'metadata' : 'uploaded';

  try {
    const img = await loadImage(file);
    const maxDim = 960;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, 0, 0, width, height);
      const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.72);
      const estimatedBytes = Math.round((compressedDataUrl.length * 3) / 4);
      const persisted = estimatedBytes <= MAX_LOCALSTORAGE_IMAGE_BYTES;
      return {
        attachment: {
          id: uid('MED'),
          name: file.name,
          mimeType: 'image/jpeg',
          sizeBytes: estimatedBytes,
          url: persisted ? compressedDataUrl : URL.createObjectURL(file),
          fingerprint,
          capturedAt,
          timestampSource,
          uploadedAt: nowIso,
          persisted,
          kind: 'photo',
        },
      };
    }
  } catch {
    // Fallback below if canvas decoding fails
  }

  const fallbackUrl = URL.createObjectURL(file);
  return {
    attachment: {
      id: uid('MED'),
      name: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
      url: fallbackUrl,
      fingerprint,
      capturedAt,
      timestampSource,
      uploadedAt: nowIso,
      persisted: false,
      kind: 'photo',
    },
  };
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

function loadVideoDuration(file: File): Promise<number | undefined> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    const cleanup = () => {
      URL.revokeObjectURL(url);
      video.removeAttribute('src');
      video.load();
    };
    const timer = window.setTimeout(() => {
      cleanup();
      resolve(undefined);
    }, 3000);
    video.onloadedmetadata = () => {
      window.clearTimeout(timer);
      const dur = Number.isFinite(video.duration) && video.duration > 0 ? Math.round(video.duration) : undefined;
      cleanup();
      resolve(dur);
    };
    video.onerror = () => {
      window.clearTimeout(timer);
      cleanup();
      resolve(undefined);
    };
    video.src = url;
  });
}

/** Validates and prepares a video attachment for IndexedDB persistence and preview. */
export async function processVideoFile(file: File): Promise<{ attachment: MediaAttachment; error?: string }> {
  if (!file.type.startsWith('video/')) {
    return {
      attachment: null as unknown as MediaAttachment,
      error: 'Please select a valid video file (MP4, WebM, or MOV).',
    };
  }
  if (file.size > MAX_VIDEO_BYTES) {
    return {
      attachment: null as unknown as MediaAttachment,
      error: 'Video is larger than 50 MB. Please choose a shorter or smaller video.',
    };
  }

  const rawBuf = await file.arrayBuffer();
  const fingerprint = await computeFileFingerprint(rawBuf);
  const nowIso = new Date().toISOString();
  const hasReliableModified =
    typeof file.lastModified === 'number' &&
    file.lastModified > 946684800000 &&
    file.lastModified < Date.now() - 60_000;
  const capturedAt = hasReliableModified ? new Date(file.lastModified).toISOString() : nowIso;
  const timestampSource: MediaAttachment['timestampSource'] = hasReliableModified ? 'metadata' : 'uploaded';
  const durationSec = await loadVideoDuration(file);

  return {
    attachment: {
      id: uid('VID'),
      name: file.name,
      mimeType: file.type || 'video/mp4',
      sizeBytes: file.size,
      url: URL.createObjectURL(file),
      fingerprint,
      capturedAt,
      timestampSource,
      uploadedAt: nowIso,
      persisted: false,
      kind: 'video',
      durationSec,
    },
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
