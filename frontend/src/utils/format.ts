export function formatDate(iso: string, locale = 'en-IN'): string {
  try {
    return new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function formatDateTime(iso: string, locale = 'en-IN'): string {
  try {
    return new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 16).replace('T', ' ');
  }
}

/** Formats a photo timestamp into two clean lines: "21 December 2026" and "12:45 PM" */
export function formatPhotoTimestamp(iso: string, locale = 'en-IN'): { dateLine: string; timeLine: string } {
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) {
      return { dateLine: iso.slice(0, 10), timeLine: '' };
    }
    const dateLine = new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(dt);
    const timeLine = new Intl.DateTimeFormat(locale, {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(dt);
    return { dateLine, timeLine };
  } catch {
    return { dateLine: iso.slice(0, 10), timeLine: '' };
  }
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const abs = Math.abs(diffMs);
  const isFuture = diffMs < 0;
  const mins = Math.round(abs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return isFuture ? `In ${mins}m` : `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return isFuture ? `In ${hrs}h` : `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  if (days < 30) return isFuture ? `In ${days}d` : `${days}d ago`;
  return formatDate(iso);
}

export function hoursBetween(startIso: string, endIso: string): number {
  return Math.max(0.5, Math.round(((new Date(endIso).getTime() - new Date(startIso).getTime()) / 3600000) * 10) / 10);
}

export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function isIsoOverdue(deadlineIso: string, status: string): boolean {
  if (status === 'RESOLVED' || status === 'DRAFT') return false;
  return new Date(deadlineIso).getTime() < Date.now();
}

export function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number | boolean | null | undefined>>): void {
  const escapeCell = (value: string | number | boolean | null | undefined) => {
    const str = value == null ? '' : String(value);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\r\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
