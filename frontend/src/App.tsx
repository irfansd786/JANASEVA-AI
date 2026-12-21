import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAppStore } from '@/store/useAppStore';
import { applyDocumentLanguage } from '@/i18n';
import { RequireRole, RootRedirect } from '@/routes/RouteGuards';
import { ScrollToTop } from '@/shared/ScrollToTop';
import { LogoutTransition } from '@/shared/LogoutTransition';
import { ToastNotification } from '@/shared/ToastNotification';
import { LandingPage } from '@/landing/LandingPage';
import { ThemeProvider } from '@/shared/ThemeProvider';

// Auth
import { LanguageSelectionPage } from '@/auth/pages/LanguageSelectionPage';
import { CitizenLoginPage } from '@/auth/pages/CitizenLoginPage';
import { CitizenRegisterPage } from '@/auth/pages/CitizenRegisterPage';
import { StaffLoginPage } from '@/auth/pages/StaffLoginPage';

// Citizen Portal
import { CitizenLayout } from '@/citizen/layouts/CitizenLayout';
import { CitizenHomePage } from '@/citizen/pages/CitizenHomePage';
import { VoiceReportPage } from '@/citizen/pages/VoiceReportPage';
import { CategoriesPage } from '@/citizen/pages/CategoriesPage';
import { PhotoReportPage } from '@/citizen/pages/PhotoReportPage';
import { TextReportPage } from '@/citizen/pages/TextReportPage';
import { PublicServiceReportPage } from '@/citizen/pages/PublicServiceReportPage';
import { EducationWelfareReportPage } from '@/citizen/pages/EducationWelfareReportPage';
import { ConfirmComplaintPage } from '@/citizen/pages/ConfirmComplaintPage';
import { MyComplaintsPage } from '@/citizen/pages/MyComplaintsPage';
import { TrackComplaintPage } from '@/citizen/pages/TrackComplaintPage';
import { VerifyResolutionPage } from '@/citizen/pages/VerifyResolutionPage';
import { AIAssistantPage } from '@/citizen/pages/AIAssistantPage';
import { ProfilePage } from '@/citizen/pages/ProfilePage';
import { NotificationsPage } from '@/citizen/pages/NotificationsPage';
import { CitizenTablePage } from '@/citizen/pages/CitizenTablePage';
import { AboutPage, PrivacyPage, SecurityPage, TermsPage } from '@/citizen/pages/InfoPages';

// Officer Portal
import { OfficerLayout } from '@/officer/layouts/OfficerLayout';
import { OfficerDashboardPage } from '@/officer/pages/OfficerDashboardPage';
import { AssignedComplaintsPage } from '@/officer/pages/AssignedComplaintsPage';
import { IncidentDetailPage } from '@/officer/pages/IncidentDetailPage';
import { OfficerMapPage } from '@/officer/pages/OfficerMapPage';
import { OfficerTasksPage } from '@/officer/pages/OfficerTasksPage';
import { OfficerAIRecommendationsPage } from '@/officer/pages/OfficerAIRecommendationsPage';
import { OfficerEscalationsPage } from '@/officer/pages/OfficerEscalationsPage';
import { OfficerResolvedEvidencePage } from '@/officer/pages/OfficerResolvedEvidencePage';
import { OfficerHistoryPage } from '@/officer/pages/OfficerHistoryPage';
import { OfficerNotificationsPage } from '@/officer/pages/OfficerNotificationsPage';
import { OfficerProfilePage } from '@/officer/pages/OfficerProfilePage';

// Admin Portal
import { AdminLayout } from '@/admin/layouts/AdminLayout';
import { AdminDashboardPage } from '@/admin/pages/AdminDashboardPage';
import { AdminComplaintsPage } from '@/admin/pages/AdminComplaintsPage';
import { AdminIncidentsPage } from '@/admin/pages/AdminIncidentsPage';
import { AdminMapPage } from '@/admin/pages/AdminMapPage';
import { AdminEscalationsPage } from '@/admin/pages/AdminEscalationsPage';
import { AdminDepartmentsPage } from '@/admin/pages/AdminDepartmentsPage';
import { AdminDepartmentDetailPage } from '@/admin/pages/AdminDepartmentDetailPage';
import { AdminVerificationPage } from '@/admin/pages/AdminVerificationPage';
import { AdminRecurringPage } from '@/admin/pages/AdminRecurringPage';
import { AdminPreventivePage } from '@/admin/pages/AdminPreventivePage';
import { AdminAnalyticsPage } from '@/admin/pages/AdminAnalyticsPage';
import { AdminFeedbackPage } from '@/admin/pages/AdminFeedbackPage';
import { AdminReportsPage } from '@/admin/pages/AdminReportsPage';
import { AdminAuditPage, AdminSettingsPage } from '@/admin/pages/AdminAuditPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1 },
  },
});

