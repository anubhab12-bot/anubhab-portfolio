import type { AccentTheme } from '@portfolio/shared-types';
import { Palette, Sparkles } from 'lucide-react';
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../shared/hooks/use-environment';

export type MotionTheme = 'orbital' | 'constellation' | 'warp' | 'nebula';
export type VfxMode = 'breach' | 'cinema' | 'anamorphic' | 'clean';

interface ClickBurst {
  id: number;
  x: number;
  y: number;
}

const SPARK_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

export function ClickBurstLayer() {
  const reducedMotion = useReducedMotion();
  const [bursts, setBursts] = useState<ClickBurst[]>([]);
  const nextId = useRef(1);

  useEffect(() => {
    if (reducedMotion) return;
    const onDown = (e: PointerEvent) => {
      const id = nextId.current++;
      setBursts((prev) => [...prev.slice(-6), { id, x: e.clientX, y: e.clientY }]);
      window.setTimeout(() => {
        setBursts((prev) => prev.filter((b) => b.id !== id));
      }, 620);
    };
    window.addEventListener('pointerdown', onDown, { passive: true });
    return () => window.removeEventListener('pointerdown', onDown);
  }, [reducedMotion]);

  if (reducedMotion || bursts.length === 0) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {bursts.map((b) => (
        <div key={b.id} className="fixed" style={{ left: b.x, top: b.y }}>
          <span className="animate-click-ring absolute h-12 w-12 rounded-full border-2 border-accent shadow-[0_0_20px_rgb(var(--accent-rgb)/0.85)]" />
          <span
            className="animate-click-ring absolute h-6 w-6 rounded-full bg-accent/35 blur-[2px]"
            style={{ animationDuration: '420ms' }}
          />
          {SPARK_ANGLES.map((deg) => (
            <span
              key={deg}
              className="animate-click-spark absolute h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_8px_rgb(var(--accent-rgb))]"
              style={{ '--spark-angle': `${deg}deg` } as CSSProperties}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function Ambient3DDepthLayer({ scrollY }: { scrollY: number }) {
  const reducedMotion = useReducedMotion();
  if (reducedMotion) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="cinematic-vignette absolute inset-0" />
      <div
        className="animate-orbit-drift absolute -left-20 top-[26%] h-56 w-56 rounded-full border border-accent/10 bg-accent/[0.02] blur-[1px] sm:-left-32 sm:top-[28%] sm:h-96 sm:w-96"
        style={{
          transform: `translate3d(0, ${Math.round(-scrollY * 0.06)}px, 0) rotateX(55deg)`,
        }}
      />
      <div
        className="animate-orbit-drift absolute -right-24 top-[62%] h-64 w-64 rounded-full border border-accent/10 bg-accent/[0.02] sm:-right-40 sm:h-[28rem] sm:w-[28rem]"
        style={{
          animationDelay: '-8s',
          transform: `translate3d(0, ${Math.round(-scrollY * 0.09)}px, 0) rotateY(45deg)`,
        }}
      />
    </div>
  );
}

export function MovieIntroCurtain({
  title,
  disabled = false,
}: {
  title: string;
  disabled?: boolean;
}) {
  const reducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(() => !reducedMotion && !disabled);

  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(() => setVisible(false), 1380);
    return () => window.clearTimeout(timer);
  }, [visible]);

  if (!visible || reducedMotion || disabled) return null;

  return (
    <div
      aria-hidden="true"
      onClick={() => setVisible(false)}
      className="animate-curtain-reveal fixed inset-0 z-[60] flex flex-col items-center justify-center bg-canvas px-6"
    >
      <p className="font-bank text-[10px] uppercase tracking-[0.42em] text-accent">
        Entering Experience
      </p>
      <p className="cinematic-headline mt-3 text-center font-trajan text-4xl font-bold uppercase tracking-[0.1em] sm:text-6xl">
        {title}
      </p>
      <div className="animate-laser-scan mt-5 h-[2px] w-48 origin-center rounded-full bg-accent shadow-[0_0_18px_rgb(var(--accent-rgb))]" />
    </div>
  );
}

export function useScrollProgress() {
  const [progress, setProgress] = useState(0);
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      rafId = 0;
      const y = window.scrollY || window.pageYOffset || 0;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setScrollY(y);
      setProgress(docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0);
    };
    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return { progress, scrollY };
}

export function ScrollProgressBeam({ progress }: { progress: number }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 right-0 top-0 z-50 h-[2.5px] bg-white/5"
    >
      <div
        className="h-full origin-left bg-accent shadow-[0_0_14px_rgb(var(--accent-rgb)/0.9)] transition-transform duration-75"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}

export function CursorSpotlight() {
  const reducedMotion = useReducedMotion();
  const spotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reducedMotion) return;
    let rafId = 0;
    let targetX = -9999;
    let targetY = -9999;

    const render = () => {
      rafId = 0;
      if (spotRef.current) {
        spotRef.current.style.transform = `translate3d(${targetX - 320}px, ${targetY - 320}px, 0)`;
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      targetX = e.clientX;
      targetY = e.clientY;
      if (!rafId) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  if (reducedMotion) return null;

  return (
    <div
      ref={spotRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-10 hidden h-[640px] w-[640px] rounded-full opacity-25 blur-3xl transition-opacity duration-500 lg:block"
      style={{
        transform: 'translate3d(-9999px, -9999px, 0)',
        background:
          'radial-gradient(circle, rgb(var(--accent-rgb) / 0.24) 0%, rgb(var(--accent-rgb) / 0.06) 42%, transparent 72%)',
      }}
    />
  );
}

export function Reveal({
  children,
  className = '',
  delayMs = 0,
  direction = 'cinema',
}: {
  children: ReactNode;
  className?: string;
  delayMs?: number;
  direction?: 'up' | 'left' | 'right' | 'scale' | 'cinema';
}) {
  const reducedMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(
    () => reducedMotion || typeof IntersectionObserver === 'undefined',
  );

  useEffect(() => {
    if (reducedMotion || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reducedMotion]);

  const hiddenTransform =
    direction === 'left'
      ? '-translate-x-8 opacity-0'
      : direction === 'right'
        ? 'translate-x-8 opacity-0'
        : direction === 'scale'
          ? 'scale-95 opacity-0'
          : direction === 'cinema'
            ? 'translate-y-8 scale-[0.96] opacity-0'
            : 'translate-y-7 opacity-0';

  return (
    <div
      ref={ref}
      style={{
        transitionDelay: visible ? `${delayMs}ms` : '0ms',
        transform:
          !visible && direction === 'cinema'
            ? 'perspective(900px) rotateX(10deg) translateY(28px) scale(0.96)'
            : undefined,
      }}
      className={`transition-all duration-700 ease-out will-change-transform ${
        visible
          ? 'translate-x-0 translate-y-0 scale-100 opacity-100 [transform:perspective(900px)_rotateX(0deg)]'
          : hiddenTransform
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function TiltCard({
  children,
  className = '',
  maxTilt = 6,
}: {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
}) {
  const reducedMotion = useReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<{ transform: string; sheen: string }>({
    transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)',
    sheen: 'radial-gradient(circle at 50% 50%, rgba(255,255,255,0), transparent 60%)',
  });

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const rotateY = (x - 0.5) * maxTilt * 2;
    const rotateX = (0.5 - y) * maxTilt * 2;
    setStyle({
      transform: `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.01,1.01,1.01)`,
      sheen: `radial-gradient(circle at ${(x * 100).toFixed(1)}% ${(y * 100).toFixed(1)}%, rgb(var(--accent-rgb) / 0.14), transparent 58%)`,
    });
  };

  const onLeave = () => {
    setStyle({
      transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)',
      sheen: 'radial-gradient(circle at 50% 50%, rgba(255,255,255,0), transparent 60%)',
    });
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={{ transform: style.transform }}
      className={`relative transition-transform duration-200 ease-out active:scale-[0.98] will-change-transform ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] transition-opacity duration-300"
        style={{ background: style.sheen }}
      />
      {children}
    </div>
  );
}

export function SectionRail({
  sections,
}: {
  sections: Array<{ key: string; label: string }>;
}) {
  const [activeKey, setActiveKey] = useState<string>(sections[0]?.key ?? 'top');

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || sections.length === 0) return;
    const elements = sections
      .map((s) => document.getElementById(s.key === 'hero' ? 'top' : s.key))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = entry.target.id === 'top' ? 'hero' : entry.target.id;
            setActiveKey(id);
          }
        }
      },
      { rootMargin: '-38% 0px -48% 0px', threshold: 0 },
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [sections]);

  if (sections.length < 2) return null;

  return (
    <nav
      aria-label="Section progress"
      className="fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-2.5 xl:flex"
    >
      {sections.map((s) => {
        const isActive = activeKey === s.key;
        const href = s.key === 'hero' ? '#top' : `#${s.key}`;
        return (
          <a
            key={s.key}
            href={href}
            aria-label={`Jump to ${s.label}`}
            className="group flex items-center gap-2.5 py-0.5"
          >
            <span
              className={`rounded-md bg-surface/90 px-2 py-0.5 font-bank text-[9px] uppercase tracking-[0.18em] transition-all duration-200 ${
                isActive
                  ? 'translate-x-0 text-accent opacity-100'
                  : 'pointer-events-none translate-x-2 text-slate-400 opacity-0 group-hover:translate-x-0 group-hover:opacity-100'
              }`}
            >
              {s.label}
            </span>
            <span
              className={`block rounded-full transition-all duration-300 ${
                isActive
                  ? 'h-3 w-3 bg-accent shadow-[0_0_12px_rgb(var(--accent-rgb))]'
                  : 'h-2 w-2 bg-white/25 group-hover:scale-125 group-hover:bg-white/60'
              }`}
            />
          </a>
        );
      })}
    </nav>
  );
}

