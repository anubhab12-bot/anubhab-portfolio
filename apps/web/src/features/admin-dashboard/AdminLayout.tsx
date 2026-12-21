import type { AdminOverviewCountsDto, PublicPortfolioPayloadDto } from '@portfolio/shared-types';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  Award,
  BarChart3,
  Briefcase,
  Code2,
  ExternalLink,
  FolderGit2,
  GraduationCap,
  Image,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  Settings,
  Shield,
  User,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { apiRequest } from '../../shared/api/http-client';
import { StatusBadge } from '../../shared/components/ui-primitives';
import { useAdminAuth } from '../admin-auth/auth-context';
import { PortfolioView } from '../portfolio/PortfolioView';

const NAV_ITEMS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/feedback', label: 'Feedback', icon: MessageSquare },
  { to: '/admin/profile', label: 'Profile & About', icon: User },
  { to: '/admin/experience', label: 'Experience', icon: Briefcase },
  { to: '/admin/skills', label: 'Skills', icon: Code2 },
  { to: '/admin/projects', label: 'Projects', icon: FolderGit2 },
  { to: '/admin/education', label: 'Education', icon: GraduationCap },
  { to: '/admin/certifications', label: 'Certifications', icon: Award },
  { to: '/admin/media', label: 'Media Library', icon: Image },
  { to: '/admin/messages', label: 'Contact Inbox', icon: Mail },
  { to: '/admin/settings', label: 'Site Settings', icon: Settings },
  { to: '/admin/audit', label: 'Audit Log', icon: Activity },
  { to: '/admin/security', label: 'Security', icon: Shield },
];

export function AdminLayout() {
  const { owner, loading, logout } = useAdminAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    document.title = 'Admin CMS — Anubhab Nandi';
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-slate-400">
        Verifying session...
      </div>
    );
  }

  if (!owner) {
    return <Navigate to="/admin/login" replace />;
  }

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-canvas text-slate-100">
      {/* Mobile top bar */}
      <div className="glass-panel fixed inset-x-0 top-0 z-40 flex items-center justify-between border-b border-white/8 px-4 py-3 lg:hidden">
        <span className="font-display text-sm font-bold text-white">
          Portfolio<span className="text-accent">CMS</span>
        </span>
        <button
          type="button"
          onClick={() => setSidebarOpen((prev) => !prev)}
          aria-label="Toggle admin menu"
          className="rounded-lg border border-white/10 p-1.5 text-slate-200 hover:bg-white/5"
        >
          {sidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-64 shrink-0 flex-col border-r border-white/8 bg-surface transition-transform lg:sticky lg:top-0 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="border-b border-white/8 px-5 py-5">
          <div className="font-display text-base font-bold text-white">
            Portfolio<span className="text-accent">CMS</span>
          </div>
          <p className="mt-1 truncate text-xs text-slate-400">{owner.email}</p>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4" aria-label="Admin navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-accent-soft text-accent'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-white/8 p-3">
          <Link
            to="/admin/preview"
            target="_blank"
            rel="noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/5"
          >
            Preview Public <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-red-300 transition hover:bg-red-500/10"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 overflow-y-auto px-4 pb-10 pt-20 sm:px-8 lg:pt-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

interface OverviewPayload {
  counts: AdminOverviewCountsDto;
  recentAudit: Array<{
    id: string;
    action: string;
    entityType: string;
    summary: string;
    createdAt: string;
  }>;
}

export function AdminOverviewPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: () => apiRequest<{ data: OverviewPayload }>('/admin/overview'),
  });

  if (isLoading || !data) {
    return <p className="text-sm text-slate-400">Loading dashboard overview...</p>;
  }

  const { counts, recentAudit } = data.data;

  const cards = [
    {
      label: 'Projects',
      value: `${counts.projects.published}P / ${counts.projects.draft}D`,
      to: '/admin/projects',
    },
    {
      label: 'Experience',
      value: `${counts.experiences.published}P / ${counts.experiences.draft}D`,
      to: '/admin/experience',
    },
    {
      label: 'Skills',
      value: `${counts.skills.published}P / ${counts.skills.draft}D`,
      to: '/admin/skills',
    },
    {
      label: 'Education',
      value: `${counts.education.published}P / ${counts.education.draft}D`,
      to: '/admin/education',
    },
    {
      label: 'Certifications',
      value: `${counts.certifications.published}P / ${counts.certifications.draft}D`,
      to: '/admin/certifications',
    },
    { label: 'Media Assets', value: String(counts.assetsTotal), to: '/admin/media' },
    { label: 'Unread Messages', value: String(counts.unreadMessages), to: '/admin/messages' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Overview</h1>
          <p className="mt-1 text-sm text-slate-400">
            Counts show Published (P) vs Draft (D). Public visitors only see published content.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-400">Profile:</span>
          <StatusBadge status={counts.profileStatus} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Link
            key={c.label}
            to={c.to}
            className="rounded-xl border border-white/8 bg-surface p-5 transition hover:border-accent/40"
          >
            <p className="text-xs font-medium text-slate-400">{c.label}</p>
            <p className="mt-2 font-display text-2xl font-bold text-white">{c.value}</p>
          </Link>
        ))}
      </div>

      <div className="rounded-2xl border border-white/8 bg-surface p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-white">Recent Activity</h2>
          <Link to="/admin/audit" className="text-xs text-accent hover:underline">
            View full log
          </Link>
        </div>
        {recentAudit.length === 0 ? (
          <p className="text-sm text-slate-400">No audit entries recorded yet.</p>
        ) : (
          <ul className="divide-y divide-white/5 text-sm">
            {recentAudit.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <span className="mr-2 rounded bg-white/5 px-2 py-0.5 font-mono text-[10px] text-accent">
                    {entry.action}
                  </span>
                  <span className="text-slate-200">{entry.summary}</span>
                </div>
                <span className="font-mono text-[11px] text-slate-500">
                  {new Date(entry.createdAt).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function AdminPreviewPage() {
  const { owner, loading } = useAdminAuth();
  const { data, isLoading } = useQuery({
    queryKey: ['admin-preview'],
    queryFn: () => apiRequest<{ data: PublicPortfolioPayloadDto }>('/admin/portfolio/preview'),
    enabled: Boolean(owner),
  });

  if (loading || isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-slate-400">
        Loading preview...
      </div>
    );
  }
  if (!owner) {
    return <Navigate to="/admin/login" replace />;
  }
  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-slate-400">
        Unable to load preview.
      </div>
    );
  }
  return <PortfolioView data={data.data} isPreview />;
}