export function App() {
  const initCrossTabSync = useAppStore((s) => s.initCrossTabSync);
  const accessibility = useAppStore((s) => s.accessibility);
  const language = useAppStore((s) => s.language);

  useEffect(() => initCrossTabSync(), [initCrossTabSync]);

  useEffect(() => {
    const root = document.documentElement;
    const scaleMap = { normal: '1', large: '1.12', xlarge: '1.22' };
    root.style.setProperty('--text-scale', scaleMap[accessibility.textSize]);
    root.classList.toggle('high-contrast', accessibility.highContrast);
    root.classList.toggle('reduced-motion', accessibility.reducedMotion);
  }, [accessibility]);

  useEffect(() => {
    applyDocumentLanguage(language);
  }, [language]);

  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <ScrollToTop />
          <LogoutTransition />
          <ToastNotification />
          <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/app" element={<RootRedirect />} />
          <Route path="/privacy" element={<div className="min-h-screen bg-[#EAF3EC]/35 px-4 py-10 sm:px-6 lg:px-10"><PrivacyPage /></div>} />
          <Route path="/language" element={<LanguageSelectionPage />} />
          <Route path="/login" element={<CitizenLoginPage />} />
          <Route path="/register" element={<CitizenRegisterPage />} />
          <Route path="/officer/login" element={<StaffLoginPage portal="officer" />} />
          <Route path="/admin/login" element={<StaffLoginPage portal="admin" />} />

          {/* Citizen Portal */}
          <Route element={<RequireRole role="citizen" />}>
            <Route path="/citizen" element={<CitizenLayout />}>
              <Route index element={<CitizenHomePage />} />
              <Route path="report/voice" element={<VoiceReportPage />} />
              <Route path="report/categories" element={<CategoriesPage />} />
              <Route path="report/category/public_service_accountability" element={<PublicServiceReportPage />} />
              <Route path="report/category/education_welfare" element={<EducationWelfareReportPage />} />
              <Route path="report/category/:categoryId" element={<TextReportPage />} />
              <Route path="report/photo" element={<PhotoReportPage />} />
              <Route path="report/text" element={<TextReportPage />} />
              <Route path="report/confirm" element={<ConfirmComplaintPage />} />
              <Route path="complaints" element={<MyComplaintsPage />} />
              <Route path="complaints/table" element={<CitizenTablePage />} />
              <Route path="complaints/registered" element={<MyComplaintsPage statusGroup="registered" />} />
              <Route path="complaints/in-progress" element={<MyComplaintsPage statusGroup="in-progress" />} />
              <Route path="complaints/resolved" element={<MyComplaintsPage statusGroup="resolved" />} />
              <Route path="complaints/reopened" element={<MyComplaintsPage statusGroup="reopened" />} />
              <Route path="track/:id" element={<TrackComplaintPage />} />
              <Route path="verify/:id" element={<VerifyResolutionPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="help" element={<AIAssistantPage />} />
              <Route path="about" element={<AboutPage />} />
              <Route path="terms" element={<TermsPage />} />
              <Route path="security" element={<SecurityPage />} />
              <Route path="privacy" element={<PrivacyPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>
          </Route>

          {/* Government Officer Portal */}
          <Route element={<RequireRole role="officer" />}>
            <Route path="/officer" element={<OfficerLayout />}>
              <Route index element={<OfficerDashboardPage />} />
              <Route path="complaints" element={<AssignedComplaintsPage />} />
              <Route path="complaints/:id" element={<IncidentDetailPage />} />
              <Route path="map" element={<OfficerMapPage />} />
              <Route path="tasks" element={<OfficerTasksPage />} />
              <Route path="ai-recommendations" element={<OfficerAIRecommendationsPage />} />
              <Route path="evidence" element={<OfficerResolvedEvidencePage />} />
              <Route path="escalations" element={<OfficerEscalationsPage />} />
              <Route path="resolved" element={<OfficerResolvedEvidencePage />} />
              <Route path="history" element={<OfficerHistoryPage />} />
              <Route path="notifications" element={<OfficerNotificationsPage />} />
              <Route path="profile" element={<OfficerProfilePage />} />
            </Route>
          </Route>

          {/* Super Admin Portal */}
          <Route element={<RequireRole role="admin" />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="complaints" element={<AdminComplaintsPage />} />
              <Route path="incidents" element={<AdminIncidentsPage />} />
              <Route path="map" element={<AdminMapPage />} />
              <Route path="escalations" element={<AdminEscalationsPage />} />
              <Route path="departments" element={<AdminDepartmentsPage />} />
              <Route path="departments/:departmentId" element={<AdminDepartmentDetailPage />} />
              <Route path="officers" element={<Navigate to="/admin/departments" replace />} />
              <Route path="verification" element={<AdminVerificationPage />} />
              <Route path="recurring" element={<AdminRecurringPage />} />
              <Route path="preventive" element={<AdminPreventivePage />} />
              <Route path="analytics" element={<AdminAnalyticsPage />} />
              <Route path="feedback" element={<AdminFeedbackPage />} />
              <Route path="reports" element={<AdminReportsPage />} />
              <Route path="audit" element={<AdminAuditPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </BrowserRouter>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
