import { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Bell,
  CheckCheck,
  ChevronDown,
  FileEdit,
  Globe,
  HelpCircle,
  LogOut,
  User,
  UserCog,
} from 'lucide-react';
import { BrandLogo } from '@/shared/BrandLogo';
import { ThemeToggle } from '@/shared/ThemeProvider';
import { HelpChatWidget } from '@/citizen/components/HelpChatWidget';
import { OPEN_NOTIFICATIONS_EVENT } from '@/citizen/ai/navigationIntent';
import { useAppStore } from '@/store/useAppStore';
import { LANGUAGE_MAP, SUPPORTED_LANGUAGES } from '@/i18n/languages';
import { switchAppLanguage } from '@/i18n';
import { formatRelativeTime } from '@/utils/format';
import { cn } from '@/utils/cn';
import type { CitizenUser, SupportedLanguageCode } from '@/types';

export function CitizenLayout() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const currentUser = useAppStore((s) => s.getCurrentUser()) as CitizenUser | null;
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const notifications = useAppStore((s) => s.notifications);
  const markRead = useAppStore((s) => s.markNotificationRead);
  const markAllRead = useAppStore((s) => s.markAllNotificationsRead);
  const logout = useAppStore((s) => s.logout);
  const startLogout = useAppStore((s) => s.startLogout);
  const isOnline = useAppStore((s) => s.isOnline);

  const [openMenu, setOpenMenu] = useState<'lang' | 'notif' | 'profile' | null>(null);
  const navRef = useRef<HTMLDivElement>(null);

  const langMeta = LANGUAGE_MAP[language] ?? LANGUAGE_MAP.en;
  const myNotifications = notifications.filter(
    (n) => n.recipientRole === 'citizen' && n.recipientId === currentUser?.id,
  );
  const unreadCount = myNotifications.filter((n) => !n.read).length;

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpenMenu(null);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    const onOpenNotifs = () => {
      setOpenMenu('notif');
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onEsc);
    window.addEventListener(OPEN_NOTIFICATIONS_EVENT, onOpenNotifs);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onEsc);
      window.removeEventListener(OPEN_NOTIFICATIONS_EVENT, onOpenNotifs);
    };
  }, []);

  const handleLangSwitch = async (code: SupportedLanguageCode) => {
    await switchAppLanguage(code);
    setLanguage(code, true);
    setOpenMenu(null);
  };

  const handleLogout = () => {
    setOpenMenu(null);
    startLogout('/login');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FCFBFC] app-shell">
      <a href="#citizen-main" className="skip-link">
        Skip to main content
      </a>

      {!isOnline && (
        <div
          role="alert"
          className="no-print bg-amber-600 px-4 py-2 text-center text-xs font-semibold text-white"
        >
          Offline — Complaints saved now remain as local drafts until you reconnect.
        </div>
      )}

      {/* Clean Full-Width Citizen Navbar (permanently fixed to viewport top) */}
      <header className="no-print fixed inset-x-0 top-0 z-40 w-full border-b border-[#E2E8F0] bg-white shadow-nav">
        <div
          ref={navRef}
          className="flex h-14 w-full items-center justify-between gap-3 px-3 sm:px-5 lg:px-6"
        >
          {/* Left: Logo + Name only */}
          <Link to="/citizen" className="shrink-0 focus-visible:outline-none">
            <BrandLogo compact />
          </Link>

          {/* Right: Theme Toggle | Language Dropdown | Notification Bell | Profile Dropdown */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Dark / Light Mode Toggle */}
            <ThemeToggle />

            {/* Language Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={openMenu === 'lang'}
                aria-haspopup="menu"
                onClick={() => setOpenMenu(openMenu === 'lang' ? null : 'lang')}
                className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-2.5 text-sm font-semibold text-[#172033] transition hover:border-[#176B43] hover:bg-[#F7F9F8] sm:px-3.5"
              >
                <Globe className="h-4 w-4 text-[#176B43]" />
                <span className="hidden xs:inline sm:inline">{langMeta.nativeName}</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#64748B]" />
              </button>

              {openMenu === 'lang' && (
                <div
                  role="menu"
                  className="absolute right-0 top-13 z-50 mt-1.5 w-48 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white py-1.5 shadow-modal"
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <button
                      key={l.code}
                      type="button"
                      role="menuitem"
                      onClick={() => handleLangSwitch(l.code)}
                      className={cn(
                        'flex w-full items-center justify-between px-4 py-2.5 text-left text-sm transition hover:bg-[#F7F9F8]',
                        l.code === language
                          ? 'bg-[#E8F5ED] font-bold text-[#0E4F32]'
                          : 'font-medium text-[#172033]',
                      )}
                    >
                      <span>{l.nativeName}</span>
                      <span className="text-xs text-[#64748B]">{l.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Notification Bell Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-label={`${t('nav.notifications', 'Notifications')} (${unreadCount})`}
                aria-expanded={openMenu === 'notif'}
                onClick={() => setOpenMenu(openMenu === 'notif' ? null : 'notif')}
                className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#172033] transition hover:border-[#176B43] hover:bg-[#F7F9F8]"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#DC2626] px-1 text-[11px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {openMenu === 'notif' && (
                <div
                  role="dialog"
                  aria-label={t('nav.notifications', 'Notifications')}
                  className="fixed inset-x-4 top-16 z-50 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-modal sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:mt-1 sm:w-[272px]"
                >
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] px-2.5 py-1.5">
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-[11px] font-bold text-[#172033]">
                        {t('nav.notifications', 'Notifications')}
                      </h3>
                      {unreadCount > 0 && (
                        <span className="rounded-full bg-[#E8F5ED] px-1.5 py-0 text-[10px] font-bold leading-4 text-[#0E4F32]">
                          {unreadCount}
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && currentUser && (
                      <button
                        type="button"
                        onClick={() => markAllRead('citizen', currentUser.id)}
                        className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#176B43] hover:underline"
                      >
                        <CheckCheck className="h-3 w-3" />
                        {t('nav.markAllRead', 'Mark all read')}
                      </button>
                    )}
                  </div>

                  <div className="no-scrollbar max-h-[208px] divide-y divide-[#F1F5F3] overflow-y-auto">
                    {myNotifications.length === 0 ? (
                      <p className="px-3 py-5 text-center text-[11px] text-[#64748B]">
                        {t('nav.noNotifications', 'No notifications yet.')}
                      </p>
                    ) : (
                      myNotifications.slice(0, 12).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            markRead(item.id);
                            setOpenMenu(null);
                            navigate(item.linkTo);
                          }}
                          className={cn(
                            'flex w-full items-start gap-2 px-2.5 py-1.5 text-left transition hover:bg-[#F7F9F8]',
                            !item.read && 'bg-[#E8F5ED]/55',
                          )}
                        >
                          <span
                            className={cn(
                              'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md',
                              !item.read ? 'bg-[#176B43]/10 text-[#176B43]' : 'bg-slate-100 text-[#64748B]',
                            )}
                          >
                            <Bell className="h-2.5 w-2.5" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="truncate text-[11px] font-semibold leading-tight text-[#172033]">
                                {item.title}
                              </span>
                              <span className="shrink-0 text-[9px] text-[#94A3B8]">
                                {formatRelativeTime(item.createdAt)}
                              </span>
                            </div>
                            <p className="line-clamp-1 text-[10px] leading-tight text-[#475569]">
                              {item.message}
                            </p>
                          </div>
                          {!item.read && (
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#176B43]" />
                          )}
                        </button>
                      ))
                    )}
                  </div>

                  <div className="border-t border-[#E2E8F0] px-2.5 py-1 text-center">
                    <Link
                      to="/citizen/notifications"
                      onClick={() => setOpenMenu(null)}
                      className="text-[10px] font-bold text-[#176B43] hover:underline"
                    >
                      {t('nav.viewAllNotifications', 'View all notifications')}
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-expanded={openMenu === 'profile'}
                aria-haspopup="menu"
                onClick={() => setOpenMenu(openMenu === 'profile' ? null : 'profile')}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white transition hover:border-[#176B43] hover:bg-[#F7F9F8]"
              >
                <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-[#E8F5ED] text-[#0E4F32]">
                  {currentUser?.avatarUrl ? (
                    <img src={currentUser.avatarUrl} alt={currentUser.fullName} className="h-full w-full object-cover" />
                  ) : (
                    <User className="h-4 w-4" />
                  )}
                </span>
              </button>

              {openMenu === 'profile' && (
                <div
                  role="menu"
                  className="absolute right-0 top-13 z-50 mt-1.5 w-64 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-modal"
                >
                  <div className="flex flex-col items-center gap-1.5 border-b border-[#E2E8F0] bg-[#FCFBFC] px-4 py-5 text-center">
                    <span className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-[#E8F5ED] text-[#0E4F32] ring-2 ring-[#E8F5ED]">
                      {currentUser?.avatarUrl ? (
                        <img src={currentUser.avatarUrl} alt={currentUser.fullName} className="h-full w-full object-cover" />
                      ) : (
                        <User className="h-7 w-7" />
                      )}
                    </span>
                    <p className="mt-1 truncate text-xs font-medium text-[#64748B]">
                      {currentUser?.mobile ?? ''}
                    </p>
                    <p className="truncate text-sm font-bold text-[#172033]">
                      {currentUser?.fullName ?? ''}
                    </p>
                  </div>

                  <div className="py-1.5">
                    <Link
                      to="/citizen/profile?tab=edit"
                      role="menuitem"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-[#172033] hover:bg-[#F7F9F8]"
                    >
                      <UserCog className="h-4 w-4 text-[#176B43]" />
                      <span>{t('nav.editProfile', 'Edit Profile')}</span>
                    </Link>
                    <Link
                      to="/citizen/profile?tab=drafts"
                      role="menuitem"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-[#172033] hover:bg-[#F7F9F8]"
                    >
                      <FileEdit className="h-4 w-4 text-[#176B43]" />
                      <span>{t('nav.savedDrafts', 'Saved Drafts')}</span>
                    </Link>
                    <Link
                      to="/citizen/help"
                      role="menuitem"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-[#172033] hover:bg-[#F7F9F8]"
                    >
                      <HelpCircle className="h-4 w-4 text-[#176B43]" />
                      <span>{t('nav.helpSupport', 'Help and Support')}</span>
                    </Link>
                  </div>

                  <div className="border-t border-[#E2E8F0] py-1.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-semibold text-[#DC2626] hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>{t('nav.logout', 'Logout')}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Full-Width Citizen Content Area */}
      <main id="citizen-main" className="w-full flex-1 px-3 pb-3 pt-[4.25rem] sm:px-5 lg:px-6 lg:pb-4 lg:pt-[4.5rem]">
        <Outlet />
      </main>

      {/* 3-Column Full-Width Footer */}
      <footer className="no-print mt-auto w-full border-t border-[#E2E8F0] bg-white">
        <div className="grid w-full grid-cols-1 gap-8 px-4 py-8 sm:px-6 md:grid-cols-12 lg:px-8">
          {/* Left: Logo, Name & 3-line description */}
          <div className="md:col-span-5 space-y-2.5">
            <Link to="/citizen" className="inline-block">
              <BrandLogo compact subtitle="Report. Resolve. Verify. Prevent." />
            </Link>
            <p className="max-w-md text-xs leading-relaxed text-[#64748B]">
              JANASEVA AI helps citizens report local civic issues easily in Telugu, Hindi, or English
              using voice, text, photographs, and real location detection. Track every update transparently
              and verify completed work with full accountability.
            </p>
          </div>

          {/* Middle: Navigation Links */}
          <div className="md:col-span-4 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#172033]">
              Navigation
            </h3>
            <nav aria-label="Footer navigation" className="grid grid-cols-2 gap-y-2 text-xs font-medium text-[#475569]">
              <Link to="/citizen" className="hover:text-[#176B43] hover:underline">
                Home
              </Link>
              <Link to="/citizen/report/voice" className="hover:text-[#176B43] hover:underline">
                {t('home.speakTitle', 'Speak Your Problem')}
              </Link>
              <Link to="/citizen/report/text" className="hover:text-[#176B43] hover:underline">
                {t('home.tellTitle', 'Tell Your Problem')}
              </Link>
              <Link to="/citizen/complaints/table" className="hover:text-[#176B43] hover:underline">
                {t('footer.myComplaints', 'My Complaints')}
              </Link>
              <Link to="/citizen/help" className="hover:text-[#176B43] hover:underline">
                {t('footer.helpSupport', 'Help and Support')}
              </Link>
              <Link to="/citizen/notifications" className="hover:text-[#176B43] hover:underline">
                {t('nav.notifications', 'Notifications')}
              </Link>
            </nav>
          </div>

          {/* Right: Policies, Security & About */}
          <div className="md:col-span-3 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#172033]">
              Platform &amp; Policies
            </h3>
            <nav aria-label="Legal and info navigation" className="flex flex-col gap-2 text-xs font-medium text-[#475569]">
              <Link to="/citizen/about" className="hover:text-[#176B43] hover:underline">
                {t('footer.about', 'About JANASEVA AI')}
              </Link>
              <Link to="/citizen/terms" className="hover:text-[#176B43] hover:underline">
                Terms and Conditions
              </Link>
              <Link to="/citizen/security" className="hover:text-[#176B43] hover:underline">
                Security
              </Link>
              <Link to="/citizen/privacy" className="hover:text-[#176B43] hover:underline">
                {t('footer.privacy', 'Privacy')}
              </Link>
            </nav>
          </div>
        </div>

        <div className="border-t border-[#E2E8F0] bg-[#FCFBFC] px-4 py-3 text-center text-[11px] text-[#64748B] sm:px-6 lg:px-8">
          {t('footer.copyright', { year: new Date().getFullYear(), defaultValue: `© ${new Date().getFullYear()} JANASEVA AI` })} · Report. Resolve. Verify. Prevent.
        </div>
      </footer>

      {/* Floating Help & Support Bot (Bottom-Right) */}
      <HelpChatWidget />
    </div>
  );
}
