import type { PublicFeedbackDto } from '@portfolio/shared-types';
import { MessageSquarePlus, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  getSavedVisitorProfile,
  getVisitorSessionId,
  saveVisitorProfile,
} from '../../shared/api/analytics';
import { apiRequest } from '../../shared/api/http-client';
import { Reveal } from './CinematicEffects';

export function FeedbackSection() {
  const saved = getSavedVisitorProfile();
  const [visitorName, setVisitorName] = useState(saved.visitorName ?? '');
  const [visitorRole, setVisitorRole] = useState(saved.visitorRole ?? '');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [website, setWebsite] = useState('');
  const [items, setItems] = useState<PublicFeedbackDto[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest<{ data: PublicFeedbackDto[] }>('/feedback/public')
      .then((res) => {
        if (active) setItems(res.data ?? []);
      })
      .catch(() => {
        // Ignore initial fetch errors in offline/test environments
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (visitorName.trim().length < 2) {
      setErrorMsg('Please enter your name (at least 2 characters).');
      return;
    }
    if (comment.trim().length < 4) {
      setErrorMsg('Please enter a short comment (at least 4 characters).');
      return;
    }
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await apiRequest<{ data: PublicFeedbackDto }>('/feedback', {
        method: 'POST',
        body: {
          sessionId: getVisitorSessionId(),
          visitorName: visitorName.trim(),
          visitorRole: visitorRole.trim() || undefined,
          rating,
          comment: comment.trim(),
          website,
        },
      });
      saveVisitorProfile({
        visitorName: visitorName.trim(),
        ...(visitorRole.trim() ? { visitorRole: visitorRole.trim() } : {}),
      });
      setItems((prev) => [res.data, ...prev]);
      setComment('');
      setSubmitted(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="feedback" className="border-t border-white/5">
      <div className="mx-auto max-w-5xl px-6 py-24">
        <Reveal>
          <p className="font-bank text-[11px] uppercase tracking-[0.26em] text-accent">
            Feedback
          </p>
          <h2 className="mt-3 font-futura text-3xl font-bold uppercase tracking-[0.04em] text-white sm:text-4xl">
            Visitor Comments & Reviews
          </h2>
        </Reveal>

        <div className="mt-10 grid gap-8 md:grid-cols-2">
          <Reveal delayMs={60}>
            <form
              onSubmit={(e) => void handleSubmit(e)}
              className="cinematic-card-glow space-y-4 rounded-2xl border border-white/8 bg-surface/80 p-6 backdrop-blur"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <MessageSquarePlus className="h-4 w-4 text-accent" />
                <span>Leave your thoughts</span>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200"
                >
                  {errorMsg}
                </div>
              )}

              {submitted && (
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                  Thank you for your feedback! It is now live.
                </div>
              )}

              <div className="hidden" aria-hidden="true">
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="fb-name"
                    className="mb-1 block text-xs font-medium text-slate-300"
                  >
                    Your Name
                  </label>
                  <input
                    id="fb-name"
                    type="text"
                    value={visitorName}
                    onChange={(e) => setVisitorName(e.target.value)}
                    placeholder="Alex Morgan"
                    maxLength={80}
                    className="w-full rounded-lg border border-white/10 bg-canvas px-3 py-2 text-sm text-white focus:border-accent focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="fb-role"
                    className="mb-1 block text-xs font-medium text-slate-300"
                  >
                    Role (optional)
                  </label>
                  <input
                    id="fb-role"
                    type="text"
                    value={visitorRole}
                    onChange={(e) => setVisitorRole(e.target.value)}
                    placeholder="Recruiter / Developer"
                    maxLength={80}
                    className="w-full rounded-lg border border-white/10 bg-canvas px-3 py-2 text-sm text-white focus:border-accent focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-medium text-slate-300">Rating</span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                      className="rounded p-1 transition hover:scale-110"
                    >
                      <Star
                        className={`h-5 w-5 ${
                          star <= rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="fb-comment"
                  className="mb-1 block text-xs font-medium text-slate-300"
                >
                  Comment
                </label>
                <textarea
                  id="fb-comment"
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share what you liked or any suggestions..."
                  maxLength={1000}
                  className="w-full rounded-lg border border-white/10 bg-canvas px-3 py-2 text-sm text-white focus:border-accent focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="cinematic-btn inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:opacity-90 disabled:opacity-60"
              >
                {submitting ? 'Posting...' : 'Post Feedback'}
              </button>
            </form>
          </Reveal>

          <div className="space-y-4">
            {items.length === 0 ? (
              <div className="rounded-2xl border border-white/8 bg-surface/60 p-6 text-sm text-slate-400">
                Be the first visitor to leave feedback or a comment!
              </div>
            ) : (
              items.slice(0, 6).map((item, idx) => (
                <Reveal key={item.id} delayMs={idx * 70}>
                  <article className="cinematic-card-glow rounded-2xl border border-white/8 bg-surface/70 p-5">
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
      </div>
    </section>
  );
}
