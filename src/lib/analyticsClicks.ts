export const CLICK_TARGETS = ['download', 'pro', 'tutorials'] as const;
export type ClickTarget = (typeof CLICK_TARGETS)[number];

/** Validates the body of a click event; anything unexpected is rejected. */
export function parseClick(body: unknown): { target: ClickTarget; path: string } | null {
  const { target, path } = (body ?? {}) as { target?: unknown; path?: unknown };
  if (!CLICK_TARGETS.includes(target as ClickTarget)) return null;
  if (typeof path !== 'string' || path.length > 200) return null;
  if (!path.startsWith('/') || !path.includes('/gitoryx')) return null;
  return { target: target as ClickTarget, path };
}
