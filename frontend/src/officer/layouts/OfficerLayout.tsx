import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ClipboardList,
  Clock,
  Globe,
  LayoutDashboard,
  ListTodo,
  LogOut,
  MapPin,
  Menu,
  Search,
  User,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/shared/BrandLogo';
import { ThemeToggle } from '@/shared/ThemeProvider';
import { useAppStore } from '@/store/useAppStore';
import { LANGUAGE_MAP, SUPPORTED_LANGUAGES } from '@/i18n/languages';
import { getStaffLabels, type StaffNavLabels } from '@/i18n/staffLabels';
import { switchAppLanguage } from '@/i18n';
import { formatRelativeTime } from '@/utils/format';
import type { OfficerUser, SupportedLanguageCode } from '@/types';
import { cn } from '@/utils/cn';

const NAV_ITEMS: Array<{ to: string; key: keyof StaffNavLabels; icon: typeof LayoutDashboard; end?: boolean }> = [
  { to: '/officer', key: 'officerDashboard', icon: LayoutDashboard, end: true },
  { to: '/officer/complaints', key: 'officerAssigned', icon: ClipboardList },
  { to: '/officer/map', key: 'officerMap', icon: MapPin },
  { to: '/officer/tasks', key: 'officerTasks', icon: ListTodo },
  { to: '/officer/escalations', key: 'officerEscalations', icon: AlertTriangle },
  { to: '/officer/evidence', key: 'officerEvidence', icon: CheckCircle2 },
  { to: '/officer/history', key: 'officerHistory', icon: Clock },
];

function getOfficerPageTitle(pathname: string, L: StaffNavLabels): string {
  if (pathname === '/officer' || pathname === '/officer/') return L.officerDashboard;
  if (pathname.startsWith('/officer/complaints/')) return L.officerComplaintDetails;
  if (pathname.startsWith('/officer/complaints')) return L.officerAssigned;
  if (pathname.startsWith('/officer/map')) return L.officerMap;
  if (pathname.startsWith('/officer/tasks')) return L.officerTasks;
  if (pathname.startsWith('/officer/escalations')) return L.officerEscalations;
  if (pathname.startsWith('/officer/resolved') || pathname.startsWith('/officer/evidence')) {
    return L.officerEvidence;
  }
  if (pathname.startsWith('/officer/history')) return L.officerHistory;
  if (pathname.startsWith('/officer/notifications')) return L.officerNotifications;
  if (pathname.startsWith('/officer/profile')) return L.officerProfile;
  return L.officerPortal;
}