const ACCENT_THEMES: Array<{ id: AccentTheme; label: string; dot: string }> = [
  { id: 'cyan', label: 'Cyan', dot: 'bg-sky-400' },
  { id: 'blue', label: 'Blue', dot: 'bg-blue-400' },
  { id: 'violet', label: 'Violet', dot: 'bg-violet-400' },
  { id: 'emerald', label: 'Emerald', dot: 'bg-emerald-400' },
];

const MOTION_THEMES: Array<{ id: MotionTheme; label: string }> = [
  { id: 'orbital', label: 'Orbital' },
  { id: 'constellation', label: 'Constellation' },
  { id: 'warp', label: 'Warp' },
  { id: 'nebula', label: 'Nebula' },
];

export function KineticText({
  text,
  className = '',
  wordClassName = '',
  baseDelayMs = 0,
  staggerMs = 45,
}: {
  text: string;
  className?: string;
  wordClassName?: string;
  baseDelayMs?: number;
  staggerMs?: number;
}) {
  const reducedMotion = useReducedMotion();
  const words = text.trim().split(/\s+/).filter(Boolean);

  if (reducedMotion) {
    return <span className={`${className} ${wordClassName}`.trim()}>{text}</span>;
  }

  return (
    <span className={`inline-flex flex-wrap gap-x-[0.26em] ${className}`.trim()}>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className="inline-block overflow-hidden align-bottom">
          <span
            className={`animate-word-rise ${wordClassName}`.trim()}
            style={{ animationDelay: `${baseDelayMs + idx * staggerMs}ms` }}
          >
            {word}
          </span>
        </span>
      ))}
    </span>
  );
}

