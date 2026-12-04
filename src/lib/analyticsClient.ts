import type { ClickTarget } from '@/lib/analyticsClicks';

function randomId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Creates the anonymous analytics cookies before anything is sent. Pageviews are
 * deferred, so a click can reach the Worker first: both must carry the same ids.
 */
export function ensureAnalyticsCookies(): void {
  const present = new Set(document.cookie.split(';').map((cookie) => cookie.trim().split('=')[0]));
  const create = (name: string, maxAge: number) => {
    if (present.has(name)) return;
    document.cookie = `${name}=${randomId()}; Path=/; Max-Age=${maxAge}; SameSite=Lax; Secure`;
  };
  create('analytics_visitor', 60 * 60 * 24 * 90);
  create('analytics_session', 60 * 60 * 24);
}

/** Records a click on a Gitoryx link. Never delays or blocks the navigation. */
export function trackGitoryxClick(target: ClickTarget): void {
  try {
    ensureAnalyticsCookies();
    void fetch('/api/analytics/click', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target, path: window.location.pathname }),
      credentials: 'include',
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* analytics must never break a link */
  }
}

/** Handlers for an outbound link: normal click and middle click. */
export function gitoryxLinkTracking(target: ClickTarget) {
  return {
    onClick: () => trackGitoryxClick(target),
    onAuxClick: (event: { button: number }) => {
      if (event.button === 1) trackGitoryxClick(target);
    },
  };
}
