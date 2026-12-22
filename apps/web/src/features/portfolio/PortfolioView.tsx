import type { AccentTheme, PublicPortfolioPayloadDto } from '@portfolio/shared-types';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowRight,
  Award,
  Briefcase,
  Code2,
  Cpu,
  Download,
  ExternalLink,
  Github,
  GraduationCap,
  Linkedin,
  Mail,
  MapPin,
  Menu,
  Phone,
  Send,
  Share2,
  X,
} from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { trackAnalyticsEvent } from '../../shared/api/analytics';
import { ApiClientError, apiRequest } from '../../shared/api/http-client';
import { SafeMarkdown } from '../../shared/components/SafeMarkdown';
import { SceneErrorBoundary } from '../../shared/components/ui-primitives';
import { canUseWebGL, useReducedMotion } from '../../shared/hooks/use-environment';
import {
  Ambient3DDepthLayer,
  CipherText,
  ClickBurstLayer,
  CursorSpotlight,
  KineticText,
  type MotionTheme,
  OpticalScanReticle,
  Reveal,
  ScrollProgressBeam,
  SectionRail,
  TechMarquee,
  ThemeSwitcherPill,
  TiltCard,
  useScrollProgress,
  VfxAtmosphereLayer,
  type VfxMode,
} from './CinematicEffects';

const FeedbackSection = lazy(() =>
  import('./FeedbackSection').then((m) => ({ default: m.FeedbackSection })),
);
const ImmersiveWebGLWorld = lazy(() => import('./ImmersiveWebGLWorld'));
const RobotCompanion = lazy(() =>
  import('./RobotCompanion').then((m) => ({ default: m.RobotCompanion })),
);

function StaticHeroFallback({ imageUrl }: { imageUrl?: string | null }) {
  return (
    <div
      aria-hidden="true"
      className="hero-static-grid pointer-events-none absolute inset-0 overflow-hidden"
    >
      <img
        src={imageUrl || '/hero-visual.jpg'}
        alt=""
        decoding="async"
        fetchPriority="high"
        className="animate-ken-burns h-full w-full object-cover object-right opacity-35"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-canvas via-canvas/70 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-canvas via-transparent to-canvas/55" />
    </div>
  );
}

const contactSchema = z.object({
  senderName: z.string().min(2, 'Please enter your name.').max(120),
  senderEmail: z.string().email('Please enter a valid email address.').max(180),
  message: z.string().min(10, 'Message must be at least 10 characters.').max(2000),
  website: z.string().max(200).optional(),
});

type ContactFormValues = z.infer<typeof contactSchema>;

function ContactFormCard() {
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
  });

  const onSubmit = async (values: ContactFormValues) => {
    setErrorMsg(null);
    try {
      await apiRequest('/contact-messages', { method: 'POST', body: values });
      setSubmitted(true);
      reset();
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError ? err.message : 'Unable to send message right now.',
      );
    }
  };

  if (submitted) {
    return (
      <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-sm text-emerald-200">
        Thank you for reaching out. Your message has been received.
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="glass-panel space-y-4 rounded-2xl p-6"
      noValidate
    >
      <h3 className="font-display text-lg font-semibold text-white">Send a message</h3>
      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200"
        >
          {errorMsg}
        </div>
      )}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="contact-website">Website</label>
        <input
          id="contact-website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          {...register('website')}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="mb-1 block text-xs font-medium text-slate-300">
            Name
          </label>
          <input
            id="contact-name"
            type="text"
            {...register('senderName')}
            className="w-full rounded-lg border border-white/10 bg-canvas px-3 py-2 text-sm text-white focus:border-accent focus:outline-none"
          />
          {errors.senderName && (
            <p className="mt-1 text-xs text-red-300">{errors.senderName.message}</p>
          )}
        </div>
        <div>
          <label htmlFor="contact-email" className="mb-1 block text-xs font-medium text-slate-300">
            Email
          </label>
          <input
            id="contact-email"
            type="email"
            {...register('senderEmail')}
            className="w-full rounded-lg border border-white/10 bg-canvas px-3 py-2 text-sm text-white focus:border-accent focus:outline-none"
          />
          {errors.senderEmail && (
            <p className="mt-1 text-xs text-red-300">{errors.senderEmail.message}</p>
          )}
        </div>
      </div>
      <div>
        <label htmlFor="contact-message" className="mb-1 block text-xs font-medium text-slate-300">
          Message
        </label>
        <textarea
          id="contact-message"
          rows={4}
          {...register('message')}
          className="w-full rounded-lg border border-white/10 bg-canvas px-3 py-2 text-sm text-white focus:border-accent focus:outline-none"
        />
        {errors.message && <p className="mt-1 text-xs text-red-300">{errors.message.message}</p>}
      </div>
      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:opacity-90 disabled:opacity-60"
      >
        <Send className="h-4 w-4" />
        {isSubmitting ? 'Sending...' : 'Send Message'}
      </button>
    </form>
  );
}