const VFX_BOKEH = [
  { id: 1, left: '12%', top: '22%', size: '10px', duration: '9s', delay: '0s' },
  { id: 2, left: '28%', top: '68%', size: '14px', duration: '12s', delay: '-3s' },
  { id: 3, left: '46%', top: '18%', size: '8px', duration: '10s', delay: '-5s' },
  { id: 4, left: '64%', top: '74%', size: '16px', duration: '14s', delay: '-2s' },
  { id: 5, left: '78%', top: '30%', size: '12px', duration: '11s', delay: '-6s' },
  { id: 6, left: '88%', top: '58%', size: '9px', duration: '13s', delay: '-4s' },
  { id: 7, left: '18%', top: '82%', size: '11px', duration: '10.5s', delay: '-7s' },
  { id: 8, left: '54%', top: '44%', size: '7px', duration: '8.5s', delay: '-1.5s' },
];

const CIPHER_GLYPHS = '01X#$%&@/_*<>[]79';

export function CipherText({
  text,
  className = '',
}: {
  text: string;
  className?: string;
}) {
  const reducedMotion = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState(text);
  const hasRun = useRef(false);

  const runDecrypt = () => {
    if (reducedMotion || typeof IntersectionObserver === 'undefined') {
      setDisplay(text);
      return;
    }
    let frame = 0;
    const totalFrames = Math.max(12, text.length * 2);
    const id = window.setInterval(() => {
      frame += 1;
      const revealed = Math.floor((frame / totalFrames) * text.length);
      const next = text
        .split('')
        .map((ch, idx) => {
          if (ch === ' ') return ' ';
          if (idx < revealed) return ch;
          return CIPHER_GLYPHS[(idx + frame) % CIPHER_GLYPHS.length];
        })
        .join('');
      setDisplay(next);
      if (frame >= totalFrames) {
        window.clearInterval(id);
        setDisplay(text);
      }
    }, 32);
  };

  useEffect(() => {
    setDisplay(text);
  }, [text]);

  useEffect(() => {
    if (reducedMotion || typeof IntersectionObserver === 'undefined') return;
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && !hasRun.current) {
          hasRun.current = true;
          runDecrypt();
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(el);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, reducedMotion]);

  return (
    <span
      ref={ref}
      onMouseEnter={runDecrypt}
      className={className}
    >
      {display}
    </span>
  );
}

