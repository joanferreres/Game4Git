import type { aggregateGitoryx, aggregateSources } from "@/analytics-server/aggregate";

export type TimeRange = "24h" | "7d" | "30d" | "90d";

export interface StatsData {
  range: TimeRange;
  overview: { uniqueVisitors: number; pageViews: number; sessions: number; activeNow: number };
  previous: { uniqueVisitors: number; pageViews: number; sessions: number };
  changes: { uniqueVisitors: number; pageViews: number; sessions: number };
  timeline: Array<{ date: string; page_views: number; unique_visitors: number }>;
  paths: Array<{ path: string; views: number; visitors: number }>;
  countries: Array<{ country: string; count: number }>;
  devices: Array<{ device_type: string; count: number }>;
  browsers: Array<{ browser: string; count: number }>;
  os: Array<{ os: string; count: number }>;
  verification: { verifiedEvents: number; totalEvents: number; verifiedRate: number };
  heatmap: Array<{ dow: number; hour: number; count: number }>;
  traffic: ReturnType<typeof aggregateSources> & {
    campaigns: Array<{ source: string; medium: string | null; campaign: string | null; visitors: number; views: number }>;
  };
  gitoryx: ReturnType<typeof aggregateGitoryx> & { activeNow: number; clicksAvailable: boolean };
  comparison?: {
    overview: { uniqueVisitors: number; pageViews: number; sessions: number };
    timeline: Array<{ date: string; page_views: number; unique_visitors: number }>;
  };
}