function socialIcon(platform: string) {
  const lower = platform.toLowerCase();
  if (lower.includes('github')) return <Github className="h-4 w-4" />;
  if (lower.includes('linkedin')) return <Linkedin className="h-4 w-4" />;
  if (lower.includes('mail') || lower.includes('email')) return <Mail className="h-4 w-4" />;
  return <ExternalLink className="h-4 w-4" />;
}

export function PortfolioView({
  data,
  isPreview = false,
}: {
  data: PublicPortfolioPayloadDto;
  isPreview?: boolean;
}) {
  const { profile, siteSettings, experiences, skills, projects, education, certifications } = data;
  const reducedMotion = useReducedMotion();
  const [webglReady, setWebglReady] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeAccent, setActiveAccent] = useState<AccentTheme>(siteSettings.accentTheme || 'cyan');
  const [motionTheme, setMotionTheme] = useState<MotionTheme>('orbital');
  const [vfxMode, setVfxMode] = useState<VfxMode>('breach');
  const [shareLabel, setShareLabel] = useState<string | null>(null);
  const { progress: scrollProgress, scrollY } = useScrollProgress();

  useEffect(() => {
    if (isPreview) return;
    void trackAnalyticsEvent('page_view');
  }, [isPreview]);

  const handleShareProfile = async () => {
    const shareUrl = window.location.origin;
    const shareTitle = profile?.fullName
      ? `${profile.fullName} — Portfolio`
      : siteSettings.siteTitle;
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({
          title: shareTitle,
          text: profile?.headline || 'Check out this developer portfolio!',
          url: shareUrl,
        });
        if (!isPreview) void trackAnalyticsEvent('profile_share', { shareMethod: 'web_share' });
        setShareLabel('Shared!');
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        if (!isPreview) void trackAnalyticsEvent('profile_share', { shareMethod: 'copy_link' });
        setShareLabel('Link Copied!');
      }
      window.setTimeout(() => setShareLabel(null), 2400);
    } catch {
      // User cancelled share sheet
    }
  };

  const marqueeItems = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const s of skills) {
      if (s.name && !seen.has(s.name)) {
        seen.add(s.name);
        list.push(s.name);
      }
    }
    for (const p of projects) {
      for (const t of p.technologies) {
        if (t && !seen.has(t)) {
          seen.add(t);
          list.push(t);
        }
      }
    }
    return list;
  }, [skills, projects]);

  useEffect(() => {
    setActiveAccent(siteSettings.accentTheme || 'cyan');
  }, [siteSettings.accentTheme]);

  useEffect(() => {
    if (reducedMotion || !canUseWebGL()) {
      setWebglReady(false);
      return;
    }
    const timer = window.setTimeout(() => setWebglReady(true), 120);
    return () => window.clearTimeout(timer);
  }, [reducedMotion]);

  useEffect(() => {
    document.documentElement.setAttribute('data-accent', activeAccent);
    document.title = siteSettings.siteTitle || 'Developer Portfolio';
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && siteSettings.metaDescription) {
      metaDesc.setAttribute('content', siteSettings.metaDescription);
    }
  }, [siteSettings, activeAccent]);

  const orderedSections = useMemo(
    () =>
      [...siteSettings.sections].filter((s) => s.visible).sort((a, b) => a.sortOrder - b.sortOrder),
    [siteSettings.sections],
  );

  const skillCategories = useMemo(() => {
    const map = new Map<string, typeof skills>();
    for (const s of skills) {
      const group = map.get(s.category) ?? [];
      group.push(s);
      map.set(s.category, group);
    }
    return Array.from(map.entries());
  }, [skills]);

  const navLinks = useMemo(() => {
    const hasContent: Record<string, boolean> = {
      about: Boolean(profile?.professionalSummary),
      skills: skills.length > 0,
      experience: experiences.length > 0,
      projects: projects.length > 0,
      interests: Boolean(profile?.engineeringInterests?.length),
      education: education.length > 0,
      certifications: certifications.length > 0,
      contact: Boolean(
        profile?.email ||
        profile?.phone ||
        profile?.socialLinks.length ||
        siteSettings.contactFormEnabled,
      ),
    };
    return orderedSections.filter((s) => s.key !== 'hero' && hasContent[s.key]);
  }, [
    orderedSections,
    profile,
    skills.length,
    experiences.length,
    projects.length,
    education.length,
    certifications.length,
    siteSettings.contactFormEnabled,
  ]);

  const renderSection = (key: string, idx: number) => {
    const num = String(idx).padStart(2, '0');

    switch (key) {
      case 'hero':
        if (!profile) {
          return (
            <section
              key="hero"
              className="relative flex min-h-[75vh] items-center overflow-hidden border-b border-white/5 px-6 py-24"
            >
              <StaticHeroFallback />
              <div className="relative z-10 mx-auto max-w-4xl text-center">
                <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-6xl">
                  {siteSettings.siteTitle}
                </h1>
                <p className="mx-auto mt-6 max-w-2xl text-base text-slate-400">
                  Portfolio content is being prepared by the owner and will appear here once
                  published.
                </p>
              </div>
            </section>
          );
        }
        return (
          <section
            key="hero"
            id="top"
            className="relative flex min-h-[85vh] items-center overflow-hidden border-b border-white/5 px-5 py-24 sm:min-h-[88vh] sm:px-6 sm:py-28"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 will-change-transform"
              style={
                reducedMotion
                  ? undefined
                  : {
                      transform: `translate3d(0, ${Math.min(scrollY * 0.16, 80)}px, 0)`,
                      opacity: Math.max(0.25, 1 - scrollY / 900),
                    }
              }
            >
              <StaticHeroFallback imageUrl={profile.heroImage?.url} />
            </div>

            <OpticalScanReticle />

            <div className="relative z-10 mx-auto w-full max-w-5xl">
              <div className="max-w-3xl">
                {profile.location && (
                  <Reveal delayMs={40}>
                    <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-surface/70 px-3.5 py-1.5 font-bank text-[10px] uppercase tracking-[0.2em] text-slate-300 backdrop-blur">
                      <MapPin className="h-3.5 w-3.5 text-accent" />
                      <span>{profile.location}</span>
                    </div>
                  </Reveal>
                )}
                <Reveal delayMs={100}>
                  <h1 className="data-breach-glitch font-trajan text-3xl font-bold uppercase tracking-[0.05em] sm:text-6xl sm:tracking-[0.06em] lg:text-7xl">
                    <KineticText
                      text={profile.fullName}
                      wordClassName="cinematic-headline"
                      baseDelayMs={80}
                      staggerMs={70}
                    />
                  </h1>
                </Reveal>
                {profile.headline && (
                  <Reveal delayMs={180}>
                    <p className="mt-4 font-futura text-lg font-semibold tracking-wide text-accent sm:mt-5 sm:text-2xl">
                      <KineticText text={profile.headline} baseDelayMs={220} staggerMs={35} />
                    </p>
                  </Reveal>
                )}
                {profile.availabilityText && (
                  <Reveal delayMs={240}>
                    <p className="mt-4 inline-flex items-center gap-2 text-sm text-slate-300">
                      <span className="relative flex h-2.5 w-2.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
                      </span>
                      {profile.availabilityText}
                    </p>
                  </Reveal>
                )}
                <Reveal delayMs={300}>
                  <div className="mt-9 flex flex-wrap items-center gap-4">
                    {projects.length > 0 && (
                      <a
                        href="#projects"
                        className="cinematic-btn group inline-flex items-center gap-2 rounded-xl bg-accent px-6 py-3 font-futura text-sm font-bold uppercase tracking-[0.08em] text-slate-950 shadow-[0_0_28px_-6px_rgb(var(--accent-rgb)/0.65)] hover:scale-[1.03] hover:opacity-95"
                      >
                        View Projects
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </a>
                    )}
                    {profile.hasResume && profile.resumeUrl && (
                      <a
                        href={profile.resumeUrl}
                        onClick={() => {
                          if (!isPreview) void trackAnalyticsEvent('cv_download');
                        }}
                        className="cinematic-btn inline-flex items-center gap-2 rounded-xl border border-white/15 bg-surface/65 px-6 py-3 text-sm font-medium text-white backdrop-blur hover:border-accent/50 hover:bg-white/10"
                      >
                        <Download className="h-4 w-4" />
                        Download Resume
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleShareProfile()}
                      className="cinematic-btn inline-flex items-center gap-2 rounded-xl border border-white/15 bg-surface/65 px-5 py-3 text-sm font-medium text-slate-200 backdrop-blur hover:border-accent/50 hover:text-white"
                    >
                      <Share2 className="h-4 w-4 text-accent" />
                      {shareLabel ?? 'Share'}
                    </button>
                  </div>
                </Reveal>
              </div>
            </div>

            {!reducedMotion && (
              <a
                href={`#${navLinks[0]?.key ?? 'about'}`}
                aria-label="Scroll to explore"
                className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-2 text-[10px] font-mono uppercase tracking-[0.25em] text-slate-400 transition hover:text-accent"
              >
                <span>Scroll</span>
                <span className="relative h-7 w-[1.5px] overflow-hidden rounded-full bg-white/15">
                  <span className="animate-scroll-cue absolute inset-x-0 top-0 h-3.5 rounded-full bg-accent" />
                </span>
              </a>
            )}
          </section>
        );

      case 'about':
        if (!profile?.professionalSummary) return null;
        return (
          <section key="about" id="about" className="mx-auto max-w-5xl px-6 py-24">
            <div className="grid gap-10 md:grid-cols-[1fr_auto] md:items-start">
              <Reveal direction="left">
                <p className="font-bank text-[11px] uppercase tracking-[0.26em] text-accent">
                  {num} / About
                </p>
                <h2 className="mt-3 font-futura text-3xl font-bold uppercase tracking-[0.04em] text-white sm:text-4xl">
                  Background
                </h2>
                <div className="mt-6">
                  <SafeMarkdown content={profile.professionalSummary} />
                </div>
              </Reveal>
              {profile.profilePhoto && (
                <Reveal direction="scale" delayMs={120} className="mx-auto md:mx-0">
                  <TiltCard maxTilt={8} className="rounded-2xl">
                    <div className="group relative overflow-hidden rounded-2xl border border-white/10 bg-surface/60 p-1.5 shadow-2xl">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-1 -z-10 rounded-2xl bg-accent/20 opacity-40 blur-xl transition duration-500 group-hover:opacity-75"
                      />
                      <div className="relative overflow-hidden rounded-xl">
                        <img
                          src={profile.profilePhoto.url}
                          alt={profile.profilePhoto.altText || profile.fullName}
                          loading="lazy"
                          className="h-52 w-52 object-cover transition duration-700 group-hover:scale-105"
                        />
                        <div
                          aria-hidden="true"
                          className="animate-scan-sweep pointer-events-none absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-transparent via-accent/30 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute bottom-2 left-2 rounded bg-canvas/80 px-1.5 py-0.5 font-bank text-[9px] uppercase tracking-[0.2em] text-accent opacity-0 backdrop-blur transition-opacity duration-300 group-hover:opacity-100"
                        >
                          SCAN // ACTIVE
                        </span>
                      </div>
                    </div>
                  </TiltCard>
                </Reveal>
              )}
            </div>
          </section>
        );

      case 'skills':
        if (skillCategories.length === 0) return null;
        return (
          <section key="skills" id="skills" className="border-t border-white/5 bg-surface/20 backdrop-blur-[2px]">
            <div className="mx-auto max-w-5xl px-6 py-24">
              <Reveal>
                <p className="font-bank text-[11px] uppercase tracking-[0.26em] text-accent">
                  {num} / Skills
                </p>
                <h2 className="mt-3 font-futura text-3xl font-bold uppercase tracking-[0.04em] text-white sm:text-4xl">
                  Technical Stack
                </h2>
              </Reveal>
              <div className="mt-10 grid gap-6 md:grid-cols-2">
                {skillCategories.map(([category, items], catIdx) => (
                  <Reveal key={category} delayMs={catIdx * 90}>
                    <div className="cinematic-card-glow h-full rounded-2xl border border-white/8 bg-surface/70 p-6">
                      <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
                        <Code2 className="h-4 w-4 text-accent" />
                        {category}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {items.map((skill) => (
                          <span
                            key={skill.id}
                            className="inline-flex cursor-default items-center gap-2 rounded-lg border border-white/10 bg-canvas px-3 py-1.5 text-xs text-slate-200 transition duration-200 hover:-translate-y-0.5 hover:scale-[1.04] hover:border-accent/50 hover:text-white hover:shadow-[0_0_16px_-4px_rgb(var(--accent-rgb)/0.5)] active:scale-95"
                          >
                            <span className="font-medium">{skill.name}</span>
                            {skill.proficiencyLabel && (
                              <span className="rounded bg-accent-soft px-1.5 py-0.5 font-mono text-[10px] text-accent">
                                {skill.proficiencyLabel}
                              </span>
                            )}
                          </span>
                        ))}
                      </div>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        );

      case 'experience':
        if (experiences.length === 0) return null;
        return (
          <section key="experience" id="experience" className="border-t border-white/5">
            <div className="mx-auto max-w-5xl px-6 py-24">
              <Reveal>
                <p className="font-bank text-[11px] uppercase tracking-[0.26em] text-accent">
                  {num} / Experience
                </p>
                <h2 className="mt-3 font-futura text-3xl font-bold uppercase tracking-[0.04em] text-white sm:text-4xl">
                  Work History
                </h2>
              </Reveal>
              <div className="mt-10 space-y-6 border-l border-accent/25 pl-6">
                {experiences.map((exp, expIdx) => (
                  <Reveal key={exp.id} delayMs={expIdx * 100}>
                    <article className="cinematic-card-glow relative rounded-2xl border border-white/8 bg-surface/60 p-6">
                      <span
                        aria-hidden="true"
                        className="absolute -left-[31px] top-7 h-3 w-3 rounded-full border-2 border-canvas bg-accent shadow-[0_0_12px_rgb(var(--accent-rgb))]"
                      />
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-lg font-semibold text-white">
                          {exp.jobTitle || 'Role'}
                        </h3>
                        <p className="mt-0.5 flex items-center gap-1.5 text-sm text-accent">
                          <Briefcase className="h-3.5 w-3.5" />
                          <span>{exp.companyName || 'Organization'}</span>
                          {exp.location && <span className="text-slate-400">· {exp.location}</span>}
                        </p>
                      </div>
                      {(exp.startDate || exp.endDate || exp.isCurrent) && (
                        <span className="font-mono text-xs text-slate-400">
                          {exp.startDate ?? ''} — {exp.isCurrent ? 'Present' : (exp.endDate ?? '')}
                        </span>
                      )}
                    </div>
                    {exp.summary && (
                      <div className="mt-4">
                        <SafeMarkdown content={exp.summary} compact />
                      </div>
                    )}
                    {exp.responsibilities.length > 0 && (
                      <ul className="mt-4 list-disc space-y-1.5 pl-5 text-sm text-slate-300">
                        {exp.responsibilities.map((item, rIdx) => (
                          <li key={rIdx}>{item}</li>
                        ))}
                      </ul>
                    )}
                    {exp.technologies.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {exp.technologies.map((tech) => (
                          <span
                            key={tech}
                            className="rounded-md bg-white/5 px-2.5 py-1 font-mono text-[11px] text-slate-300"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    )}
                  </article>
                </Reveal>
                ))}
              </div>
            </div>
          </section>
        );

      case 'projects':
        if (projects.length === 0) return null;
        return (
          <section key="projects" id="projects" className="border-t border-white/5 bg-surface/20 backdrop-blur-[2px]">
            <div className="mx-auto max-w-5xl px-6 py-24">
              <Reveal>
                <p className="font-bank text-[11px] uppercase tracking-[0.26em] text-accent">
                  {num} / Projects
                </p>
                <h2 className="mt-3 font-futura text-3xl font-bold uppercase tracking-[0.04em] text-white sm:text-4xl">
                  Selected Work
                </h2>
              </Reveal>
              <div className="mt-10 grid gap-6 md:grid-cols-2">
                {projects.map((project, projIdx) => (
                  <Reveal key={project.id} delayMs={projIdx * 100}>
                    <TiltCard maxTilt={5} className="h-full rounded-2xl">
                      <article className="cinematic-card-glow group flex h-full flex-col overflow-hidden rounded-2xl border border-white/8 bg-surface">
                        {project.coverImage ? (
                          <div className="relative overflow-hidden">
                            <img
                              src={project.coverImage.url}
                              alt={project.coverImage.altText || project.title}
                              loading="lazy"
                              decoding="async"
                              className="h-52 w-full object-cover transition duration-700 group-hover:scale-105"
                            />
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface via-transparent to-transparent opacity-60"
                            />
                          </div>
                        ) : (
                      <div className="hero-static-grid flex h-36 items-center justify-center border-b border-white/5">
                        <span className="font-display text-2xl font-bold tracking-tight text-white/40">
                          {project.title}
                        </span>
                      </div>
                    )}
                    <div className="flex flex-1 flex-col p-6">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="data-breach-glitch font-trajan text-xl font-bold uppercase tracking-[0.06em] text-white">
                          <CipherText text={project.title} />
                        </h3>
                        {project.featured && (
                          <span className="rounded-full bg-accent-soft px-2.5 py-0.5 font-bank text-[9px] uppercase tracking-[0.18em] text-accent">
                            Featured
                          </span>
                        )}
                      </div>
                      {project.shortDescription && (
                        <div className="mt-3 flex-1">
                          <SafeMarkdown content={project.shortDescription} compact />
                        </div>
                      )}
                      {project.technologies.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {project.technologies.map((tech) => (
                            <span
                              key={tech}
                              className="rounded bg-white/5 px-2 py-0.5 font-mono text-[11px] text-slate-300"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-white/5 pt-4 text-xs font-medium">
                        {project.liveUrl && (
                          <a
                            href={project.liveUrl}
                            target="_blank"
                            rel="noreferrer"
                            onClick={() => {
                              if (!isPreview) {
                                void trackAnalyticsEvent('project_click', {
                                  projectSlug: project.slug,
                                  projectTitle: project.title,
                                });
                              }
                            }}
                            className="inline-flex items-center gap-1.5 text-accent hover:underline"
                          >
                            Live Site <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                        {project.sourceCodeUrl && (
                          <a
                            href={project.sourceCodeUrl}
                            target="_blank"
                            rel="noreferrer"
                            onClick={() => {
                              if (!isPreview) {
                                void trackAnalyticsEvent('project_click', {
                                  projectSlug: project.slug,
                                  projectTitle: project.title,
                                });
                              }
                            }}
                            className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white"
                          >
                            <Github className="h-3.5 w-3.5" /> Source
                          </a>
                        )}
                        {!isPreview && (
                          <Link
                            to={`/projects/${project.slug}`}
                            onClick={() => {
                              void trackAnalyticsEvent('project_click', {
                                projectSlug: project.slug,
                                projectTitle: project.title,
                              });
                            }}
                            className="ml-auto inline-flex items-center gap-1 text-slate-300 hover:text-white"
                          >
                            Details <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        )}
                      </div>
                    </div>
                  </article>
                </TiltCard>
              </Reveal>
                ))}
              </div>
            </div>
          </section>
        );

      case 'interests':
        if (!profile?.engineeringInterests?.length) return null;
        return (
          <section key="interests" id="interests" className="border-t border-white/5">
            <div className="mx-auto max-w-5xl px-6 py-24">
              <Reveal>
                <p className="font-bank text-[11px] uppercase tracking-[0.26em] text-accent">
                  {num} / Engineering Interests
                </p>
                <h2 className="mt-3 font-futura text-3xl font-bold uppercase tracking-[0.04em] text-white sm:text-4xl">
                  Focus Areas
                </h2>
              </Reveal>
              <div className="mt-10 grid gap-6 md:grid-cols-2">
                {profile.engineeringInterests.map((item, idx) => (
                  <Reveal key={item.title} delayMs={idx * 90}>
                    <div className="cinematic-card-glow h-full rounded-2xl border border-white/8 bg-surface/60 p-6">
                      <div className="flex items-center gap-2.5">
                        <Cpu className="h-4 w-4 text-accent" />
                        <h3 className="font-display text-lg font-semibold text-white">
                          {item.title}
                        </h3>
                      </div>
                      {item.description && (
                        <p className="mt-3 text-sm leading-relaxed text-slate-300">
                          {item.description}
                        </p>
                      )}
                      {item.tags.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-2">
                          {item.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-md bg-accent-soft px-2.5 py-1 font-mono text-[11px] text-accent"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        );

      case 'education':
        if (education.length === 0) return null;
        return (
          <section key="education" id="education" className="border-t border-white/5 bg-surface/20 backdrop-blur-[2px]">
            <div className="mx-auto max-w-5xl px-6 py-24">
              <Reveal>
                <p className="font-bank text-[11px] uppercase tracking-[0.26em] text-accent">
                  {num} / Education
                </p>
                <h2 className="mt-3 font-futura text-3xl font-bold uppercase tracking-[0.04em] text-white sm:text-4xl">
                  Academic Background
                </h2>
              </Reveal>
              <div className="mt-8 grid gap-5 md:grid-cols-2">
                {education.map((edu, idx) => (
                  <Reveal key={edu.id} delayMs={idx * 90}>
                    <div className="cinematic-card-glow h-full rounded-2xl border border-white/8 bg-surface p-6">
                      <GraduationCap className="h-5 w-5 text-accent" />
                      <h3 className="mt-3 font-display text-lg font-semibold text-white">
                        {edu.qualification}
                      </h3>
                      <p className="text-sm text-slate-300">
                        {edu.institution}
                        {edu.fieldOfStudy ? ` · ${edu.fieldOfStudy}` : ''}
                      </p>
                      {(edu.startDate || edu.endDate) && (
                        <p className="mt-2 font-mono text-xs text-slate-400">
                          {edu.startDate ?? ''} — {edu.endDate ?? ''}
                        </p>
                      )}
                      {edu.details && <p className="mt-3 text-sm text-slate-300">{edu.details}</p>}
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        );

      case 'certifications':
        if (certifications.length === 0) return null;
        return (
          <section key="certifications" id="certifications" className="border-t border-white/5">
            <div className="mx-auto max-w-5xl px-6 py-24">
              <Reveal>
                <p className="font-bank text-[11px] uppercase tracking-[0.26em] text-accent">
                  {num} / Certifications
                </p>
                <h2 className="mt-3 font-futura text-3xl font-bold uppercase tracking-[0.04em] text-white sm:text-4xl">
                  Certifications & Achievements
                </h2>
              </Reveal>
              <div className="mt-8 grid gap-5 md:grid-cols-2">
                {certifications.map((cert, idx) => (
                  <Reveal key={cert.id} delayMs={idx * 90}>
                    <div className="cinematic-card-glow h-full rounded-2xl border border-white/8 bg-surface p-6">
                      <Award className="h-5 w-5 text-accent" />
                      <h3 className="mt-3 font-display text-lg font-semibold text-white">
                        {cert.name}
                      </h3>
                      <p className="text-sm text-slate-300">{cert.issuer}</p>
                      {cert.issueDate && (
                        <p className="mt-1 font-mono text-xs text-slate-400">
                          Issued {cert.issueDate}
                        </p>
                      )}
                      {cert.credentialId && (
                        <p className="mt-2 font-mono text-xs text-slate-400">
                          ID: {cert.credentialId}
                        </p>
                      )}
                      {cert.credentialUrl && (
                        <a
                          href={cert.credentialUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                        >
                          Verify Credential <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        );

      case 'contact': {
        const hasLinks =
          Boolean(profile?.email) ||
          Boolean(profile?.phone) ||
          Boolean(profile?.socialLinks.length);
        if (!hasLinks && !siteSettings.contactFormEnabled) return null;

        return (
          <section key="contact" id="contact" className="border-t border-white/5 bg-surface/20 backdrop-blur-[2px]">
            <div className="mx-auto max-w-5xl px-6 py-24">
              <p className="font-bank text-[11px] uppercase tracking-[0.26em] text-accent">
                {num} / Contact
              </p>
              <h2 className="mt-3 font-futura text-3xl font-bold uppercase tracking-[0.04em] text-white sm:text-4xl">
                Get in Touch
              </h2>
              <div className="mt-8 grid gap-8 md:grid-cols-2">
                <div className="space-y-4">
                  {profile?.email && (
                    <a
                      href={`mailto:${profile.email}`}
                      className="flex items-center gap-3 rounded-xl border border-white/8 bg-surface p-4 text-sm text-slate-200 transition hover:border-accent/40"
                    >
                      <Mail className="h-4 w-4 text-accent" />
                      <span>{profile.email}</span>
                    </a>
                  )}
                  {profile?.phone && (
                    <a
                      href={`tel:${profile.phone}`}
                      className="flex items-center gap-3 rounded-xl border border-white/8 bg-surface p-4 text-sm text-slate-200 transition hover:border-accent/40"
                    >
                      <Phone className="h-4 w-4 text-accent" />
                      <span>{profile.phone}</span>
                    </a>
                  )}
                  {profile?.socialLinks.map((link) => (
                    <a
                      key={`${link.platform}-${link.url}`}
                      href={link.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-3 rounded-xl border border-white/8 bg-surface p-4 text-sm text-slate-200 transition hover:border-accent/40"
                    >
                      <span className="text-accent">{socialIcon(link.platform)}</span>
                      <span>{link.label}</span>
                      <ExternalLink className="ml-auto h-3.5 w-3.5 text-slate-500" />
                    </a>
                  ))}
                </div>
                {siteSettings.contactFormEnabled && !isPreview && <ContactFormCard />}
              </div>
            </div>
          </section>
        );
      }

      default:
        return null;
    }
  };

  let visibleCounter = 0;

  return (
    <div className="relative min-h-screen bg-canvas text-slate-100">
      <ClickBurstLayer />
      {webglReady && (
        <SceneErrorBoundary fallback={null}>
          <Suspense fallback={null}>
            <ImmersiveWebGLWorld accentTheme={activeAccent} motionTheme={motionTheme} />
          </Suspense>
        </SceneErrorBoundary>
      )}
      <VfxAtmosphereLayer mode={vfxMode} />
      <Ambient3DDepthLayer scrollY={scrollY} />
      <ScrollProgressBeam progress={scrollProgress} />
      <CursorSpotlight />
      <SectionRail
        sections={[
          { key: 'hero', label: 'Top' },
          ...navLinks.map((s) => ({ key: s.key, label: s.label })),
        ]}
      />
      <ThemeSwitcherPill
        theme={activeAccent}
        onChange={setActiveAccent}
        motionTheme={motionTheme}
        onMotionChange={setMotionTheme}
        vfxMode={vfxMode}
        onVfxChange={setVfxMode}
      />

      {isPreview && (
        <div className="sticky top-0 z-50 bg-amber-500 px-4 py-2 text-center text-xs font-semibold text-slate-950">
          Preview Mode — Includes unpublished draft items. Visitors only see published content.
        </div>
      )}

      <header
        className={`glass-panel sticky z-40 border-b border-white/5 ${isPreview ? 'top-8' : 'top-0'}`}
      >
        <nav
          aria-label="Primary navigation"
          className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4"
        >
          <a
            href="#top"
            className="font-trajan text-base font-bold uppercase tracking-[0.08em] text-white"
          >
            {profile?.displayName || 'Portfolio'}
            <span className="text-accent">.</span>
          </a>
          <div className="hidden items-center gap-6 md:flex">
            {navLinks.map((s) => (
              <a
                key={s.key}
                href={`#${s.key}`}
                className="font-bank text-[10px] uppercase tracking-[0.18em] text-slate-300 transition hover:text-white"
              >
                {s.label}
              </a>
            ))}
            {profile?.hasResume && profile.resumeUrl && (
              <a
                href={profile.resumeUrl}
                onClick={() => {
                  if (!isPreview) void trackAnalyticsEvent('cv_download');
                }}
                className="cinematic-btn rounded-lg border border-accent/40 bg-accent-soft px-3 py-1.5 font-bank text-[10px] font-medium uppercase tracking-[0.18em] text-accent hover:bg-accent hover:text-slate-950"
              >
                CV
              </a>
            )}
          </div>
          {navLinks.length > 0 && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="rounded-lg border border-white/10 p-2 text-slate-200 hover:bg-white/5 md:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          )}
        </nav>
        {mobileMenuOpen && (
          <div className="border-t border-white/8 bg-surface/95 px-6 py-4 backdrop-blur md:hidden">
            <div className="flex flex-col gap-3">
              {navLinks.map((s) => (
                <a
                  key={`mobile-${s.key}`}
                  href={`#${s.key}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="font-bank text-xs uppercase tracking-[0.16em] text-slate-200 hover:text-accent"
                >
                  {s.label}
                </a>
              ))}
              {profile?.hasResume && profile.resumeUrl && (
                <a
                  href={profile.resumeUrl}
                  onClick={() => {
                    setMobileMenuOpen(false);
                    if (!isPreview) void trackAnalyticsEvent('cv_download');
                  }}
                  className="cinematic-btn mt-1 inline-flex w-fit items-center gap-1.5 rounded-lg border border-accent/40 bg-accent-soft px-3 py-1.5 font-bank text-[11px] uppercase tracking-[0.16em] text-accent"
                >
                  <Download className="h-3.5 w-3.5" /> Download CV
                </a>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="relative z-10">
        {orderedSections.map((section) => {
          const el = renderSection(section.key, visibleCounter);
          if (el && section.key !== 'hero') visibleCounter += 1;
          if (el && section.key === 'hero') {
            return (
              <div key="hero-wrap">
                {el}
                <TechMarquee items={marqueeItems} />
              </div>
            );
          }
          return el;
        })}
        {!isPreview && profile && (
          <Suspense fallback={null}>
            <FeedbackSection />
          </Suspense>
        )}
      </main>

      {!isPreview && profile && (
        <SceneErrorBoundary fallback={null}>
          <Suspense fallback={null}>
            <RobotCompanion
              ownerName={profile.displayName || profile.fullName}
              accentTheme={activeAccent}
            />
          </Suspense>
        </SceneErrorBoundary>
      )}

      <footer className="border-t border-white/5 px-6 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-xs text-slate-400 sm:flex-row">
          <p>{siteSettings.footerText}</p>
          <div className="flex items-center gap-5">
            {profile?.socialLinks.map((link) => (
              <a
                key={`footer-${link.platform}-${link.url}`}
                href={link.url}
                target="_blank"
                rel="noreferrer"
                className="transition hover:text-white"
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