const DATA_STREAMS = [
  { id: 1, left: '6%', code: '0x7F · BREACH', duration: '11s', delay: '-2s' },
  { id: 2, left: '19%', code: 'SYS // 4A9C', duration: '14s', delay: '-6s' },
  { id: 3, left: '34%', code: '10110 · AUTH', duration: '12s', delay: '-4s' },
  { id: 4, left: '52%', code: 'FF:04:E2:9B', duration: '15s', delay: '-9s' },
  { id: 5, left: '71%', code: 'NODE // SYNC', duration: '13s', delay: '-1s' },
  { id: 6, left: '86%', code: '0x00 · ROOT', duration: '10.5s', delay: '-5s' },
];

export function VfxAtmosphereLayer({ mode }: { mode: VfxMode }) {
  const reducedMotion = useReducedMotion();
  if (reducedMotion || mode === 'clean') return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
      {/* Diagonal volumetric cinema light beam */}
      <div
        className="animate-anamorphic absolute -top-32 left-1/4 h-[65vh] w-[42vw] -rotate-12 blur-3xl"
        style={{
          background:
            'radial-gradient(ellipse at center, rgb(var(--accent-rgb) / 0.14) 0%, transparent 70%)',
        }}
      />

      {/* Drifting out-of-focus bokeh motes */}
      {VFX_BOKEH.map((b) => (
        <span
          key={b.id}
          className="animate-bokeh absolute rounded-full bg-accent/60 blur-[3px]"
          style={{
            left: b.left,
            top: b.top,
            width: b.size,
            height: b.size,
            animationDuration: b.duration,
            animationDelay: b.delay,
            boxShadow: '0 0 18px rgb(var(--accent-rgb) / 0.7)',
          }}
        />
      ))}

      {/* Data Breach hex stream + chromatic glitch slice */}
      {mode === 'breach' && (
        <>
          {DATA_STREAMS.map((s) => (
            <span
              key={s.id}
              className="animate-data-stream absolute top-0 whitespace-nowrap font-bank text-[8px] tracking-[0.18em] text-accent/30 sm:text-[9px] sm:tracking-[0.22em]"
              style={{
                left: s.left,
                animationDuration: s.duration,
                animationDelay: s.delay,
              }}
            >
              {s.code}
            </span>
          ))}
          <div
            className="animate-breach-slice absolute inset-x-0 top-0 h-[2px]"
            style={{
              background:
                'linear-gradient(90deg, transparent, rgba(255,42,95,0.65) 35%, rgb(var(--accent-rgb) / 0.85) 65%, transparent)',
            }}
          />
        </>
      )}

      {/* Anamorphic horizontal lens flare + optical scan sweep */}
      {mode === 'anamorphic' && (
        <>
          <div
            className="animate-anamorphic absolute inset-x-0 top-1/3 h-[2px]"
            style={{
              background:
                'linear-gradient(90deg, transparent 5%, rgb(var(--accent-rgb) / 0.55) 50%, transparent 95%)',
              boxShadow: '0 0 24px 2px rgb(var(--accent-rgb) / 0.4)',
            }}
          />
          <div className="animate-scan-sweep absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-transparent via-accent/10 to-transparent" />
        </>
      )}
    </div>
  );
}

export function OpticalScanReticle() {
  const reducedMotion = useReducedMotion();
  const [coords, setCoords] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (reducedMotion) return;
    const onMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      setCoords({ x: Number(nx.toFixed(2)), y: Number(ny.toFixed(2)) });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [reducedMotion]);

  if (reducedMotion) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute right-3 top-20 z-[5] h-40 w-40 select-none opacity-45 sm:right-[8%] sm:top-1/2 sm:h-72 sm:w-72 sm:-translate-y-1/2 sm:opacity-100"
      style={{
        transform: `translate3d(${coords.x * 14}px, ${coords.y * 14}px, 0)`,
        transition: 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      <div className="animate-hud-spin absolute inset-0 rounded-full border border-dashed border-accent/25" />
      <div className="animate-hud-spin-reverse absolute inset-4 rounded-full border border-accent/20 sm:inset-5" />
      <div className="absolute inset-9 rounded-full border border-white/10 sm:inset-12" />
      <div className="absolute left-1/2 top-0 h-2.5 w-[1px] -translate-x-1/2 bg-accent/60 sm:h-3" />
      <div className="absolute bottom-0 left-1/2 h-2.5 w-[1px] -translate-x-1/2 bg-accent/60 sm:h-3" />
      <div className="absolute left-0 top-1/2 h-[1px] w-2.5 -translate-y-1/2 bg-accent/60 sm:w-3" />
      <div className="absolute right-0 top-1/2 h-[1px] w-2.5 -translate-y-1/2 bg-accent/60 sm:w-3" />
      <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap font-bank text-[8px] tracking-[0.18em] text-accent/70 sm:-bottom-7 sm:text-[9px] sm:tracking-[0.22em]">
        OPTICAL // {coords.x >= 0 ? `+${coords.x}` : coords.x} ·{' '}
        {coords.y >= 0 ? `+${coords.y}` : coords.y}
      </div>
    </div>
  );
}