export function OfficerLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const officer = useAppStore((s) => s.getCurrentUser()) as OfficerUser | null;
  const departments = useAppStore((s) => s.departments);
  const notifications = useAppStore((s) => s.notifications);
  const markRead = useAppStore((s) => s.markNotificationRead);
  const markAllRead = useAppStore((s) => s.markAllNotificationsRead);
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const logout = useAppStore((s) => s.logout);
  const startLogout = useAppStore((s) => s.startLogout);

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [openMenu, setOpenMenu] = useState<'lang' | 'notif' | 'profile' | null>(null);
  const navActionsRef = useRef<HTMLDivElement>(null);

  const dept = departments.find((d) => d.id === officer?.departmentId);
  const langMeta = LANGUAGE_MAP[language] ?? LANGUAGE_MAP.en;
  const L = getStaffLabels(language);
  const pageTitle = getOfficerPageTitle(location.pathname, L);

  const myNotifications = notifications.filter(
    (n) => n.recipientRole === 'officer' && (n.recipientId === officer?.id || n.recipientId === officer?.departmentId),
  );
  const unreadCount = myNotifications.filter((n) => !n.read).length;

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (navActionsRef.current && !navActionsRef.current.contains(e.target as Node)) setOpenMenu(null);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onEsc);
    };
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`/officer/complaints?q=${encodeURIComponent(searchQuery.trim())}`);
    setSearchQuery('');
  };

  const handleLangSwitch = async (code: SupportedLanguageCode) => {
    await switchAppLanguage(code);
    setLanguage(code, true);
    setOpenMenu(null);
  };

  const handleLogout = () => {
    setOpenMenu(null);
    startLogout('/officer/login');
  };

  const sidebarContent = (isMobile = false) => {
    const isCollapsed = collapsed && !isMobile;
    return (
      <div className="flex h-full w-full flex-col bg-[#0E4F32] text-white">
        <div
          className={cn(
            'flex h-16 shrink-0 items-center border-b border-white/10',
            isCollapsed ? 'justify-center px-2' : 'justify-between px-3.5',
          )}
        >
          {!isCollapsed && (
            <Link to="/officer" onClick={() => setMobileOpen(false)} className="min-w-0 truncate">
              <BrandLogo dark compact subtitle={L.officerPortal} />
            </Link>
          )}
          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg text-emerald-100 hover:bg-white/15 hover:text-white lg:inline-flex"
            >
              <ChevronLeft className={cn('h-4 w-4 transition-transform duration-200', isCollapsed && 'rotate-180')} />
            </button>
          )}
        </div>

        <nav aria-label="Officer navigation" className={cn('flex-1 space-y-1 overflow-y-auto py-3', isCollapsed ? 'px-2' : 'px-2.5')}>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const label = L[item.key];
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                title={isCollapsed ? label : undefined}
                className={({ isActive }) =>
                  cn(
                    'flex h-10 items-center rounded-xl text-[13px] font-medium transition-colors',
                    isCollapsed ? 'justify-center px-0' : 'gap-3 px-3',
                    isActive
                      ? 'bg-white font-bold text-[#0E4F32] shadow-sm'
                      : 'text-emerald-50/90 hover:bg-white/10 hover:text-white',
                  )
                }
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                {!isCollapsed && <span className="truncate">{label}</span>}
              </NavLink>
            );
          })}
        </nav>
      </div>
    );
  };

  return (
    <div className="app-shell flex h-screen w-full overflow-hidden bg-[#FCFBFC]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden h-screen shrink-0 flex-col border-r border-[#0b3f28] transition-[width] duration-200 lg:flex',
          collapsed ? 'w-[68px]' : 'w-[244px]',
        )}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="h-full w-[276px] max-w-[84vw] shadow-2xl">{sidebarContent(true)}</div>
          <div className="flex-1 bg-slate-900/45" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Column (scrolls independently while sidebar stays fixed) */}
      <div data-scroll-container="main" className="flex h-screen min-w-0 flex-1 flex-col overflow-y-auto overflow-x-hidden overscroll-none">
        <header className="no-print sticky top-0 z-30 flex h-16 w-full shrink-0 items-center justify-between gap-3 border-b border-[#E2E8F0] bg-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E2E8F0] text-[#172033] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="truncate text-base font-extrabold text-[#172033] sm:text-lg">{pageTitle}</h1>
            <form onSubmit={handleSearch} className="relative hidden w-64 md:block xl:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={L.searchPlaceholder}
                className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-[#F7F9F8] pl-9 pr-3 text-sm focus:border-[#176B43] focus:bg-white focus:outline-none"
              />
            </form>
          </div>

          <div ref={navActionsRef} className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <ThemeToggle compact />

            {/* Language Selector */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={openMenu === 'lang'}
                onClick={() => setOpenMenu(openMenu === 'lang' ? null : 'lang')}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-2.5 text-xs font-semibold text-[#172033] transition hover:border-[#176B43]"
              >
                <Globe className="h-4 w-4 text-[#176B43]" />
                <span className="hidden sm:inline">{langMeta.nativeName}</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#64748B]" />
              </button>
              {openMenu === 'lang' && (
                <div role="menu" className="absolute right-0 top-12 z-50 w-44 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white py-1.5 shadow-modal">
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <button
                      key={l.code}
                      type="button"
                      role="menuitem"
                      onClick={() => void handleLangSwitch(l.code)}
                      className={cn(
                        'flex w-full items-center justify-between px-4 py-2 text-left text-xs transition hover:bg-[#F7F9F8]',
                        l.code === language ? 'bg-[#E8F5ED] font-bold text-[#0E4F32]' : 'font-medium text-[#172033]',
                      )}
                    >
                      <span>{l.nativeName}</span>
                      <span className="text-[11px] text-[#64748B]">{l.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Notification Bell Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-label={`Notifications (${unreadCount})`}
                aria-expanded={openMenu === 'notif'}
                onClick={() => setOpenMenu(openMenu === 'notif' ? null : 'notif')}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#172033] transition hover:border-[#176B43]"
              >
                <Bell className="h-4.5 w-4.5" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
              {openMenu === 'notif' && (
                <div className="fixed inset-x-4 top-16 z-50 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-modal sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-[272px]">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] px-2.5 py-1.5">
                    <h3 className="text-[11px] font-bold text-[#172033]">
                      {L.notifications} {unreadCount > 0 && `(${unreadCount})`}
                    </h3>
                    {unreadCount > 0 && officer && (
                      <button
                        type="button"
                        onClick={() => markAllRead('officer', officer.id)}
                        className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#176B43] hover:underline"
                      >
                        <CheckCheck className="h-3 w-3" /> {L.markAllRead}
                      </button>
                    )}
                  </div>
                  <div className="no-scrollbar max-h-[208px] divide-y divide-[#F1F5F3] overflow-y-auto">
                    {myNotifications.length === 0 ? (
                      <p className="p-6 text-center text-xs text-[#64748B]">{L.noNotifications}</p>
                    ) : (
                      myNotifications.slice(0, 10).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            markRead(item.id);
                            setOpenMenu(null);
                            navigate(item.linkTo);
                          }}
                          className={cn(
                            'flex w-full flex-col gap-0.5 px-4 py-3 text-left transition hover:bg-[#F7F9F8]',
                            !item.read && 'bg-[#E8F5ED]/60',
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#172033]">{item.title}</span>
                            {!item.read && <span className="h-2 w-2 shrink-0 rounded-full bg-[#176B43]" />}
                          </div>
                          <p className="line-clamp-2 text-xs text-[#475569]">{item.message}</p>
                          <span className="text-[11px] text-[#94A3B8]">{formatRelativeTime(item.createdAt)}</span>
                        </button>
                      ))
                    )}
                  </div>
                  <div className="border-t border-[#E2E8F0] px-4 py-2 text-center">
                    <Link
                      to="/officer/notifications"
                      onClick={() => setOpenMenu(null)}
                      className="text-xs font-bold text-[#176B43] hover:underline"
                    >
                      {L.viewAllNotifications}
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-label="Open profile menu"
                aria-expanded={openMenu === 'profile'}
                onClick={() => setOpenMenu(openMenu === 'profile' ? null : 'profile')}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white transition hover:border-[#176B43]"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#0E4F32] text-xs font-bold text-white">
                  {officer?.avatarUrl ? (
                    <img src={officer.avatarUrl} alt={officer.fullName} className="h-full w-full object-cover" />
                  ) : (
                    officer?.fullName.slice(0, 1) ?? 'O'
                  )}
                </span>
              </button>

              {openMenu === 'profile' && (
                <div role="menu" className="absolute right-0 top-12 z-50 w-72 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-modal">
                  <div className="flex flex-col items-center gap-1 border-b border-[#E2E8F0] bg-[#FCFBFC] px-4 py-4 text-center">
                    <span className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-[#0E4F32] text-lg font-extrabold text-white ring-2 ring-[#E8F5ED]">
                      {officer?.avatarUrl ? (
                        <img src={officer.avatarUrl} alt={officer.fullName} className="h-full w-full object-cover" />
                      ) : (
                        officer?.fullName.slice(0, 1) ?? 'O'
                      )}
                    </span>
                    <p className="mt-1 text-sm font-bold text-[#172033]">{officer?.fullName}</p>
                    <p className="text-xs text-[#64748B]">{officer?.designation}</p>
                    {dept && (
                      <span className="mt-1 rounded-full bg-[#E8F5ED] px-2.5 py-0.5 text-[11px] font-bold text-[#0E4F32]">
                        {dept.name}
                      </span>
                    )}
                  </div>
                  <div className="py-1.5">
                    <Link
                      to="/officer/profile"
                      role="menuitem"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-[#172033] hover:bg-[#F7F9F8]"
                    >
                      <User className="h-4 w-4 text-[#176B43]" /> {L.viewProfile}
                    </Link>
                  </div>
                  <div className="border-t border-[#E2E8F0] py-1.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-semibold text-[#DC2626] hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" /> {L.logout}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="w-full flex-1 p-4 sm:p-5 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
