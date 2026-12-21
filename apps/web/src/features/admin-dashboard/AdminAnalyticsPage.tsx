import type { AdminAnalyticsSummaryDto, AdminFeedbackDto } from '@portfolio/shared-types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BarChart3,
  Download,
  Eye,
  EyeOff,
  FolderGit2,
  MessageSquare,
  RefreshCw,
  Share2,
  Star,
  Trash2,
  Users,
} from 'lucide-react';
import { apiRequest } from '../../shared/api/http-client';

function DailyEngagementChart({
  series,
}: {
  series: AdminAnalyticsSummaryDto['dailySeries'];
}) {
  const width = 680;
  const height = 220;
  const padX = 34;
  const padY = 20;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const maxVal = Math.max(
    1,
    ...series.flatMap((d) => [d.views, d.cvDownloads, d.shares, d.projectClicks]),
  );

  const toPoints = (getter: (d: AdminAnalyticsSummaryDto['dailySeries'][number]) => number) =>
    series
      .map((d, idx) => {
        const x = padX + (series.length <= 1 ? 0 : (idx / (series.length - 1)) * innerW);
        const y = padY + innerH - (getter(d) / maxVal) * innerH;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  const viewsPoints = toPoints((d) => d.views);
  const projectPoints = toPoints((d) => d.projectClicks);
  const cvPoints = toPoints((d) => d.cvDownloads);
  const sharePoints = toPoints((d) => d.shares);

  const areaPoints = `${padX},${padY + innerH} ${viewsPoints} ${padX + innerW},${padY + innerH}`;

  return (
    <div className="rounded-2xl border border-white/8 bg-surface p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold text-white">
            14-Day Traffic & Engagement Trend
          </h2>
          <p className="text-xs text-slate-400">
            Daily page views, project clicks, CV downloads, and profile shares
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-400" /> Views
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-violet-400" /> Project Clicks
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> CV Downloads
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Shares
          </span>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-56 w-full min-w-[460px]"
          role="img"
          aria-label="14-day analytics chart"
        >
          <defs>
            <linearGradient id="viewsAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </linearGradient>
          </defs>

          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const y = padY + innerH - t * innerH;
            const val = Math.round(t * maxVal);
            return (
              <g key={t}>
                <line
                  x1={padX}
                  y1={y}
                  x2={padX + innerW}
                  y2={y}
                  stroke="rgba(255,255,255,0.07)"
                  strokeDasharray="3 3"
                />
                <text
                  x={padX - 8}
                  y={y + 3}
                  textAnchor="end"
                  fill="#64748b"
                  fontSize="10"
                >
                  {val}
                </text>
              </g>
            );
          })}

          <polygon points={areaPoints} fill="url(#viewsAreaGrad)" />
          <polyline fill="none" stroke="#38bdf8" strokeWidth="2.5" points={viewsPoints} />
          <polyline fill="none" stroke="#a78bfa" strokeWidth="2" points={projectPoints} />
          <polyline fill="none" stroke="#34d399" strokeWidth="2" points={cvPoints} />
          <polyline fill="none" stroke="#fbbf24" strokeWidth="2" points={sharePoints} />

          {series.map((d, idx) => {
            if (idx % 2 !== 0 && idx !== series.length - 1) return null;
            const x = padX + (series.length <= 1 ? 0 : (idx / (series.length - 1)) * innerW);
            return (
              <text
                key={d.date}
                x={x}
                y={height - 4}
                textAnchor="middle"
                fill="#64748b"
                fontSize="9"
              >
                {d.date.slice(5)}
              </text>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export function AdminAnalyticsPage() {
  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: () => apiRequest<{ data: AdminAnalyticsSummaryDto }>('/admin/analytics'),
  });

  if (isLoading || !data) {
    return <p className="text-sm text-slate-400">Loading analytics & visitor insights...</p>;
  }

  const summary = data.data;
  const maxProj = Math.max(1, ...summary.projectBreakdown.map((p) => p.clicks));
  const totalRoles = Math.max(
    1,
    summary.roleBreakdown.reduce((acc, r) => acc + r.count, 0),
  );

  const cards = [
    { label: 'Unique Visitors', value: summary.totals.uniqueVisitors, icon: Users, color: 'text-sky-400' },
    { label: 'Total Watches', value: summary.totals.totalViews, icon: Eye, color: 'text-cyan-400' },
    { label: 'CV Downloads', value: summary.totals.cvDownloads, icon: Download, color: 'text-emerald-400' },
    { label: 'Profile Shares', value: summary.totals.profileShares, icon: Share2, color: 'text-amber-400' },
    { label: 'Project Clicks', value: summary.totals.projectClicks, icon: FolderGit2, color: 'text-violet-400' },
    { label: 'Feedbacks', value: summary.totals.feedbackCount, icon: MessageSquare, color: 'text-pink-400' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Visitor Analytics</h1>
          <p className="mt-1 text-sm text-slate-400">
            Track who is watching, repeat visits, CV downloads, profile shares, and project clicks.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refetch()}
          className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-surface px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/5"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="rounded-2xl border border-white/8 bg-surface p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">{c.label}</span>
                <Icon className={`h-4 w-4 ${c.color}`} />
              </div>
              <p className="mt-2 font-display text-2xl font-bold text-white">{c.value}</p>
            </div>
          );
        })}
      </div>

      <DailyEngagementChart series={summary.dailySeries} />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Project Clicks Bar Chart */}
        <div className="rounded-2xl border border-white/8 bg-surface p-5">
          <div className="mb-4 flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-accent" />
            <h2 className="font-display text-base font-semibold text-white">Project Clicks</h2>
          </div>
          {summary.projectBreakdown.length === 0 ? (
            <p className="text-xs text-slate-400">No project clicks recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {summary.projectBreakdown.map((p) => (
                <div key={p.projectSlug} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-200">{p.projectTitle}</span>
                    <span className="font-mono text-accent">{p.clicks} clicks</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-canvas">
                    <div
                      className="h-full rounded-full bg-accent transition-all duration-500"
                      style={{ width: `${Math.max(8, (p.clicks / maxProj) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Visitor Roles Breakdown */}
        <div className="rounded-2xl border border-white/8 bg-surface p-5">
          <div className="mb-4 flex items-center gap-2">
            <Users className="h-4 w-4 text-accent" />
            <h2 className="font-display text-base font-semibold text-white">
              Visitor Roles (from Nova 3D Intro)
            </h2>
          </div>
          {summary.roleBreakdown.length === 0 ? (
            <p className="text-xs text-slate-400">No visitor sessions yet.</p>
          ) : (
            <div className="space-y-3">
              {summary.roleBreakdown.map((r) => {
                const pct = Math.round((r.count / totalRoles) * 100);
                return (
                  <div key={r.role} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-200">{r.role}</span>
                      <span className="font-mono text-slate-400">
                        {r.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-canvas">
                      <div
                        className="h-full rounded-full bg-emerald-400 transition-all duration-500"
                        style={{ width: `${Math.max(6, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Who is Watching Table */}
      <div className="rounded-2xl border border-white/8 bg-surface p-5">
        <h2 className="mb-4 font-display text-base font-semibold text-white">
          Who Is Watching ({summary.visitors.length})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead className="border-b border-white/8 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="py-2.5 pr-4">Visitor</th>
                <th className="py-2.5 pr-4">Role / Company</th>
                <th className="py-2.5 pr-4">Purpose</th>
                <th className="py-2.5 pr-4">Device</th>
                <th className="py-2.5 pr-3 text-right">Watches</th>
                <th className="py-2.5 pr-3 text-right">CV</th>
                <th className="py-2.5 pr-3 text-right">Shares</th>
                <th className="py-2.5 pr-3 text-right">Projects</th>
                <th className="py-2.5 text-right">Last Seen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-300">
              {summary.visitors.map((v) => (
                <tr key={v.sessionId} className="hover:bg-white/[0.02]">
                  <td className="py-3 pr-4 font-medium text-white">
                    {v.visitorName || <span className="text-slate-500">Anonymous</span>}
                  </td>
                  <td className="py-3 pr-4">
                    <span>{v.visitorRole || '—'}</span>
                    {v.visitorCompany && (
                      <span className="text-slate-400"> · {v.visitorCompany}</span>
                    )}
                  </td>
                  <td className="py-3 pr-4 text-slate-400">{v.visitPurpose || '—'}</td>
                  <td className="py-3 pr-4 font-mono text-[11px] text-slate-400">
                    {v.userAgentSummary || 'Unknown'}
                  </td>
                  <td className="py-3 pr-3 text-right font-mono text-sky-300">{v.visitCount}</td>
                  <td className="py-3 pr-3 text-right font-mono text-emerald-300">
                    {v.cvDownloadCount}
                  </td>
                  <td className="py-3 pr-3 text-right font-mono text-amber-300">{v.shareCount}</td>
                  <td className="py-3 pr-3 text-right font-mono text-violet-300">
                    {v.projectClickCount}
                  </td>
                  <td className="py-3 text-right font-mono text-[11px] text-slate-400">
                    {new Date(v.lastSeenAt).toLocaleString()}
                  </td>
                </tr>
              ))}
              {summary.visitors.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-6 text-center text-slate-500">
                    No visitors recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Activity Stream */}
      <div className="rounded-2xl border border-white/8 bg-surface p-5">
        <h2 className="mb-4 font-display text-base font-semibold text-white">
          Live Activity Stream
        </h2>
        <div className="space-y-2">
          {summary.recentEvents.map((ev) => (
            <div
              key={ev.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/5 bg-canvas/60 px-3.5 py-2.5 text-xs"
            >
              <div className="flex items-center gap-2.5">
                <span className="rounded bg-accent-soft px-2 py-0.5 font-mono text-[10px] uppercase text-accent">
                  {ev.eventType.replace('_', ' ')}
                </span>
                <span className="font-medium text-white">
                  {ev.visitorName || 'Anonymous Visitor'}
                </span>
                {ev.visitorRole && <span className="text-slate-400">({ev.visitorRole})</span>}
                {ev.projectTitle && (
                  <span className="text-violet-300">→ {ev.projectTitle}</span>
                )}
                {ev.shareMethod && (
                  <span className="text-amber-300">via {ev.shareMethod}</span>
                )}
              </div>
              <span className="font-mono text-[11px] text-slate-500">
                {new Date(ev.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
          {summary.recentEvents.length === 0 && (
            <p className="text-xs text-slate-500">No events recorded yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminFeedbackPage() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['admin-feedback'],
    queryFn: () => apiRequest<{ data: AdminFeedbackDto[] }>('/admin/feedback'),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isVisible }: { id: string; isVisible: boolean }) =>
      apiRequest(`/admin/feedback/${id}`, {
        method: 'PATCH',
        body: { isVisible },
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-feedback'] });
      void queryClient.invalidateQueries({ queryKey: ['public-feedback'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/admin/feedback/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-feedback'] });
      void queryClient.invalidateQueries({ queryKey: ['public-feedback'] });
    },
  });

  if (isLoading || !data) {
    return <p className="text-sm text-slate-400">Loading visitor feedback...</p>;
  }

  const items = data.data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Visitor Feedback</h1>
        <p className="mt-1 text-sm text-slate-400">
          Manage comments and star ratings submitted by portfolio visitors.
        </p>
      </div>
      {items.length === 0 ? (
        <div className="rounded-2xl border border-white/8 bg-surface p-8 text-center text-sm text-slate-400">
          No visitor feedback submitted yet.
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-white/8 bg-surface p-5"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-semibold text-white">{item.visitorName}</span>
                  {item.visitorRole && (
                    <span className="rounded bg-accent-soft px-2 py-0.5 text-[11px] text-accent">
                      {item.visitorRole}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`h-3.5 w-3.5 ${
                          s <= item.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-700'
                        }`}
                      />
                    ))}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 font-mono text-[10px] ${
                      item.isVisible
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'bg-slate-700/40 text-slate-400'
                    }`}
                  >
                    {item.isVisible ? 'Visible' : 'Hidden'}
                  </span>
                </div>
                <p className="text-sm text-slate-300">{item.comment}</p>
                <p className="font-mono text-[11px] text-slate-500">
                  {new Date(item.createdAt).toLocaleString()}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    toggleMutation.mutate({ id: item.id, isVisible: !item.isVisible })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-slate-200 hover:bg-white/5"
                >
                  {item.isVisible ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" /> Hide
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" /> Show
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => deleteMutation.mutate(item.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 px-3 py-1.5 text-xs text-red-300 hover:bg-red-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
