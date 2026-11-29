interface DeferredPageview {
  /** Where `pagehide` is observed (the window). */
  page: EventTarget;
  /** Resolves when it is fine to start the Turnstile work. */
  ready: Promise<void>;
  getToken: () => Promise<string | null>;
  send: (token: string | null, leaving: boolean) => Promise<unknown>;
}

/**
 * Sends one pageview: with a token once it is available, or without one if the
 * visitor leaves first (the Worker stores it as unverified).
 */
export async function sendDeferredPageview({ page, ready, getToken, send }: DeferredPageview): Promise<void> {
  let left = false;
  let onLeave = () => {};
  const leaving = new Promise<null>((resolve) => {
    onLeave = () => {
      left = true;
      resolve(null);
    };
    page.addEventListener('pagehide', onLeave, { once: true });
  });

  const token = await Promise.race([
    leaving,
    ready
      .then(() => (left ? null : getToken()))
      .catch(() => null),
  ]);

  page.removeEventListener('pagehide', onLeave);
  await send(token, left);
}
