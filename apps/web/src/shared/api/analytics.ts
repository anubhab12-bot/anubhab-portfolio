import type { AnalyticsEventType } from '@portfolio/shared-types';
import { apiRequest } from './http-client';

const SESSION_KEY = 'portfolio_visitor_session_id';
const VISITOR_PROFILE_KEY = 'portfolio_visitor_profile_v1';

export interface LocalVisitorProfile {
  visitorName?: string;
  visitorRole?: string;
  visitorCompany?: string;
  visitPurpose?: string;
  introCompleted?: boolean;
}

export function getVisitorSessionId(): string {
  try {
    const existing = window.localStorage.getItem(SESSION_KEY);
    if (existing && existing.length >= 8) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `vis_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(SESSION_KEY, generated);
    return generated;
  } catch {
    return `vis_${Date.now().toString(36)}`;
  }
}

export function getSavedVisitorProfile(): LocalVisitorProfile {
  try {
    const raw = window.localStorage.getItem(VISITOR_PROFILE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as LocalVisitorProfile;
  } catch {
    return {};
  }
}

export function saveVisitorProfile(patch: LocalVisitorProfile): LocalVisitorProfile {
  const next = { ...getSavedVisitorProfile(), ...patch };
  try {
    window.localStorage.setItem(VISITOR_PROFILE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export async function trackAnalyticsEvent(
  eventType: AnalyticsEventType,
  details?: {
    projectSlug?: string;
    projectTitle?: string;
    shareMethod?: string;
  },
): Promise<void> {
  try {
    const sessionId = getVisitorSessionId();
    await apiRequest('/analytics/event', {
      method: 'POST',
      body: {
        sessionId,
        eventType,
        ...details,
      },
    });
  } catch {
    // Analytics should never interrupt visitor UX
  }
}

export async function upsertVisitorSession(payload: LocalVisitorProfile): Promise<void> {
  try {
    const sessionId = getVisitorSessionId();
    await apiRequest('/analytics/session', {
      method: 'POST',
      body: {
        sessionId,
        ...payload,
      },
    });
  } catch {
    // Ignore transient network errors
  }
}
