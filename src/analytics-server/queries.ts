import { aggregateGitoryx, aggregateSources, type ClickRow, type OriginRow, type PageRow, type SessionRow } from './aggregate';

type Statement = {
  bind(...values: unknown[]): Statement;
  all<T = unknown>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
};
type Database = { prepare(query: string): Statement };

export type StatsScope = {
  startTime: number;
  previousStartTime: number;
  now: number;
  includeUnverified: boolean;
  path: string | null;
  country: string | null;
};

async function rows<T>(db: Database, sql: string, binds: unknown[]): Promise<T[]> {
  const result = await db.prepare(sql).bind(...binds).all<T>();
  return result.results ?? [];
}

function eventFilters(scope: StatsScope, from: number, to: number, withPath: boolean) {
  const filters = ['is_admin = 0', 'timestamp >= ?', 'timestamp < ?'];
  const binds: unknown[] = [from, to];
  if (!scope.includeUnverified) filters.push('verified = 1');
  if (withPath && scope.path) {
    filters.push('path = ?');
    binds.push(scope.path);
  }
  if (scope.country) {
    filters.push('country = ?');
    binds.push(scope.country);
  }
  return { where: filters.join(' AND '), binds };
}

export async function queryTrafficSources(db: Database, scope: StatsScope) {
  const sessions = (from: number, to: number) => {
    const { where, binds } = eventFilters(scope, from, to, true);
    return rows<SessionRow>(
      db,
      `SELECT visitor_id, referrer, path, views FROM (
         SELECT visitor_id, referrer, path,
           ROW_NUMBER() OVER (PARTITION BY session_id ORDER BY timestamp, id) AS position,
           COUNT(*) OVER (PARTITION BY session_id) AS views
         FROM analytics_events WHERE ${where}
       ) WHERE position = 1`,
      binds,
    );
  };

  const { where, binds } = eventFilters(scope, scope.startTime, scope.now + 1, true);
  const [current, previous, campaigns] = await Promise.all([
    sessions(scope.startTime, scope.now + 1),
    sessions(scope.previousStartTime, scope.startTime),
    rows<{ source: string; medium: string | null; campaign: string | null; visitors: number; views: number }>(
      db,
      `SELECT utm_source AS source, utm_medium AS medium, utm_campaign AS campaign,
         COUNT(DISTINCT visitor_id) AS visitors, COUNT(*) AS views
       FROM analytics_events WHERE ${where} AND utm_source IS NOT NULL
       GROUP BY utm_source, utm_medium, utm_campaign
       ORDER BY visitors DESC LIMIT 20`,
      binds,
    ),
  ]);

  return { ...aggregateSources(current, previous), campaigns };
}

/** Gitoryx pages and link clicks. The dashboard path filter does not apply here. */
export async function queryGitoryx(db: Database, scope: StatsScope) {
  const { where, binds } = eventFilters(scope, scope.startTime, scope.now + 1, false);
  const gitoryxWhere = `${where} AND path LIKE '%/gitoryx%'`;
  const active = eventFilters(scope, scope.now - 5 * 60 * 1000, scope.now + 1, false);

  const [pages, activeRows] = await Promise.all([
    rows<PageRow>(
      db,
      `SELECT visitor_id, path, COUNT(*) AS views FROM analytics_events
       WHERE ${gitoryxWhere} GROUP BY visitor_id, path`,
      binds,
    ),
    rows<{ active: number }>(
      db,
      `SELECT COUNT(DISTINCT visitor_id) AS active FROM analytics_events
       WHERE ${active.where} AND path LIKE '%/gitoryx%'`,
      active.binds,
    ),
  ]);

  // A click is verified when its visitor has any verified page view.
  const clickFilters = ['c.timestamp >= ?'];
  const clickBinds: unknown[] = [scope.startTime];
  if (!scope.includeUnverified) {
    clickFilters.push('EXISTS (SELECT 1 FROM analytics_events e WHERE e.visitor_id = c.visitor_id AND e.verified = 1)');
  }
  if (scope.country) {
    clickFilters.push('EXISTS (SELECT 1 FROM analytics_events e WHERE e.visitor_id = c.visitor_id AND e.country = ?)');
    clickBinds.push(scope.country);
  }
  const clickWhere = clickFilters.join(' AND ');

  let clicks: ClickRow[] = [];
  let origins: OriginRow[] = [];
  let clicksAvailable = true;
  try {
    [clicks, origins] = await Promise.all([
      rows<ClickRow>(db, `SELECT c.visitor_id, c.target FROM analytics_clicks c WHERE ${clickWhere}`, clickBinds),
      rows<OriginRow>(
        db,
        `SELECT visitor_id, referrer FROM (
           SELECT visitor_id, referrer,
             ROW_NUMBER() OVER (PARTITION BY visitor_id ORDER BY timestamp, id) AS position
           FROM analytics_events
           WHERE timestamp >= ? AND visitor_id IN (SELECT c.visitor_id FROM analytics_clicks c WHERE ${clickWhere})
         ) WHERE position = 1`,
        [scope.startTime, ...clickBinds],
      ),
    ]);
  } catch (error) {
    // The clicks migration may not be applied yet; the rest of the panel must keep working.
    console.error('Click stats unavailable:', error);
    clicksAvailable = false;
  }

  return {
    ...aggregateGitoryx(pages, clicks, origins),
    activeNow: Number(activeRows[0]?.active ?? 0),
    clicksAvailable,
  };
}

export async function insertClick(
  db: Database,
  click: { visitorId: string; sessionId: string; path: string; target: string },
): Promise<void> {
  await db
    .prepare('INSERT INTO analytics_clicks (timestamp, visitor_id, session_id, path, target) VALUES (?, ?, ?, ?, ?)')
    .bind(Date.now(), click.visitorId, click.sessionId, click.path, click.target)
    .run();
}
