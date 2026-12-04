import { Activity, MousePointerClick, Percent, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import { DataTable, formatNumber, Panel, StatCard } from "./shared";
import type { StatsData } from "./types";

const LOW_DATA_THRESHOLD = 30;

export function GitoryxTab({ stats }: { stats: StatsData }) {
  const { t, i18n } = useTranslation();
  const data = stats.gitoryx;
  const empty = t("adminStats.noData");
  const languageNames = new Intl.DisplayNames([i18n.language], { type: "language" });
  const lowData = data.visitors < LOW_DATA_THRESHOLD ? ` · ${t("adminStats.lowData")}` : "";

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title={t("adminStats.gitoryxActive")} value={formatNumber(data.activeNow)} icon={Activity} description={t("adminStats.last5min")} />
        <StatCard title={t("adminStats.gitoryxVisitors")} value={formatNumber(data.visitors)} icon={Users} />
        <StatCard title={t("adminStats.gitoryxViews")} value={formatNumber(data.views)} icon={MousePointerClick} />
        <StatCard
          title={t("adminStats.conversion")}
          value={data.clicksAvailable ? `${data.conversion}%` : "—"}
          icon={Percent}
          description={
            data.clicksAvailable
              ? `${t("adminStats.conversionDesc", { converted: data.converted, visitors: data.visitors })}${lowData}`
              : undefined
          }
        />
      </div>

      {!data.clicksAvailable && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">{t("adminStats.clicksUnavailable")}</p>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title={t("adminStats.linkClicks")}>
          <DataTable
            emptyLabel={empty}
            head={[t("adminStats.link"), t("adminStats.clicks"), t("adminStats.people")]}
            rows={data.clicks.map((c) => [t(`adminStats.target_${c.target}`), formatNumber(c.clicks), formatNumber(c.people)])}
          />
        </Panel>
        <Panel title={t("adminStats.clickSources")}>
          <DataTable
            emptyLabel={empty}
            head={[t("adminStats.source"), t("adminStats.people")]}
            rows={data.clickSources.map((s) => [s.source === "direct" ? t("adminStats.channel_direct") : s.source, formatNumber(s.people)])}
          />
        </Panel>
      </div>

      <Panel title={t("adminStats.languages")} description={t("adminStats.gitoryxNote")}>
        <DataTable
          emptyLabel={empty}
          head={[t("adminStats.language"), t("adminStats.visitorsShort"), t("adminStats.viewsShort")]}
          rows={data.languages.map((l) => [languageNames.of(l.language) ?? l.language, formatNumber(l.visitors), formatNumber(l.views)])}
        />
      </Panel>
    </div>
  );
}
