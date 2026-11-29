# Admin dashboard: sources, Gitoryx and layout — Implementation Plan

> Executed inline with superpowers:executing-plans. Spec: `docs/superpowers/specs/2026-11-29-admin-dashboard-design.md`. No commits until the user asks.

**Goal:** four-tab dashboard with readable dates, per-source detail and Gitoryx visits and clicks.

**Architecture:** pure functions in `src/lib` (tested with Node + esbuild); Worker queries in `src/analytics-server`; one React component per tab.

## Global constraints
- Click keys: `download`, `pro`, `tutorials`.
- New texts in en, es, ca, fr.
- The dashboard must work when `analytics_clicks` does not exist.
- Gitoryx figures ignore the path filter.

## Tasks
1. **Pure logic + tests** (`scripts/admin-insights.test.mjs`)
   - `src/lib/referrerChannels.ts`: `classifyReferrer(domain) -> { source, channel }`.
   - `src/lib/formatBucket.ts`: `formatBucket(key, locale, timeZone?) -> string`.
   - `src/lib/analyticsClicks.ts`: `parseClick(body) -> { target, path } | null`.
   - `src/analytics-server/aggregate.ts`: `aggregateSources(current, previous)`, `aggregateGitoryx(pages, clicks, origins)`.
2. **Worker:** `migrations/0003_analytics_clicks.sql`, `src/analytics-server/queries.ts`, `POST /api/analytics/click`, `sources` and `gitoryx` in the stats response.
3. **Client:** `src/lib/analyticsClient.ts` (`ensureAnalyticsCookies`, `trackGitoryxClick`), wired to the three links and the pageview hook.
4. **Panel:** `SummaryTab`, `SourcesTab`, `GitoryxTab`, `AudienceTab`, translations, privacy policy.
5. **Verify:** unit tests, build, `wrangler dev` with local D1, browser at desktop and mobile widths.
