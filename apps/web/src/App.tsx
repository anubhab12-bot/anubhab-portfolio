import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AdminAuthProvider } from './features/admin-auth/auth-context';
import { PublicPortfolioPage } from './features/portfolio/PortfolioPages';

const AdminLoginPage = lazy(() =>
  import('./features/admin-auth/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage })),
);
const ProjectDetailPage = lazy(() =>
  import('./features/portfolio/PortfolioPages').then((m) => ({ default: m.ProjectDetailPage })),
);

// Code-split admin CMS so public visitors don't download admin UI code.
const AdminLayout = lazy(() =>
  import('./features/admin-dashboard/AdminLayout').then((m) => ({ default: m.AdminLayout })),
);
const AdminOverviewPage = lazy(() =>
  import('./features/admin-dashboard/AdminLayout').then((m) => ({ default: m.AdminOverviewPage })),
);
const AdminAnalyticsPage = lazy(() =>
  import('./features/admin-dashboard/AdminAnalyticsPage').then((m) => ({
    default: m.AdminAnalyticsPage,
  })),
);
const AdminFeedbackPage = lazy(() =>
  import('./features/admin-dashboard/AdminAnalyticsPage').then((m) => ({
    default: m.AdminFeedbackPage,
  })),
);
const AdminPreviewPage = lazy(() =>
  import('./features/admin-dashboard/AdminLayout').then((m) => ({ default: m.AdminPreviewPage })),
);
const ProfileEditorPage = lazy(() =>
  import('./features/profile-editor/ProfileEditorPage').then((m) => ({
    default: m.ProfileEditorPage,
  })),
);
const ExperienceManagerPage = lazy(() =>
  import('./features/admin-dashboard/CollectionManagers').then((m) => ({
    default: m.ExperienceManagerPage,
  })),
);
const SkillsManagerPage = lazy(() =>
  import('./features/admin-dashboard/CollectionManagers').then((m) => ({
    default: m.SkillsManagerPage,
  })),
);
const ProjectsManagerPage = lazy(() =>
  import('./features/admin-dashboard/CollectionManagers').then((m) => ({
    default: m.ProjectsManagerPage,
  })),
);
const EducationManagerPage = lazy(() =>
  import('./features/admin-dashboard/CollectionManagers').then((m) => ({
    default: m.EducationManagerPage,
  })),
);
const CertificationsManagerPage = lazy(() =>
  import('./features/admin-dashboard/CollectionManagers').then((m) => ({
    default: m.CertificationsManagerPage,
  })),
);
const MediaLibraryPage = lazy(() =>
  import('./features/site-settings/MediaAndSettingsPages').then((m) => ({
    default: m.MediaLibraryPage,
  })),
);
const SiteSettingsPage = lazy(() =>
  import('./features/site-settings/MediaAndSettingsPages').then((m) => ({
    default: m.SiteSettingsPage,
  })),
);
const ContactInboxPage = lazy(() =>
  import('./features/site-settings/MediaAndSettingsPages').then((m) => ({
    default: m.ContactInboxPage,
  })),
);
const AuditLogPage = lazy(() =>
  import('./features/site-settings/MediaAndSettingsPages').then((m) => ({
    default: m.AuditLogPage,
  })),
);
const SecuritySettingsPage = lazy(() =>
  import('./features/site-settings/MediaAndSettingsPages').then((m) => ({
    default: m.SecuritySettingsPage,
  })),
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function AdminFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-slate-400">
      Loading admin workspace...
    </div>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AdminAuthProvider>
          <Routes>
            <Route path="/" element={<PublicPortfolioPage />} />
            <Route
              path="/projects/:slug"
              element={
                <Suspense fallback={<AdminFallback />}>
                  <ProjectDetailPage />
                </Suspense>
              }
            />

            <Route
              path="/admin/login"
              element={
                <Suspense fallback={<AdminFallback />}>
                  <AdminLoginPage />
                </Suspense>
              }
            />
            <Route
              path="/admin/preview"
              element={
                <Suspense fallback={<AdminFallback />}>
                  <AdminPreviewPage />
                </Suspense>
              }
            />
            <Route
              path="/admin"
              element={
                <Suspense fallback={<AdminFallback />}>
                  <AdminLayout />
                </Suspense>
              }
            >
              <Route index element={<AdminOverviewPage />} />
              <Route path="analytics" element={<AdminAnalyticsPage />} />
              <Route path="feedback" element={<AdminFeedbackPage />} />
              <Route path="profile" element={<ProfileEditorPage />} />
              <Route path="experience" element={<ExperienceManagerPage />} />
              <Route path="skills" element={<SkillsManagerPage />} />
              <Route path="projects" element={<ProjectsManagerPage />} />
              <Route path="education" element={<EducationManagerPage />} />
              <Route path="certifications" element={<CertificationsManagerPage />} />
              <Route path="media" element={<MediaLibraryPage />} />
              <Route path="messages" element={<ContactInboxPage />} />
              <Route path="settings" element={<SiteSettingsPage />} />
              <Route path="audit" element={<AuditLogPage />} />
              <Route path="security" element={<SecuritySettingsPage />} />
            </Route>
          </Routes>
        </AdminAuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
