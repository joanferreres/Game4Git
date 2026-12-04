import { CLICK_TARGETS, type ClickTarget } from '../lib/analyticsClicks';
import { classifyReferrer, type Channel } from '../lib/referrerChannels';

/** One row per session: its first page view in the period. */
export type SessionRow = { visitor_id: string; referrer: string | null; path: string; views: number };

export type SourceSummary = {
  source: string;
  channel: Channel;
  visitors: number;
  views: number;
  share: number;
  previousVisitors: number;
  topLanding: string;
};

export type ChannelSummary = { channel: Channel; visitors: number; views: number };

const percent = (part: number, total: number) => (total ? Math.round((part / total) * 1000) / 10 : 0);

function group(rows: SessionRow[]) {
  const bySource = new Map<string, { channel: Channel; visitors: Set<string>; views: number; landings: Map<string, number> }>();
  for (const row of rows) {
    const { source, channel } = classifyReferrer(row.referrer);
    const entry = bySource.get(source) ?? { channel, visitors: new Set<string>(), views: 0, landings: new Map() };
    const landing = row.path.split('?')[0];
    entry.visitors.add(row.visitor_id);
    entry.views += Number(row.views);
    entry.landings.set(landing, (entry.landings.get(landing) ?? 0) + 1);
    bySource.set(source, entry);
  }
  return bySource;
}

export function aggregateSources(current: SessionRow[], previous: SessionRow[]) {
  const now = group(current);
  const before = group(previous);
  const totalViews = current.reduce((sum, row) => sum + Number(row.views), 0);

  const sources: SourceSummary[] = [...now]
    .map(([source, entry]) => ({
      source,
      channel: entry.channel,
      visitors: entry.visitors.size,
      views: entry.views,
      share: percent(entry.views, totalViews),
      previousVisitors: before.get(source)?.visitors.size ?? 0,
      topLanding: [...entry.landings].sort((a, b) => b[1] - a[1])[0][0],
    }))
    .sort((a, b) => b.visitors - a.visitors || b.views - a.views);

  const channelMap = new Map<Channel, { visitors: Set<string>; views: number }>();
  for (const entry of now.values()) {
    const total = channelMap.get(entry.channel) ?? { visitors: new Set<string>(), views: 0 };
    entry.visitors.forEach((id) => total.visitors.add(id));
    total.views += entry.views;
    channelMap.set(entry.channel, total);
  }
  const channels: ChannelSummary[] = [...channelMap]
    .map(([channel, total]) => ({ channel, visitors: total.visitors.size, views: total.views }))
    .sort((a, b) => b.visitors - a.visitors || b.views - a.views);

  return { channels, sources };
}

export type PageRow = { visitor_id: string; path: string; views: number };
export type ClickRow = { visitor_id: string; target: string };
/** First known referrer of each visitor who clicked. */
export type OriginRow = { visitor_id: string; referrer: string | null };

export function aggregateGitoryx(pages: PageRow[], clicks: ClickRow[], origins: OriginRow[]) {
  const visitors = new Set(pages.map((row) => row.visitor_id));

  const languageMap = new Map<string, { visitors: Set<string>; views: number }>();
  for (const row of pages) {
    const language = row.path.match(/^\/(es|ca|fr)\//)?.[1] ?? 'en';
    const entry = languageMap.get(language) ?? { visitors: new Set<string>(), views: 0 };
    entry.visitors.add(row.visitor_id);
    entry.views += Number(row.views);
    languageMap.set(language, entry);
  }

  const clickers = new Set(clicks.map((row) => row.visitor_id));
  const originMap = new Map<string, number>();
  for (const row of origins) {
    if (!clickers.has(row.visitor_id)) continue;
    const { source } = classifyReferrer(row.referrer);
    originMap.set(source, (originMap.get(source) ?? 0) + 1);
  }

  return {
    visitors: visitors.size,
    views: pages.reduce((sum, row) => sum + Number(row.views), 0),
    languages: [...languageMap]
      .map(([language, entry]) => ({ language, visitors: entry.visitors.size, views: entry.views }))
      .sort((a, b) => b.visitors - a.visitors),
    clicks: CLICK_TARGETS.map((target: ClickTarget) => {
      const rows = clicks.filter((row) => row.target === target);
      return { target, clicks: rows.length, people: new Set(rows.map((row) => row.visitor_id)).size };
    }),
    converted: [...visitors].filter((id) => clickers.has(id)).length,
    conversion: percent([...visitors].filter((id) => clickers.has(id)).length, visitors.size),
    clickSources: [...originMap]
      .map(([source, people]) => ({ source, people }))
      .sort((a, b) => b.people - a.people),
  };
}
