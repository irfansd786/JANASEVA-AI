import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Bell, CheckCheck } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { formatRelativeTime } from '@/utils/format';
import { cn } from '@/utils/cn';

export function NotificationsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const currentUser = useAppStore((s) => s.getCurrentUser());
  const notifications = useAppStore((s) => s.notifications);
  const markRead = useAppStore((s) => s.markNotificationRead);
  const markAllRead = useAppStore((s) => s.markAllNotificationsRead);

  const items = notifications.filter(
    (n) => n.recipientRole === 'citizen' && n.recipientId === currentUser?.id,
  );
  const unread = items.filter((n) => !n.read).length;

  return (
    <div className="w-full space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/citizen')}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-bold text-[#176B43] hover:bg-[#E8F5ED]"
          >
            <ArrowLeft className="h-4 w-4" />
            {t('common.back', 'Back')}
          </button>
          <h1 className="text-2xl font-extrabold text-[#172033]">
            {t('nav.notifications', 'Notifications')}
          </h1>
        </div>

        {unread > 0 && currentUser && (
          <button
            type="button"
            onClick={() => markAllRead('citizen', currentUser.id)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#E8F5ED] px-4 py-2 text-xs font-bold text-[#0E4F32] hover:bg-[#d5ecdf]"
          >
            <CheckCheck className="h-4 w-4" />
            {t('nav.markAllRead', 'Mark all read')}
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#CBD5E1] bg-white p-12 text-center">
          <Bell className="mx-auto mb-3 h-10 w-10 text-[#94A3B8]" />
          <p className="text-base font-semibold text-[#475569]">
            {t('nav.noNotifications', 'No notifications yet.')}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white divide-y divide-[#F1F5F3] shadow-card">
          {items.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => {
                markRead(n.id);
                navigate(n.linkTo);
              }}
              className={cn(
                'flex w-full flex-col gap-1 px-5 py-4 text-left transition hover:bg-[#F7F9F8]',
                !n.read && 'bg-[#E8F5ED]/55',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-[#172033]">{n.title}</span>
                <span className="text-xs text-[#64748B]">{formatRelativeTime(n.createdAt)}</span>
              </div>
              <p className="text-sm text-[#475569]">{n.message}</p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
