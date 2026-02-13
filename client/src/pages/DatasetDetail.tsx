import { useMemo, useState } from "react";
import { useParams, Link } from "wouter";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Play,
  Sparkles,
  Filter,
  Search,
  Loader2,
  ArrowUpRight,
} from "lucide-react";

import AppShell from "@/components/AppShell";
import Seo from "@/components/Seo";
import SectionHeader from "@/components/SectionHeader";
import MetricCard from "@/components/MetricCard";
import MetricCharts from "@/components/MetricCharts";
import AnomalyBadge from "@/components/AnomalyBadge";

import { useDataset } from "@/hooks/use-datasets";
import { useAnalyzeDataset } from "@/hooks/use-analysis";
import { useToast } from "@/hooks/use-toast";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

function parseId(idRaw: string | undefined): number {
  const n = Number(idRaw);
  return Number.isFinite(n) ? n : NaN;
}

export default function DatasetDetail() {
  const params = useParams<{ id: string }>();
  const datasetId = parseId(params?.id);

  const { toast } = useToast();
  const datasetQuery = useDataset(datasetId);
  const analyze = useAnalyzeDataset(datasetId);

  const [includeAi, setIncludeAi] = useState(true);
  const [anomalyQ, setAnomalyQ] = useState("");
  const [severity, setSeverity] = useState<string>("all");

  const detail = datasetQuery.data;
  const analysis = analyze.data;

  const filteredAnomalies = useMemo(() => {
    const items = analysis?.anomalies ?? [];
    const q = anomalyQ.trim().toLowerCase();
    return items.filter((a) => {
      const matchQ =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        (a.field ?? "").toLowerCase().includes(q) ||
        (a.valueText ?? "").toLowerCase().includes(q);
      const matchSeverity = severity === "all" ? true : (a.severity ?? "").toLowerCase() === severity;
      return matchQ && matchSeverity;
    });
  }, [analysis?.anomalies, anomalyQ, severity]);

  async function onRunAnalysis() {
    try {
      const res = await analyze.mutateAsync(
        includeAi ? { includeAiSummary: true } : { includeAiSummary: false }
      );
      toast({
        title: "Analysis complete",
        description: `${res.metrics.length} metrics • ${res.anomalies.length} anomalies`,
      });
      // send user to run detail
      window.location.href = `/analysis/${res.run.id}`;
    } catch (e) {
      toast({
        title: "Analysis failed",
        description: e instanceof Error ? e.message : "Unknown error",
        variant: "destructive",
      });
    }
  }

  const pageTitle = detail?.dataset?.name
    ? `${detail.dataset.name} • Dataset`
    : "Dataset • Flight Plan Intelligence";

  return (
    <AppShell>
      <Seo
        title={pageTitle}
        description="Dataset metadata, columns, and AI-driven analysis results (metrics, anomalies, executive summary)."
      />

      <div className="space-y-6">
        <SectionHeader
          testId="datasetdetail-header"
          eyebrow="Dataset"
          title={detail?.dataset?.name ?? (datasetQuery.isLoading ? "Loading dataset…" : "Dataset")}
          description={
            detail
              ? `${detail.rowCount.toLocaleString()} rows • ${detail.columns.length.toLocaleString()} columns • Source: ${detail.dataset.originalFilename}`
              : "Review schema, run analysis, and investigate anomalies."
          }
          right={
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Link
                href="/datasets"
                data-testid="datasetdetail-back"
                className="inline-flex h-11 items-center justify-center rounded-xl border border-card-border bg-background/30 px-4 text-sm font-semibold text-foreground/90 transition-premium hover:bg-background/45 hover:border-card-border/90 ring-focus"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                All datasets
              </Link>

              <Button
                onClick={onRunAnalysis}
                disabled={!detail || analyze.isPending}
                data-testid="datasetdetail-run-analysis"
                className="btn-sheen h-11 rounded-xl bg-gradient-to-r from-primary to-primary/75 text-primary-foreground shadow-lg shadow-primary/20 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/25 disabled:opacity-60 disabled:transform-none"
              >
                {analyze.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Running…
                  </>
                ) : (
                  <>
                    <Play className="mr-2 h-4 w-4" />
                    Run analysis
                  </>
                )}
              </Button>
            </div>
          }
        />

        <div id="run" className="rounded-2xl border border-card-border bg-card/60 p-4 shadow-lift" data-testid="datasetdetail-run-panel">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-semibold text-foreground">Run configuration</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Toggle AI executive summary for an instant operational brief.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Switch
                checked={includeAi}
                onCheckedChange={(v) => setIncludeAi(Boolean(v))}
                data-testid="datasetdetail-toggle-ai"
              />
              <Label className="text-sm text-foreground">
                Include AI Executive Summary
              </Label>
              <Sparkles className="h-4 w-4 text-primary/80" />
            </div>
          </div>
        </div>

        {datasetQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3" data-testid="datasetdetail-loading">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i} className="rounded-2xl border-card-border bg-card/70 p-4">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="mt-3 h-8 w-2/3" />
                <Skeleton className="mt-5 h-3 w-1/3" />
              </Card>
            ))}
          </div>
        ) : datasetQuery.error ? (
          <Card className="rounded-2xl border-destructive/30 bg-destructive/10 p-5" data-testid="datasetdetail-error">
            <p className="text-sm font-semibold text-destructive">Failed to load dataset</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {(datasetQuery.error as Error)?.message ?? "Unknown error"}
            </p>
            <Button
              className="mt-4 rounded-xl"
              variant="secondary"
              data-testid="datasetdetail-retry"
              onClick={() => window.location.reload()}
            >
              Retry
            </Button>
          </Card>
        ) : !detail ? (
          <Card className="rounded-2xl border-card-border bg-card/70 p-6 text-center" data-testid="datasetdetail-notfound">
            <p className="text-sm font-semibold text-foreground">Dataset not found</p>
            <p className="mt-1 text-sm text-muted-foreground">
              The dataset may have been deleted or the ID is invalid.
            </p>
            <div className="mt-4 flex justify-center">
              <Link
                href="/datasets"
                data-testid="datasetdetail-notfound-back"
                className="inline-flex h-11 items-center justify-center rounded-xl bg-primary/12 px-5 text-sm font-semibold text-primary ring-1 ring-primary/20 transition-premium hover:bg-primary/16"
              >
                Back to datasets
              </Link>
            </div>
          </Card>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3" data-testid="datasetdetail-metadata-grid">
              <MetricCard
                testId="datasetdetail-metric-rows"
                label="Row count"
                valueText={detail.rowCount.toLocaleString()}
                hint="ingested"
                tone="primary"
              />
              <MetricCard
                testId="datasetdetail-metric-cols"
                label="Columns"
                valueText={detail.columns.length.toLocaleString()}
                hint="detected"
                tone="muted"
              />
              <MetricCard
                testId="datasetdetail-metric-file"
                label="Original file"
                valueText={detail.dataset.originalFilename}
                hint="source"
                tone="accent"
              />
            </div>

            <Card className="rounded-2xl border-card-border bg-card/70 p-5 shadow-lift" data-testid="datasetdetail-columns">
              <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="text-sm font-semibold text-foreground">Detected columns</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Used to drive metric computation and anomaly field targeting.
                  </p>
                </div>

                <Link
                  href="#run"
                  data-testid="datasetdetail-scroll-run"
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-card-border bg-background/30 px-4 text-sm font-semibold text-foreground/90 transition-premium hover:bg-background/45 ring-focus"
                >
                  Configure & run
                  <ArrowUpRight className="ml-2 h-4 w-4 opacity-70" />
                </Link>
              </div>

              <Separator className="my-4 bg-card-border/80" />

              <div className="flex flex-wrap gap-2">
                {detail.columns.map((c, i) => (
                  <span
                    key={`${c}-${i}`}
                    data-testid={`datasetdetail-col-${i}`}
                    className="rounded-full bg-white/5 px-3 py-1.5 text-[12px] text-foreground/85 ring-1 ring-white/10"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </Card>

            <div className="rounded-2xl border border-card-border bg-card/60 p-4 shadow-lift" data-testid="datasetdetail-results">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-foreground">Latest analysis (session)</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    After you run analysis, results appear here and in the run detail view.
                  </p>
                </div>
              </div>

              <Tabs defaultValue="metrics" className="mt-4" data-testid="datasetdetail-tabs">
                <TabsList className="grid w-full grid-cols-3 rounded-xl bg-background/30 p-1">
                  <TabsTrigger value="metrics" className="rounded-lg" data-testid="datasetdetail-tab-metrics">
                    Metrics
                  </TabsTrigger>
                  <TabsTrigger value="anomalies" className="rounded-lg" data-testid="datasetdetail-tab-anomalies">
                    Anomalies
                  </TabsTrigger>
                  <TabsTrigger value="summary" className="rounded-lg" data-testid="datasetdetail-tab-summary">
                    Summary
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="metrics" className="mt-4">
                  {!analysis ? (
                    <Card className="rounded-2xl border-card-border bg-card/70 p-6 text-center" data-testid="datasetdetail-metrics-empty">
                      <p className="text-sm font-semibold text-foreground">No analysis yet</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Run analysis to compute automated metrics and visualize results.
                      </p>
                    </Card>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2" data-testid="datasetdetail-metrics-grid">
                      <MetricCharts data={analysis} testId="datasetdetail-metrics-chart" />
                      <Card className="rounded-2xl border-card-border bg-card/70 shadow-lift" data-testid="datasetdetail-metrics-list">
                        <div className="border-b border-card-border/80 px-5 py-4">
                          <p className="text-sm font-semibold text-foreground">Metric ledger</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            Values returned by the analysis engine.
                          </p>
                        </div>
                        <div className="max-h-[320px] overflow-auto px-5 py-3">
                          {analysis.metrics.length === 0 ? (
                            <p className="py-8 text-center text-sm text-muted-foreground">
                              No metrics returned.
                            </p>
                          ) : (
                            <div className="space-y-2">
                              {analysis.metrics.map((m) => (
                                <div
                                  key={m.id}
                                  className="flex items-center justify-between gap-4 rounded-xl border border-card-border bg-background/25 px-3 py-2"
                                  data-testid={`datasetdetail-metric-${m.id}`}
                                >
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-foreground">{m.label}</p>
                                    <p className="truncate text-xs text-muted-foreground">{m.key}</p>
                                  </div>
                                  <div className="shrink-0 text-right">
                                    <p className="text-sm font-semibold text-foreground">
                                      {m.value === null || typeof m.value === "undefined"
                                        ? "—"
                                        : Number(m.value).toLocaleString()}
                                      {m.unit ? <span className="text-muted-foreground"> {m.unit}</span> : null}
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </Card>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="anomalies" className="mt-4">
                  {!analysis ? (
                    <Card className="rounded-2xl border-card-border bg-card/70 p-6 text-center" data-testid="datasetdetail-anomalies-empty">
                      <p className="text-sm font-semibold text-foreground">No anomalies to show</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Run analysis to detect outliers, inconsistencies, and operational risk flags.
                      </p>
                    </Card>
                  ) : (
                    <div className="space-y-4" data-testid="datasetdetail-anomalies-panel">
                      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                          <div className="relative w-full sm:w-[320px]">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                              value={anomalyQ}
                              onChange={(e) => setAnomalyQ(e.target.value)}
                              placeholder="Search anomalies…"
                              data-testid="datasetdetail-anomaly-search"
                              className="h-11 rounded-xl border-2 border-input bg-background/40 pl-9 focus:border-primary focus:ring-4 focus:ring-primary/15"
                            />
                          </div>

                          <Button
                            type="button"
                            variant="secondary"
                            className="h-11 rounded-xl"
                            data-testid="datasetdetail-anomaly-sev-all"
                            onClick={() => setSeverity("all")}
                          >
                            <Filter className="mr-2 h-4 w-4" />
                            All
                          </Button>
                          <Button
                            type="button"
                            variant={severity === "high" ? "default" : "secondary"}
                            className="h-11 rounded-xl"
                            data-testid="datasetdetail-anomaly-sev-high"
                            onClick={() => setSeverity("high")}
                          >
                            High
                          </Button>
                          <Button
                            type="button"
                            variant={severity === "critical" ? "destructive" : "secondary"}
                            className="h-11 rounded-xl"
                            data-testid="datasetdetail-anomaly-sev-critical"
                            onClick={() => setSeverity("critical")}
                          >
                            Critical
                          </Button>
                        </div>

                        <div className="text-xs text-muted-foreground" data-testid="datasetdetail-anomaly-count">
                          {filteredAnomalies.length} shown
                        </div>
                      </div>

                      <Card className="rounded-2xl border-card-border bg-card/70 shadow-lift">
                        <div className="border-b border-card-border/80 px-5 py-4">
                          <p className="text-sm font-semibold text-foreground">Anomaly table</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            Filter by text and severity; row/field hints help trace back to source.
                          </p>
                        </div>

                        <div className="overflow-auto">
                          <Table data-testid="datasetdetail-anomaly-table">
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
                                    No anomalies match the current filters.
                                  </TableCell>
                                </TableRow>
                              ) : (
                                filteredAnomalies.map((a) => (
                                  <TableRow key={a.id} className="hover:bg-white/4" data-testid={`datasetdetail-anomaly-row-${a.id}`}>
                                    <TableCell>
                                      <AnomalyBadge severity={a.severity} testId={`datasetdetail-anomaly-badge-${a.id}`} />
                                    </TableCell>
                                    <TableCell>
                                      <div className="min-w-[280px]">
                                        <p className="text-sm font-semibold text-foreground">{a.title}</p>
                                        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                                          {a.description}
                                        </p>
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
                      </Card>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="summary" className="mt-4">
                  {!analysis ? (
                    <Card className="rounded-2xl border-card-border bg-card/70 p-6 text-center" data-testid="datasetdetail-summary-empty">
                      <p className="text-sm font-semibold text-foreground">No executive summary</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Enable the AI summary toggle and run analysis to generate an executive brief.
                      </p>
                    </Card>
                  ) : analysis.aiSummary?.executiveSummary ? (
                    <Card className="rounded-2xl border-card-border bg-card/70 p-5 shadow-lift" data-testid="datasetdetail-summary">
                      <p className="text-sm font-semibold text-foreground">Executive summary</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Generated by AI (toggle-controlled) — review before operational decisions.
                      </p>
                      <Separator className="my-4 bg-card-border/80" />
                      <article className="prose prose-invert max-w-none prose-p:text-sm prose-p:leading-relaxed prose-headings:font-semibold">
                        <p style={{ whiteSpace: "pre-wrap" }}>{analysis.aiSummary.executiveSummary}</p>
                      </article>
                    </Card>
                  ) : (
                    <Card className="rounded-2xl border-card-border bg-card/70 p-6 text-center" data-testid="datasetdetail-summary-missing">
                      <p className="text-sm font-semibold text-foreground">Summary not included</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        This run did not return an AI summary. Toggle it on and run analysis again.
                      </p>
                    </Card>
                  )}
                </TabsContent>
              </Tabs>

              {analysis ? (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                  className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                  data-testid="datasetdetail-run-footer"
                >
                  <p className="text-xs text-muted-foreground">
                    Latest run:{" "}
                    <span className="text-foreground/85">
                      #{analysis.run.id}
                    </span>{" "}
                    • Status{" "}
                    <span className="text-foreground/85">
                      {analysis.run.status}
                    </span>
                  </p>

                  <Link
                    href={`/analysis/${analysis.run.id}`}
                    data-testid="datasetdetail-open-run"
                    className="inline-flex h-10 items-center justify-center rounded-xl bg-primary/12 px-4 text-sm font-semibold text-primary ring-1 ring-primary/20 transition-premium hover:bg-primary/16 hover:ring-primary/30 ring-focus"
                  >
                    Open run detail
                    <ArrowUpRight className="ml-2 h-4 w-4 opacity-70" />
                  </Link>
                </motion.div>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
