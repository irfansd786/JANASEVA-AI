import { useTranslation } from 'react-i18next';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  RefreshCcw,
  Wrench,
} from 'lucide-react';
import type { ComplaintStatus, PriorityLevel } from '@/types';
import { cn } from '@/utils/cn';

const STATUS_STYLES: Record<ComplaintStatus, { bg: string; text: string; border: string; icon: typeof Clock }> = {
  DRAFT: { bg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-200', icon: FileText },
  SUBMITTED: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', icon: Clock },
  UNDER_REVIEW: { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200', icon: Eye },
  ASSIGNED: { bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200', icon: ArrowUpRight },
  IN_PROGRESS: { bg: 'bg-amber-50', text: 'text-amber-800', border: 'border-amber-200', icon: Wrench },
  AWAITING_VERIFICATION: { bg: 'bg-violet-50', text: 'text-violet-800', border: 'border-violet-200', icon: Eye },
  RESOLVED: { bg: 'bg-[#E8F5ED]', text: 'text-[#0E4F32]', border: 'border-emerald-200', icon: CheckCircle2 },
  REOPENED: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200', icon: RefreshCcw },
  ESCALATED: { bg: 'bg-red-50', text: 'text-[#DC2626]', border: 'border-red-200', icon: AlertOctagon },
};

export function StatusBadge({ status, className }: { status: ComplaintStatus; className?: string }) {
  const { t } = useTranslation();
  const cfg = STATUS_STYLES[status] ?? STATUS_STYLES.SUBMITTED;
  const Icon = cfg.icon;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap',
        cfg.bg,
        cfg.text,
        cfg.border,
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{t(`status.${status}`, status.replace(/_/g, ' '))}</span>
    </span>
  );
}

const PRIORITY_STYLES: Record<PriorityLevel, { bg: string; text: string; border: string; icon?: typeof AlertTriangle }> = {
  CRITICAL: { bg: 'bg-red-600', text: 'text-white', border: 'border-red-600', icon: AlertOctagon },
  HIGH: { bg: 'bg-orange-50', text: 'text-[#D97706]', border: 'border-orange-200', icon: AlertTriangle },
  MEDIUM: { bg: 'bg-blue-50', text: 'text-[#2563EB]', border: 'border-blue-200' },
  LOW: { bg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-200' },
};

export function PriorityBadge({ priority, className }: { priority: PriorityLevel; className?: string }) {
  const { t } = useTranslation();
  const cfg = PRIORITY_STYLES[priority] ?? PRIORITY_STYLES.MEDIUM;
  const Icon = cfg.icon;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
        cfg.bg,
        cfg.text,
        cfg.border,
        className,
      )}
    >
      {Icon && <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />}
      <span>{t(`priority.${priority}`, priority)}</span>
    </span>
  );
}
