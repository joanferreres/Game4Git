import { Activity, Globe, MousePointer, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import { DualTimelineChart } from "./DualTimelineChart";
import { TopPagesTable } from "./TopPagesTable";
import { formatNumber, Panel, StatCard } from "./shared";
import type { StatsData } from "./types";

const formatDelta = (value: number) => `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;

export function SummaryTab({ stats, compare }: { stats: StatsData; compare: boolean }) {
  const { t, i18n } = useTranslation();
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title={t("adminStats.uniqueVisitors")} value={formatNumber(stats.overview.uniqueVisitors)} icon={Users} trend={formatDelta(stats.changes.uniqueVisitors)} />
        <StatCard title={t("adminStats.pageViews")} value={formatNumber(stats.overview.pageViews)} icon={MousePointer} trend={formatDelta(stats.changes.pageViews)} />
        <StatCard title={t("adminStats.sessions")} value={formatNumber(stats.overview.sessions)} icon={Globe} trend={formatDelta(stats.changes.sessions)} />
        <StatCard title={t("adminStats.activeNow")} value={formatNumber(stats.overview.activeNow)} icon={Activity} description={t("adminStats.last5min")} />
      </div>

      <Panel title={t("adminStats.trafficOverview")} description={compare ? t("adminStats.comparePeriod") : undefined}>
        <DualTimelineChart
          data={stats.timeline}
          comparison={compare ? stats.comparison?.timeline : undefined}
          pageViewsLabel={t("adminStats.pageViewsSeries")}
          visitorsLabel={t("adminStats.visitorsSeries")}
          emptyLabel={t("adminStats.noData")}
          locale={i18n.language}
        />
      </Panel>

      <Panel title={t("adminStats.topPaths")} description={t("adminStats.topPathsDesc")}>
        <TopPagesTable
          pages={stats.paths}
          totalViews={stats.overview.pageViews}
          emptyLabel={t("adminStats.noData")}
          pathLabel={t("adminStats.path")}
          viewsLabel={t("adminStats.pageViews")}
          visitorsLabel={t("adminStats.uniqueVisitors")}
          shareLabel="%"
        />
      </Panel>
    </div>
  );
}
