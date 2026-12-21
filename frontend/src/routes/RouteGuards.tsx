import { Navigate, Outlet } from 'react-router-dom';
import { useAppStore } from '@/store/useAppStore';
import { PortalOpenTransition } from '@/shared/PortalOpenTransition';
import type { UserRole } from '@/types';

export function RequireRole({ role }: { role: UserRole }) {
  const activeRole = useAppStore((s) => s.activeSessionRole);
  const currentUser = useAppStore((s) => s.getCurrentUser());

  if (!currentUser || activeRole !== role) {
    if (role === 'officer') return <Navigate to="/officer/login" replace />;
    if (role === 'admin') return <Navigate to="/admin/login" replace />;
    return <Navigate to="/login" replace />;
  }

  return (
    <PortalOpenTransition>
      <Outlet />
    </PortalOpenTransition>
  );
}

export function RootRedirect() {
  const languageSelected = useAppStore((s) => s.languageSelected);
  const activeRole = useAppStore((s) => s.activeSessionRole);
  const currentUser = useAppStore((s) => s.getCurrentUser());

  if (currentUser && activeRole === 'citizen') return <Navigate to="/citizen" replace />;
  if (currentUser && activeRole === 'officer') return <Navigate to="/officer" replace />;
  if (currentUser && activeRole === 'admin') return <Navigate to="/admin" replace />;
  if (!languageSelected) return <Navigate to="/language" replace />;
  return <Navigate to="/login" replace />;
}
