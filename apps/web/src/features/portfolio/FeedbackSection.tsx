import type { PublicFeedbackDto } from '@portfolio/shared-types';
import { MessageCircleHeart, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../../shared/api/http-client';
import { Reveal } from './CinematicEffects';

export function FeedbackSection() {
  const [items, setItems] = useState<PublicFeedbackDto[]>([]);

  useEffect(() => {
    let active = true;
    apiRequest<{ data: PublicFeedbackDto[] }>('/feedback/public')
      .then((res) => {
        if (active) setItems(res.data ?? []);
      })
      .catch(() => {
        // Ignore offline/test fetch errors
      });

    const onAdded = (e: Event) => {
      const detail = (e as CustomEvent<PublicFeedbackDto>).detail;
      if (detail) {
        setItems((prev) => [detail, ...prev]);
      }
    };
    window.addEventListener('portfolio-feedback-added', onAdded);
    return () => {
      active = false;
      window.removeEventListener('portfolio-feedback-added', onAdded);
    };
  }, []);

  return (
    <section id="feedback" className="border-t border-white/5">
      <div className="mx-auto max-w-5xl px-6 py-24">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-bank text-[11px] uppercase tracking-[0.26em] text-accent">
                Feedback
              </p>
              <h2 className="mt-3 font-futura text-3xl font-bold uppercase tracking-[0.04em] text-white sm:text-4xl">
                Visitor Comments & Reviews
              </h2>
            </div>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('open-nova-feedback'))}
              className="cinematic-btn inline-flex items-center gap-2 rounded-xl border border-accent/40 bg-accent-soft px-4 py-2.5 text-xs font-semibold text-accent transition hover:bg-accent hover:text-slate-950"
            >
              <MessageCircleHeart className="h-4 w-4" />
              Share Feedback via Nova 3D
            </button>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {items.length === 0 ? (
            <div className="rounded-2xl border border-white/8 bg-surface/60 p-6 text-sm text-slate-400 md:col-span-2">
              No comments yet — chat with <span className="text-accent">Nova 3D</span> in the corner
              to leave the first review!
            </div>
          ) : (
            items.slice(0, 8).map((item, idx) => (
              <Reveal key={item.id} delayMs={idx * 70}>
                <article className="cinematic-card-glow h-full rounded-2xl border border-white/8 bg-surface/70 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-white">{item.visitorName}</p>
                      {item.visitorRole && (
                        <p className="text-xs text-accent">{item.visitorRole}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`h-3.5 w-3.5 ${
                            s <= item.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-300">{item.comment}</p>
                  <p className="mt-2 font-mono text-[10px] text-slate-500">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </p>
                </article>
              </Reveal>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
