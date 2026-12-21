import type { NotificationItem, UserRole } from '@/types';
import { uid } from '@/utils/cn';

export function createNotification(params: {
  recipientRole: UserRole;
  recipientId: string;
  title: string;
  message: string;
  category: NotificationItem['category'];
  linkTo: string;
  relatedId?: string;
}): NotificationItem {
  return {
    id: uid('NOT'),
    ...params,
    read: false,
    createdAt: new Date().toISOString(),
  };
}
