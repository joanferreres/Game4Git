import type { ComponentType, ReactNode } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function formatNumber(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(num);
}

export function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  description,
}: {
  title: string;
  value: number | string;
  icon: ComponentType<{ className?: string }>;
  trend?: string;
  description?: string;
}) {
  return (
    <Card className="border-slate-200 bg-white shadow-none">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{title}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-slate-950">{value}</p>
            {trend && (
              <p className={`mt-1.5 text-xs font-medium ${trend.startsWith("-") ? "text-red-600" : "text-emerald-600"}`}>
                {trend}
              </p>
            )}
            {description && <p className="mt-1 text-xs text-slate-500">{description}</p>}
          </div>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-slate-600">
            <Icon className="h-4 w-4" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function Panel({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <Card className="min-w-0 border-slate-200 bg-white shadow-none">
      <CardHeader>
        <CardTitle className="text-base text-slate-950">{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

/** First column is the label; the rest are right-aligned figures. */
export function DataTable({ head, rows, emptyLabel }: { head: string[]; rows: ReactNode[][]; emptyLabel: string }) {
  if (!rows.length) return <p className="py-8 text-center text-sm text-slate-500">{emptyLabel}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            {head.map((label, i) => (
              <th key={label} scope="col" className={`py-2 font-medium ${i ? "pl-4 text-right" : "text-left"}`}>
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r} className="border-b border-slate-100 last:border-0">
              {row.map((cell, i) => (
                <td
                  key={i}
                  className={`py-2.5 ${i ? "whitespace-nowrap pl-4 text-right tabular-nums text-slate-700" : "max-w-[220px] truncate font-medium text-slate-900"}`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
