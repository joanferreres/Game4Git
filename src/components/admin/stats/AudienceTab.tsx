import { useTranslation } from "react-i18next";
import { BreakdownDonut } from "./BreakdownDonut";
import { CountryChoropleth } from "./CountryChoropleth";
import { WeeklyHeatmap } from "./WeeklyHeatmap";
import { Panel } from "./shared";
import type { StatsData } from "./types";

const DEVICE_LABELS: Record<string, string> = { desktop: "Desktop", mobile: "Mobile", tablet: "Tablet" };

export function AudienceTab({
  stats,
  countryFilter,
  onSelectCountry,
  countryNames,
}: {
  stats: StatsData;
  countryFilter: string;
  onSelectCountry: (country: string) => void;
  countryNames: Record<string, string>;
}) {
  const { t, i18n } = useTranslation();
  const empty = t("adminStats.noData");
  const weekday = new Intl.DateTimeFormat(i18n.language, { weekday: "short", timeZone: "UTC" });
  // Sunday=0 … Saturday=6 to match SQLite strftime('%w')
  const dayLabels = Array.from({ length: 7 }, (_, dow) => weekday.format(new Date(Date.UTC(2024, 0, 7 + dow))));

  const donut = (title: string, data: Array<{ name: string; value: number }>) => (
    <Panel title={title}>
      <BreakdownDonut data={data} emptyLabel={empty} />
    </Panel>
  );

  return (
    <div className="space-y-6">
      <Panel title={t("adminStats.map")} description={t("adminStats.countriesDesc")}>
        <CountryChoropleth
          countries={stats.countries}
          selected={countryFilter}
          onSelectCountry={onSelectCountry}
          emptyLabel={empty}
          unknownLabel={countryNames.XX || "Unknown"}
          countryNames={countryNames}
        />
      </Panel>
      <div className="grid gap-6 md:grid-cols-3">
        {donut(t("adminStats.devices"), stats.devices.map((d) => ({ name: DEVICE_LABELS[d.device_type] || d.device_type, value: d.count })))}
        {donut(t("adminStats.browsers"), stats.browsers.slice(0, 6).map((b) => ({ name: b.browser, value: b.count })))}
        {donut(t("adminStats.operatingSystems"), stats.os.slice(0, 6).map((o) => ({ name: o.os, value: o.count })))}
      </div>
      <Panel title={t("adminStats.heatmap")} description={t("adminStats.heatmapUtc")}>
        <WeeklyHeatmap data={stats.heatmap || []} emptyLabel={empty} dayLabels={dayLabels} />
      </Panel>
    </div>
  );
}
