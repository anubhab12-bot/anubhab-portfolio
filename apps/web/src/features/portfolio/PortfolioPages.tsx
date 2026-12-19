import type { PublicPortfolioPayloadDto, PublicProjectDto } from '@portfolio/shared-types';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ExternalLink, Github } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest } from '../../shared/api/http-client';
import { PortfolioView } from './PortfolioView';

export function PublicPortfolioPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['public-portfolio'],
    queryFn: () => apiRequest<{ data: PublicPortfolioPayloadDto }>('/portfolio'),
    staleTime: 60_000,
  });

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-slate-400">
        Loading portfolio...
      </div>
    );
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
  const { data, isLoading, isError } = useQuery({
    queryKey: ['public-project', slug],
    queryFn: () => apiRequest<{ data: PublicProjectDto }>(`/projects/${slug}`),
    enabled: Boolean(slug),
  });

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-slate-400">
        Loading project...
      </div>
    );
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
    <div className="min-h-screen bg-canvas px-6 py-16 text-slate-100">
      <div className="mx-auto max-w-4xl">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to portfolio
        </Link>

        <h1 className="mt-6 font-display text-4xl font-bold text-white sm:text-5xl">
          {project.title}
        </h1>
        {project.role && <p className="mt-2 text-sm text-accent">{project.role}</p>}

        <div className="mt-6 flex flex-wrap gap-4 text-sm">
          {project.liveUrl && (
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 font-semibold text-slate-950"
            >
              Visit Live Site <ExternalLink className="h-4 w-4" />
            </a>
          )}
          {project.sourceCodeUrl && (
            <a
              href={project.sourceCodeUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-4 py-2 text-slate-200 hover:bg-white/5"
            >
              <Github className="h-4 w-4" /> Source Code
            </a>
          )}
        </div>

        {project.coverImage && (
          <img
            src={project.coverImage.url}
            alt={project.coverImage.altText || project.title}
            className="mt-10 w-full rounded-2xl border border-white/10 object-cover"
          />
        )}

        <p className="mt-8 whitespace-pre-line text-base leading-relaxed text-slate-300">
          {project.fullDescription || project.shortDescription}
        </p>

        {project.highlights.length > 0 && (
          <div className="mt-10">
            <h2 className="font-display text-xl font-semibold text-white">Highlights</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-slate-300">
              {project.highlights.map((h, idx) => (
                <li key={idx}>{h}</li>
              ))}
            </ul>
          </div>
        )}

        {project.metrics.length > 0 && (
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {project.metrics.map((m) => (
              <div key={m.label} className="rounded-xl border border-white/10 bg-surface p-5">
                <p className="font-display text-2xl font-bold text-accent">{m.value}</p>
                <p className="mt-1 text-xs text-slate-400">{m.label}</p>
              </div>
            ))}
          </div>
        )}

        {project.technologies.length > 0 && (
          <div className="mt-10">
            <h2 className="font-display text-xl font-semibold text-white">Technologies</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {project.technologies.map((tech) => (
                <span
                  key={tech}
                  className="rounded-lg border border-white/10 bg-surface px-3 py-1 font-mono text-xs text-slate-200"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
