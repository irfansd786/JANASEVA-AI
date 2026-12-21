import { useNavigate } from 'react-router-dom';
import { CheckCheck } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { formatRelativeTime } from '@/utils/format';
import type { OfficerUser } from '@/types';

export function OfficerNotificationsPage() {
  const navigate = useNavigate();
  const officer = useAppStore((s) => s.getCurrentUser()) as OfficerUser | null;
  const notifications = useAppStore((s) => s.notifications);
  const markRead = useAppStore((s) => s.markNotificationRead);
  const markAllRead = useAppStore((s) => s.markAllNotificationsRead);

  const items = notifications.filter((n) => n.recipientRole === 'officer' && n.recipientId === officer?.id);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-[#172033]">Notifications</h1>
        {officer && (
          <button
            type="button"
            onClick={() => markAllRead('officer', officer.id)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#E8F5ED] px-3.5 py-2 text-xs font-bold text-[#0E4F32]"
          >
            <CheckCheck className="h-4 w-4" /> Mark all read
          </button>
        )}
      </div>
      <div className="rounded-2xl border border-[#E2E8F0] bg-white divide-y divide-[#F1F5F3] shadow-card">
        {items.length === 0 ? (
          <p className="p-8 text-center text-sm text-[#64748B]">No notifications for your account.</p>
        ) : (
          items.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => {
                markRead(n.id);
                navigate(n.linkTo);
              }}
              className={`flex w-full flex-col gap-1 p-4 text-left hover:bg-[#F7F9F8] ${!n.read ? 'bg-[#E8F5ED]/45' : ''}`}
            >
              <div className="flex justify-between gap-2 text-sm font-bold text-[#172033]">
                <span>{n.title}</span>
                <span className="text-xs font-normal text-[#64748B]">{formatRelativeTime(n.createdAt)}</span>
              </div>
              <p className="text-xs text-[#475569]">{n.message}</p>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
