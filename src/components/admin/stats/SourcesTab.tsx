import { useTranslation } from "react-i18next";
import { BreakdownDonut } from "./BreakdownDonut";
import { DataTable, formatNumber, Panel } from "./shared";
import type { StatsData } from "./types";

export function SourcesTab({ stats }: { stats: StatsData }) {
  const { t } = useTranslation();
  const { channels, sources, campaigns } = stats.traffic;
  const name = (source: string) => (source === "direct" ? t("adminStats.channel_direct") : source);
  const empty = t("adminStats.noData");

  const change = (visitors: number, previous: number) => {
    if (!previous) return <span className="text-slate-500">{t("adminStats.newSource")}</span>;
    const value = Math.round(((visitors - previous) / previous) * 100);
    return <span className={value < 0 ? "text-red-600" : "text-emerald-600"}>{value > 0 ? "+" : ""}{value}%</span>;
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title={t("adminStats.channels")} description={t("adminStats.channelsDesc")}>
          <DataTable
            emptyLabel={empty}
            head={[t("adminStats.channel"), t("adminStats.visitorsShort"), t("adminStats.viewsShort")]}
            rows={channels.map((c) => [t(`adminStats.channel_${c.channel}`), formatNumber(c.visitors), formatNumber(c.views)])}
          />
        </Panel>
        <Panel title={t("adminStats.channels")}>
          <BreakdownDonut data={channels.map((c) => ({ name: t(`adminStats.channel_${c.channel}`), value: c.visitors }))} emptyLabel={empty} />
        </Panel>
      </div>

      <Panel title={t("adminStats.referrers")} description={t("adminStats.referrersDesc")}>
        <DataTable
          emptyLabel={empty}
          head={[
            t("adminStats.source"),
            t("adminStats.channel"),
            t("adminStats.visitorsShort"),
            t("adminStats.viewsShort"),
            "%",
            t("adminStats.change"),
            t("adminStats.topLanding"),
          ]}
          rows={sources.slice(0, 25).map((s) => [
            name(s.source),
            t(`adminStats.channel_${s.channel}`),
            formatNumber(s.visitors),
            formatNumber(s.views),
            `${s.share}%`,
            change(s.visitors, s.previousVisitors),
            s.topLanding,
          ])}
        />
      </Panel>

      <Panel title={t("adminStats.campaigns")} description={t("adminStats.utmSourcesDesc")}>
        <DataTable
          emptyLabel={empty}
          head={[t("adminStats.source"), t("adminStats.medium"), t("adminStats.campaign"), t("adminStats.visitorsShort"), t("adminStats.viewsShort")]}
          rows={campaigns.map((c) => [c.source, c.medium ?? "—", c.campaign ?? "—", formatNumber(c.visitors), formatNumber(c.views)])}
        />
      </Panel>
    </div>
  );
}
