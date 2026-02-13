import { useMemo, useState } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { Search, Plus, ArrowRight, Database, Sparkles } from "lucide-react";
import AppShell from "@/components/AppShell";
import Seo from "@/components/Seo";
import SectionHeader from "@/components/SectionHeader";
import UploadCsvDialog from "@/components/UploadCsvDialog";
import { useDatasets } from "@/hooks/use-datasets";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const { data, isLoading, error } = useDatasets();
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    const items = data ?? [];
    const query = q.trim().toLowerCase();
    if (!query) return items;
    return items.filter((d) => d.name.toLowerCase().includes(query) || d.originalFilename.toLowerCase().includes(query));
  }, [data, q]);

  return (
    <AppShell>
      <Seo
        title="Dashboard • Flight Plan Intelligence"
        description="Upload CSV flight plans, run AI-driven analysis, and review anomalies and key metrics."
      />

      <div className="space-y-6">
        <SectionHeader
          testId="dashboard-header"
          eyebrow="Mission Control"
          title="Dashboard"
          description="Organize datasets, run analysis, and surface anomalies with an executive-grade summary."
          right={
            <UploadCsvDialog
              trigger={
                <Button
                  data-testid="dashboard-upload-cta"
                  className="btn-sheen rounded-xl bg-gradient-to-r from-primary to-primary/75 text-primary-foreground shadow-lg shadow-primary/20 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/25 transition-premium"
                  onClick={() => {
                    // DialogTrigger handles opening; keep handler wired.
                  }}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  New dataset
                </Button>
              }
              onUploaded={(id) => {
                // navigate by Link is better; but for immediate redirect:
                window.location.href = `/datasets/${id}`;
              }}
            />
          }
        />

        <motion.div
          initial={{ opacity: 0, y: 10, filter: "blur(10px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-1 gap-4 lg:grid-cols-3"
          data-testid="dashboard-kpis"
        >
          <Card className="glass glow-primary rounded-2xl p-5">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary/12 ring-1 ring-primary/25">
                <Database className="h-5 w-5 text-primary" />
              </span>
              <div>
                <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Datasets
                </p>
                <p className="mt-1 text-2xl font-semibold text-foreground" data-testid="dashboard-kpi-datasets">
                  {isLoading ? "—" : (data?.length ?? 0).toLocaleString()}
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Each dataset represents a CSV upload ready for automated analysis.
            </p>
          </Card>

          <Card className="glass rounded-2xl p-5">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/6 ring-1 ring-white/10">
                <Sparkles className="h-5 w-5 text-foreground/80" />
              </span>
              <div>
                <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Workflow
                </p>
                <p className="mt-1 text-sm font-semibold text-foreground">
                  Upload → Analyze → Review
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Metrics and anomalies are derived from the latest run; executive summary is optional.
            </p>
          </Card>

          <Card className="glass glow-accent rounded-2xl p-5">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-accent/12 ring-1 ring-accent/25">
                <ArrowRight className="h-5 w-5 text-accent" />
              </span>
              <div>
                <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Next best action
                </p>
                <p className="mt-1 text-sm font-semibold text-foreground">
                  Upload your latest flight plans
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Keep datasets focused (one operational window per upload) for clearer anomaly signals.
            </p>
          </Card>
        </motion.div>

        <div className="rounded-2xl border border-card-border bg-card/60 p-4 shadow-lift" data-testid="dashboard-datasets-panel">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-lg text-foreground">Datasets</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Search, open, and run analysis on any dataset.
              </p>
            </div>

            <div className="relative w-full md:w-[360px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search by name or filename…"
                data-testid="dashboard-search"
                className="h-11 rounded-xl border-2 border-input bg-background/40 pl-9 focus:border-primary focus:ring-4 focus:ring-primary/15"
              />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <Card key={i} className="rounded-2xl border-card-border bg-card/70 p-4">
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="mt-3 h-3 w-2/3" />
                  <Skeleton className="mt-5 h-10 w-full rounded-xl" />
                </Card>
              ))
            ) : error ? (
              <Card className="col-span-full rounded-2xl border-destructive/30 bg-destructive/10 p-5">
                <p className="text-sm font-semibold text-destructive" data-testid="dashboard-error">
                  Failed to load datasets
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {(error as Error)?.message ?? "Unknown error"}
                </p>
                <Button
                  className="mt-4 rounded-xl"
                  variant="secondary"
                  data-testid="dashboard-retry"
                  onClick={() => window.location.reload()}
                >
                  Retry
                </Button>
              </Card>
            ) : filtered.length === 0 ? (
              <Card className="col-span-full rounded-2xl border-card-border bg-card/70 p-6 text-center">
                <p className="text-sm font-semibold text-foreground" data-testid="dashboard-empty-title">
                  No datasets yet
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Upload a CSV to create your first dataset and unlock analysis.
                </p>
                <div className="mt-4 flex justify-center">
                  <UploadCsvDialog
                    trigger={
                      <Button
                        data-testid="dashboard-empty-upload"
                        className="btn-sheen rounded-xl bg-gradient-to-r from-primary to-primary/75 text-primary-foreground shadow-lg shadow-primary/20 hover:-translate-y-0.5"
                        onClick={() => {}}
                      >
                        <Plus className="mr-2 h-4 w-4" />
                        Upload CSV
                      </Button>
                    }
                    onUploaded={(id) => {
                      window.location.href = `/datasets/${id}`;
                    }}
                  />
                </div>
              </Card>
            ) : (
              filtered.map((d, idx) => (
                <motion.div
                  key={d.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: Math.min(idx * 0.04, 0.2) }}
                >
                  <Card className="group relative overflow-hidden rounded-2xl border-card-border bg-card/70 p-4 shadow-lift transition-premium hover:-translate-y-0.5 hover:border-card-border/90">
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/6 to-transparent opacity-60" />
                    <div className="relative">
                      <p className="truncate text-sm font-semibold text-foreground" data-testid={`dataset-card-title-${d.id}`}>
                        {d.name}
                      </p>
                      <p className="mt-1 truncate text-xs text-muted-foreground" data-testid={`dataset-card-filename-${d.id}`}>
                        {d.originalFilename}
                      </p>
                      <p className="mt-3 text-xs text-muted-foreground">
                        Created{" "}
                        <span className="text-foreground/85">
                          {new Date(d.createdAt as any).toLocaleString()}
                        </span>
                      </p>

                      <div className="mt-4 flex items-center justify-between gap-3">
                        <Link
                          href={`/datasets/${d.id}`}
                          data-testid={`dataset-card-open-${d.id}`}
                          className="inline-flex h-10 items-center justify-center rounded-xl border border-card-border bg-background/30 px-4 text-sm font-semibold text-foreground/90 transition-premium hover:bg-background/45 hover:border-card-border/90 ring-focus"
                        >
                          Open
                          <ArrowRight className="ml-2 h-4 w-4 opacity-70 transition-premium group-hover:translate-x-0.5" />
                        </Link>

                        <Link
                          href={`/datasets/${d.id}#run`}
                          data-testid={`dataset-card-run-${d.id}`}
                          className="inline-flex h-10 items-center justify-center rounded-xl bg-primary/12 px-4 text-sm font-semibold text-primary ring-1 ring-primary/20 transition-premium hover:bg-primary/16 hover:ring-primary/30 ring-focus"
                        >
                          Run analysis
                        </Link>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
