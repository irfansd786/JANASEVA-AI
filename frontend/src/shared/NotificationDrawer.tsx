import { useState, useRef, useEffect } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store/useAppStore';
import { formatRelativeTime } from '@/utils/format';
import { cn } from '@/utils/cn';
import type { UserRole } from '@/types';

export function NotificationBell({ role, userId }: { role: UserRole; userId: string }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const ref = useRef<HTMLDivElement>(null);
  const notifications = useAppStore((s) => s.notifications);
  const markRead = useAppStore((s) => s.markNotificationRead);
  const markAllRead = useAppStore((s) => s.markAllNotificationsRead);

  const items = notifications.filter(
    (n) =>
      n.recipientRole === role &&
      (n.recipientId === userId || (role === 'admin' && n.recipientId === 'all_admins')),
  );
  const unreadCount = items.filter((n) => !n.read).length;

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    if (open) document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={`Notifications (${unreadCount} unread)`}
        aria-expanded={open}
        className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#172033] hover:bg-[#F7F9F8] transition"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#DC2626] px-1 text-[11px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="fixed inset-x-4 top-16 z-50 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-modal sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-[272px]"
        >
          <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3">
            <h3 className="text-sm font-bold text-[#172033]">
              Notifications {unreadCount > 0 && `(${unreadCount})`}
            </h3>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllRead(role, userId)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#176B43] hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>
          <div className="no-scrollbar max-h-[208px] overflow-y-auto divide-y divide-[#F1F5F3]">
            {items.length === 0 ? (
              <p className="p-6 text-center text-sm text-[#64748B]">No notifications yet.</p>
            ) : (
              items.slice(0, 15).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    markRead(item.id);
                    setOpen(false);
                    navigate(item.linkTo);
                  }}
                  className={cn(
                    'flex w-full flex-col gap-1 px-4 py-3 text-left transition hover:bg-[#F7F9F8]',
                    !item.read && 'bg-[#E8F5ED]/55',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#172033]">{item.title}</span>
                    {!item.read && <span className="h-2 w-2 rounded-full bg-[#176B43] shrink-0" />}
                  </div>
                  <p className="text-xs text-[#64748B] line-clamp-2">{item.message}</p>
                  <span className="text-[11px] text-[#94A3B8]">{formatRelativeTime(item.createdAt)}</span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