export function TechMarquee({ items }: { items: string[] }) {
  const reducedMotion = useReducedMotion();
  if (items.length === 0) return null;

  const track = reducedMotion ? items : [...items, ...items];

  return (
    <div
      aria-label="Core technologies marquee"
      className="marquee-wrap relative overflow-hidden border-b border-white/5 bg-surface/40 py-3.5"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-20 bg-gradient-to-r from-canvas to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-20 bg-gradient-to-l from-canvas to-transparent"
      />
      <div className={reducedMotion ? 'flex flex-wrap justify-center gap-3 px-6' : 'animate-marquee'}>
        {track.map((item, idx) => (
          <span
            key={`${item}-${idx}`}
            className="mx-3 inline-flex items-center gap-2.5 whitespace-nowrap font-bank text-[11px] uppercase tracking-[0.2em] text-slate-400 transition hover:text-accent"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-accent/70" />
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

const VFX_MODES: Array<{ id: VfxMode; label: string }> = [
  { id: 'breach', label: 'Breach' },
  { id: 'cinema', label: 'Cinema' },
  { id: 'anamorphic', label: 'Flare' },
  { id: 'clean', label: 'Clean' },
];

export function ThemeSwitcherPill({
  theme,
  onChange,
  motionTheme,
  onMotionChange,
  vfxMode,
  onVfxChange,
}: {
  theme: AccentTheme;
  onChange: (next: AccentTheme) => void;
  motionTheme: MotionTheme;
  onMotionChange: (next: MotionTheme) => void;
  vfxMode: VfxMode;
  onVfxChange: (next: VfxMode) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2 sm:bottom-5 sm:right-5">
      {open && (
        <div
          role="dialog"
          aria-label="Theme and motion studio"
          className="glass-panel w-64 max-w-[calc(100vw-2rem)] rounded-2xl p-3.5 shadow-2xl"
        >
          <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
            Accent Theme
          </p>
          <div className="mb-3 flex items-center gap-2">
            {ACCENT_THEMES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onChange(item.id)}
                aria-label={`${item.label} theme`}
                title={item.label}
                className={`flex h-7 w-7 items-center justify-center rounded-full transition ${
                  theme === item.id
                    ? 'ring-2 ring-white ring-offset-2 ring-offset-canvas'
                    : 'opacity-70 hover:scale-110 hover:opacity-100'
                }`}
              >
                <span className={`h-4 w-4 rounded-full ${item.dot}`} />
              </button>
            ))}
          </div>

          <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
            Motion Scene
          </p>
          <div className="mb-3 grid grid-cols-2 gap-1.5">
            {MOTION_THEMES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onMotionChange(m.id)}
                className={`rounded-lg border px-2.5 py-1.5 text-left font-mono text-[11px] transition ${
                  motionTheme === m.id
                    ? 'border-accent/60 bg-accent-soft text-accent'
                    : 'border-white/10 bg-canvas/60 text-slate-300 hover:border-white/25 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
            VFX Layer
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {VFX_MODES.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => onVfxChange(v.id)}
                className={`rounded-lg border px-2 py-1.5 text-center font-mono text-[11px] transition ${
                  vfxMode === v.id
                    ? 'border-accent/60 bg-accent-soft text-accent'
                    : 'border-white/10 bg-canvas/60 text-slate-300 hover:border-white/25 hover:text-white'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Toggle theme and motion switcher"
        title="Switch accent and motion theme"
        className="cinematic-btn glass-panel inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[11px] font-medium text-slate-200 shadow-xl transition hover:border-accent/50 hover:text-white sm:gap-2 sm:px-3.5 sm:text-xs"
      >
        <Palette className="h-3.5 w-3.5 text-accent" />
        <span className="capitalize">{theme}</span>
        <span className="text-white/25">·</span>
        <Sparkles className="h-3 w-3 text-accent" />
        <span className="capitalize">{vfxMode}</span>
      </button>
    </div>
  );
}
