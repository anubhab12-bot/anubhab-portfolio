import type { PublicPortfolioPayloadDto, PublicProjectDto } from '@portfolio/shared-types';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Calendar, CheckCircle2, ExternalLink, Github, User } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest } from '../../shared/api/http-client';
import { SafeMarkdown } from '../../shared/components/SafeMarkdown';
import { PortfolioView } from './PortfolioView';

const PORTFOLIO_CACHE_KEY = 'portfolio_public_cache_v1';

function readCachedPortfolio(): { data: PublicPortfolioPayloadDto; updatedAt: number } | null {
  try {
    const raw = window.localStorage.getItem(PORTFOLIO_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { data: PublicPortfolioPayloadDto; updatedAt: number };
    if (parsed?.data) return parsed;
    return null;
  } catch {
    return null;
  }
}

function writeCachedPortfolio(data: PublicPortfolioPayloadDto) {
  try {
    window.localStorage.setItem(
      PORTFOLIO_CACHE_KEY,
      JSON.stringify({ data, updatedAt: Date.now() }),
    );
  } catch {
    // Ignore storage quota errors
  }
}

function PortfolioLoader({ label = 'Loading Experience' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-canvas px-6 text-center"
    >
      {/* Ambient fluid glow */}
      <div
        aria-hidden="true"
        className="animate-liquid-morph pointer-events-none absolute h-80 w-80 bg-accent/15 blur-3xl"
      />

      {/* Organic morphing fluid orb + rising liquid wave */}
      <div className="relative flex h-32 w-32 items-center justify-center">
        <div
          aria-hidden="true"
          className="animate-liquid-morph absolute inset-0 bg-accent/25 blur-md"
        />
        <div
          aria-hidden="true"
          className="animate-liquid-morph relative h-28 w-28 overflow-hidden border border-accent/40 bg-surface/80 shadow-[0_0_40px_rgb(var(--accent-rgb)/0.35)] backdrop-blur-xl"
        >
          <div className="absolute inset-x-0 bottom-0 h-[62%] overflow-hidden bg-accent/25">
            <svg
              viewBox="0 0 240 40"
              preserveAspectRatio="none"
              className="animate-fluid-wave -top-4 relative h-8 w-[200%]"
            >
              <path
                d="M0 20 Q 30 5, 60 20 T 120 20 T 180 20 T 240 20 L 240 40 L 0 40 Z"
                fill="rgb(var(--accent-rgb) / 0.55)"
              />
            </svg>
          </div>
          <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-white/25" />
        </div>
      </div>

      <p className="mt-8 font-trajan text-lg font-bold uppercase tracking-[0.18em] text-white sm:text-xl">
        Anubhab Nandi
      </p>
      <p className="mt-2 font-sans text-xs tracking-[0.22em] text-slate-400 uppercase">{label}</p>
    </div>
  );
}

export function PublicPortfolioPage() {
  const cached = readCachedPortfolio();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['public-portfolio'],
    queryFn: async () => {
      const res = await apiRequest<{ data: PublicPortfolioPayloadDto }>('/portfolio');
      writeCachedPortfolio(res.data);
      return res;
    },
    initialData: cached ? { data: cached.data } : undefined,
    initialDataUpdatedAt: cached?.updatedAt,
    staleTime: 60_000,
    gcTime: 10 * 60_000,
  });

  if (isLoading) {
    return <PortfolioLoader label="Syncing 3D Stage & Profile..." />;
  }

  if (isError || !data) {
    return (
      <div className="hero-static-grid flex min-h-screen flex-col items-center justify-center bg-canvas px-6 text-center">
        <div className="glass-panel max-w-lg rounded-2xl p-8 shadow-2xl">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
            Portfolio Status
          </p>
          <h1 className="mt-3 font-display text-2xl font-bold text-white">
            Connecting to portfolio API
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            The frontend is live, and all profile content loads dynamically from the database. The
            backend API is currently waking up or awaiting initial connection.
          </p>
          <div className="mt-6 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-slate-950 transition hover:opacity-90"
            >
              Retry
            </button>
            <Link
              to="/admin/login"
              className="rounded-lg border border-white/15 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-white/5"
            >
              Owner Login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <PortfolioView data={data.data} />;
}

export function ProjectDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const cacheKey = slug ? `portfolio_project_${slug}_v1` : '';
  const cachedProject = (() => {
    if (!cacheKey) return null;
    try {
      const raw = window.localStorage.getItem(cacheKey);
      return raw ? (JSON.parse(raw) as { data: PublicProjectDto; updatedAt: number }) : null;
    } catch {
      return null;
    }
  })();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['public-project', slug],
    queryFn: async () => {
      const res = await apiRequest<{ data: PublicProjectDto }>(`/projects/${slug}`);
      if (cacheKey) {
        try {
          window.localStorage.setItem(
            cacheKey,
            JSON.stringify({ data: res.data, updatedAt: Date.now() }),
          );
        } catch {
          // Ignore storage errors
        }
      }
      return res;
    },
    initialData: cachedProject ? { data: cachedProject.data } : undefined,
    initialDataUpdatedAt: cachedProject?.updatedAt,
    staleTime: 60_000,
    enabled: Boolean(slug),
  });

  if (isLoading) {
    return <PortfolioLoader label="Loading Project Details..." />;
  }

  if (isError || !data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-6 text-center">
        <h1 className="font-display text-2xl font-bold text-white">Project not found</h1>
        <Link
          to="/"
          className="mt-4 inline-flex items-center gap-1.5 text-sm text-accent hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to portfolio
        </Link>
      </div>
    );
  }

  const project = data.data;

  return (
    <div className="min-h-screen bg-canvas text-slate-100">
      <div className="hero-static-grid border-b border-white/5 px-6 py-16">
        <div className="mx-auto max-w-5xl">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 transition hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" /> Back to portfolio
          </Link>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {project.featured && (
              <span className="rounded-full border border-accent/30 bg-accent-soft px-3 py-0.5 font-mono text-[10px] uppercase tracking-wider text-accent">
                Featured Case Study
              </span>
            )}
            {project.role && (
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-300">
                <User className="h-3.5 w-3.5 text-accent" />
                {project.role}
              </span>
            )}
            {(project.startDate || project.endDate) && (
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-400">
                <Calendar className="h-3.5 w-3.5 text-accent" />
                {project.startDate ?? ''} {project.endDate ? `— ${project.endDate}` : ''}
              </span>
            )}
          </div>

          <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
            {project.title}
          </h1>

          {project.shortDescription && (
            <div className="mt-5 max-w-3xl">
              <SafeMarkdown content={project.shortDescription} />
            </div>
          )}

          <div className="mt-7 flex flex-wrap gap-3 text-sm">
            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 font-semibold text-slate-950 transition hover:opacity-90"
              >
                Visit Live Site <ExternalLink className="h-4 w-4" />
              </a>
            )}
            {project.sourceCodeUrl && (
              <a
                href={project.sourceCodeUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-surface/60 px-5 py-2.5 font-medium text-slate-100 backdrop-blur transition hover:bg-white/10"
              >
                <Github className="h-4 w-4" /> Source Code
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-6 py-14">
        {project.coverImage && (
          <img
            src={project.coverImage.url}
            alt={project.coverImage.altText || project.title}
            className="mb-12 w-full rounded-2xl border border-white/10 object-cover shadow-2xl"
          />
        )}

        {project.metrics.length > 0 && (
          <div className="mb-12 grid gap-4 sm:grid-cols-3">
            {project.metrics.map((m) => (
              <div
                key={m.label}
                className="rounded-2xl border border-white/10 bg-surface p-5 text-center"
              >
                <p className="font-display text-3xl font-bold text-accent">{m.value}</p>
                <p className="mt-1 text-xs text-slate-400">{m.label}</p>
              </div>
            ))}
          </div>
        )}

        <div className="grid gap-10 lg:grid-cols-[1fr_280px]">
          <div className="space-y-10">
            {project.fullDescription && (
              <article className="rounded-2xl border border-white/8 bg-surface/60 p-6 sm:p-8">
                <SafeMarkdown content={project.fullDescription} />
              </article>
            )}

            {project.highlights.length > 0 && (
              <section className="rounded-2xl border border-white/8 bg-surface/60 p-6 sm:p-8">
                <h2 className="font-display text-xl font-semibold text-white">Key Highlights</h2>
                <ul className="mt-4 space-y-2.5">
                  {project.highlights.map((h, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-300">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {project.gallery.length > 0 && (
              <section>
                <h2 className="mb-4 font-display text-xl font-semibold text-white">Gallery</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {project.gallery.map((img) => (
                    <img
                      key={img.id}
                      src={img.url}
                      alt={img.altText || project.title}
                      loading="lazy"
                      className="w-full rounded-xl border border-white/10 object-cover"
                    />
                  ))}
                </div>
              </section>
            )}
          </div>

          <aside className="space-y-6 lg:sticky lg:top-8 lg:h-fit">
            {project.technologies.length > 0 && (
              <div className="rounded-2xl border border-white/8 bg-surface p-5">
                <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400">
                  Tech Stack
                </h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {project.technologies.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-lg border border-white/10 bg-canvas px-2.5 py-1 font-mono text-xs text-slate-200"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
