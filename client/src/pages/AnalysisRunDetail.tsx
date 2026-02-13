import { useMemo, useState } from "react";
import { useParams, Link } from "wouter";
import { ArrowLeft, Search } from "lucide-react";

import AppShell from "@/components/AppShell";
import Seo from "@/components/Seo";
import SectionHeader from "@/components/SectionHeader";
import MetricCard from "@/components/MetricCard";
import MetricCharts from "@/components/MetricCharts";
import AnomalyBadge from "@/components/AnomalyBadge";

import { useAnalysisRun } from "@/hooks/use-analysis";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";

function parseId(idRaw: string | undefined): number {
  const n = Number(idRaw);
  return Number.isFinite(n) ? n : NaN;
}

export default function AnalysisRunDetail() {
  const params = useParams<{ runId: string }>();
  const runId = parseId(params?.runId);

  const { data, isLoading, error } = useAnalysisRun(runId);

  const [q, setQ] = useState("");

  const filteredAnomalies = useMemo(() => {
    const items = data?.anomalies ?? [];
    const query = q.trim().toLowerCase();
    if (!query) return items;
    return items.filter((a) =>
      a.title.toLowerCase().includes(query) ||
      a.description.toLowerCase().includes(query) ||
      (a.field ?? "").toLowerCase().includes(query) ||
      (a.valueText ?? "").toLowerCase().includes(query)
    );
  }, [data?.anomalies, q]);

  return (
    <AppShell>
      <Seo
        title={data ? `Run #${data.run.id} • Analysis` : "Analysis Run • Flight Plan Intelligence"}
        description="Analysis run detail: metrics, anomalies, and AI executive summary."
      />

      <div className="space-y-6">
        <SectionHeader
          testId="analysis-header"
          eyebrow="Analysis run"
          title={data ? `Run #${data.run.id}` : isLoading ? "Loading run…" : "Run not found"}
          description={
            data
              ? `Dataset #${data.run.datasetId} • Status: ${data.run.status} • Created ${new Date(data.run.createdAt as any).toLocaleString()}`
              : "Deep dive into metrics, anomalies, and executive summary."
          }
          right={
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Link
                href={data ? `/datasets/${data.run.datasetId}` : "/datasets"}
                data-testid="analysis-back-dataset"
                className="inline-flex h-11 items-center justify-center rounded-xl border border-card-border bg-background/30 px-4 text-sm font-semibold text-foreground/90 transition-premium hover:bg-background/45 hover:border-card-border/90 ring-focus"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to dataset
              </Link>
              <Button
                variant="secondary"
                className="h-11 rounded-xl"
                data-testid="analysis-refresh"
                onClick={() => window.location.reload()}
              >
                Refresh
              </Button>
            </div>
          }
        />

        {isLoading ? (
          <div className="space-y-4" data-testid="analysis-loading">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Card key={i} className="rounded-2xl border-card-border bg-card/70 p-4">
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="mt-3 h-8 w-2/3" />
                </Card>
              ))}
            </div>
            <Card className="rounded-2xl border-card-border bg-card/70 p-5">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="mt-3 h-[280px] w-full rounded-xl" />
            </Card>
          </div>
        ) : error ? (
          <Card className="rounded-2xl border-destructive/30 bg-destructive/10 p-5" data-testid="analysis-error">
            <p className="text-sm font-semibold text-destructive">Failed to load run</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {(error as Error)?.message ?? "Unknown error"}
            </p>
            <Button
              className="mt-4 rounded-xl"
              variant="secondary"
              data-testid="analysis-retry"
              onClick={() => window.location.reload()}
            >
              Retry
            </Button>
          </Card>
        ) : !data ? (
          <Card className="rounded-2xl border-card-border bg-card/70 p-6 text-center" data-testid="analysis-notfound">
            <p className="text-sm font-semibold text-foreground">Analysis run not found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              The run may have been removed or the ID is invalid.
            </p>
            <div className="mt-4 flex justify-center">
              <Link
                href="/datasets"
                data-testid="analysis-notfound-back"
                className="inline-flex h-11 items-center justify-center rounded-xl bg-primary/12 px-5 text-sm font-semibold text-primary ring-1 ring-primary/20 transition-premium hover:bg-primary/16"
              >
                Back to datasets
              </Link>
            </div>
          </Card>
        ) : (
          <div className="space-y-6" data-testid="analysis-content">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <MetricCard
                testId="analysis-metric-count"
                label="Metrics"
                valueText={data.metrics.length.toLocaleString()}
                hint="computed"
                tone="primary"
              />
              <MetricCard
                testId="analysis-anomaly-count"
                label="Anomalies"
                valueText={data.anomalies.length.toLocaleString()}
                hint="flagged"
                tone="accent"
              />
              <MetricCard
                testId="analysis-status"
                label="Status"
                valueText={data.run.status}
                hint="run state"
                tone="muted"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <MetricCharts data={data} testId="analysis-chart" />
              <Card className="rounded-2xl border-card-border bg-card/70 shadow-lift" data-testid="analysis-summary">
                <div className="border-b border-card-border/80 px-5 py-4">
                  <p className="text-sm font-semibold text-foreground">Executive summary</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Present when the run was executed with AI summary enabled.
                  </p>
                </div>
                <div className="px-5 py-4">
                  {data.aiSummary?.executiveSummary ? (
                    <article className="prose prose-invert max-w-none prose-p:text-sm prose-p:leading-relaxed">
                      <p style={{ whiteSpace: "pre-wrap" }}>{data.aiSummary.executiveSummary}</p>
                    </article>
                  ) : (
                    <div className="rounded-xl border border-card-border bg-background/25 p-4">
                      <p className="text-sm font-semibold text-foreground">No summary provided</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Re-run analysis from the dataset detail page with AI summary enabled.
                      </p>
                    </div>
                  )}
                </div>
              </Card>
            </div>

            <Card className="rounded-2xl border-card-border bg-card/70 shadow-lift" data-testid="analysis-anomalies">
              <div className="flex flex-col gap-3 border-b border-card-border/80 px-5 py-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="text-sm font-semibold text-foreground">Anomalies</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Use search to find specific issues quickly.
                  </p>
                </div>

                <div className="relative w-full md:w-[360px]">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Search anomalies…"
                    data-testid="analysis-anomaly-search"
                    className="h-11 rounded-xl border-2 border-input bg-background/40 pl-9 focus:border-primary focus:ring-4 focus:ring-primary/15"
                  />
                </div>
              </div>

              <div className="overflow-auto">
                <Table data-testid="analysis-anomaly-table">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[120px]">Severity</TableHead>
                      <TableHead>Title</TableHead>
                      <TableHead className="hidden md:table-cell">Field</TableHead>
                      <TableHead className="hidden lg:table-cell">Row</TableHead>
                      <TableHead className="hidden lg:table-cell">Value</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredAnomalies.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="py-10 text-center text-sm text-muted-foreground">
                          No anomalies match your search.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredAnomalies.map((a) => (
                        <TableRow key={a.id} className="hover:bg-white/4" data-testid={`analysis-anomaly-row-${a.id}`}>
                          <TableCell>
                            <AnomalyBadge severity={a.severity} testId={`analysis-anomaly-badge-${a.id}`} />
                          </TableCell>
                          <TableCell>
                            <div className="min-w-[280px]">
                              <p className="text-sm font-semibold text-foreground">{a.title}</p>
                              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                                {a.description}
                              </p>
                              {(a.field || a.valueText) ? (
                                <div className="mt-2 flex flex-wrap gap-2 md:hidden">
                                  {a.field ? (
                                    <span className="rounded-full bg-white/6 px-2.5 py-1 text-[11px] text-muted-foreground ring-1 ring-white/10">
                                      {a.field}
                                    </span>
                                  ) : null}
                                  {a.valueText ? (
                                    <span className="rounded-full bg-white/6 px-2.5 py-1 text-[11px] text-muted-foreground ring-1 ring-white/10">
                                      {a.valueText}
                                    </span>
                                  ) : null}
                                </div>
                              ) : null}
                            </div>
                          </TableCell>
                          <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                            {a.field ?? "—"}
                          </TableCell>
                          <TableCell className="hidden lg:table-cell text-xs text-muted-foreground">
                            {typeof a.rowIndex === "number" ? a.rowIndex : "—"}
                          </TableCell>
                          <TableCell className="hidden lg:table-cell text-xs text-muted-foreground">
                            {a.valueText ?? "—"}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              <Separator className="bg-card-border/80" />
              <div className="px-5 py-4">
                <Tabs defaultValue="raw" data-testid="analysis-tabs">
                  <TabsList className="grid w-full grid-cols-2 rounded-xl bg-background/30 p-1 sm:w-[420px]">
                    <TabsTrigger value="raw" className="rounded-lg" data-testid="analysis-tab-raw">
                      Raw objects
                    </TabsTrigger>
                    <TabsTrigger value="tips" className="rounded-lg" data-testid="analysis-tab-tips">
                      Triage tips
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="raw" className="mt-4">
                    <Card className="rounded-2xl border-card-border bg-background/25 p-4">
                      <pre className="max-h-[280px] overflow-auto whitespace-pre-wrap break-words text-xs text-muted-foreground">
                        {JSON.stringify(
                          {
                            run: data.run,
                            metrics: data.metrics,
                            anomalies: data.anomalies,
                            aiSummary: data.aiSummary,
                          },
                          null,
                          2
                        )}
                      </pre>
                    </Card>
                  </TabsContent>

                  <TabsContent value="tips" className="mt-4">
                    <Card className="rounded-2xl border-card-border bg-background/25 p-4">
                      <p className="text-sm font-semibold text-foreground">
                        Operational triage (recommended)
                      </p>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                        <li>Start with <span className="text-foreground/85">critical</span> anomalies and verify row-level values.</li>
                        <li>Cross-check outliers against known constraints (altitude, airspeed, time windows).</li>
                        <li>Use the executive summary as a briefing—confirm with source data before action.</li>
                      </ul>
                    </Card>
                  </TabsContent>
                </Tabs>
              </div>

              <div className="px-5 pb-5">
                <Link
                  href={`/datasets/${data.run.datasetId}`}
                  data-testid="analysis-open-dataset"
                  className="inline-flex h-11 items-center justify-center rounded-xl bg-primary/12 px-5 text-sm font-semibold text-primary ring-1 ring-primary/20 transition-premium hover:bg-primary/16"
                >
                  Open dataset
                </Link>
              </div>
            </Card>
          </div>
        )}
      </div>
    </AppShell>
  );
}
