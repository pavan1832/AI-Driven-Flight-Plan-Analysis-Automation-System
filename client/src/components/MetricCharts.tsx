import { useMemo } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { Card } from "@/components/ui/card";
import type { AnalyzeDatasetResponse, AnalysisRunDetailResponse } from "@shared/routes";

type MetricsSource = AnalyzeDatasetResponse | AnalysisRunDetailResponse;

function isFiniteNumber(x: unknown): x is number {
  return typeof x === "number" && Number.isFinite(x);
}

export default function MetricCharts({
  data,
  testId,
}: {
  data: MetricsSource;
  testId: string;
}) {
  const chartData = useMemo(() => {
    const top = [...data.metrics]
      .filter((m) => isFiniteNumber(m.value))
      .slice(0, 10)
      .map((m) => ({
        key: m.key,
        label: m.label,
        value: m.value as number,
        unit: m.unit ?? "",
      }));

    // Sort by magnitude for a satisfying chart
    top.sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
    return top;
  }, [data.metrics]);

  return (
    <Card
      data-testid={testId}
      className="overflow-hidden rounded-2xl border-card-border bg-card/70 shadow-lift"
    >
      <div className="flex items-center justify-between gap-3 border-b border-card-border/80 px-5 py-4">
        <div>
          <p className="text-sm font-semibold text-foreground">Key metrics</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Top numeric metrics from the latest analysis run.
          </p>
        </div>
        <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary ring-1 ring-primary/20">
          Recharts
        </span>
      </div>

      <div className="h-[280px] px-3 pb-4 pt-3 sm:h-[320px] sm:px-5">
        {chartData.length === 0 ? (
          <div className="grid h-full place-items-center">
            <div className="max-w-sm text-center">
              <p className="text-sm font-semibold text-foreground">No numeric metrics</p>
              <p className="mt-1 text-xs text-muted-foreground">
                This run didn’t return numeric metric values suitable for charting.
              </p>
            </div>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 18, left: 0, bottom: 8 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: "rgba(255,255,255,0.65)", fontSize: 11 }}
                axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
                tickLine={false}
                interval={0}
                angle={-12}
                textAnchor="end"
                height={52}
              />
              <YAxis
                tick={{ fill: "rgba(255,255,255,0.65)", fontSize: 11 }}
                axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  background: "rgba(10, 15, 25, 0.92)",
                  border: "1px solid rgba(255,255,255,0.12)",
                  borderRadius: 14,
                  boxShadow: "0 20px 60px rgba(0,0,0,0.55)",
                  color: "rgba(255,255,255,0.9)",
                }}
                labelStyle={{ color: "rgba(255,255,255,0.9)", fontWeight: 700 }}
                formatter={(v: any, _n: any, p: any) => {
                  const unit = p?.payload?.unit ? ` ${p.payload.unit}` : "";
                  return [`${Number(v).toLocaleString()}${unit}`, "Value"];
                }}
              />
              <Bar
                dataKey="value"
                radius={[10, 10, 10, 10]}
                fill="rgba(34,211,238,0.9)"
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}
