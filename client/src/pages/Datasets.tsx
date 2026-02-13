import { useMemo, useState } from "react";
import { Link } from "wouter";
import { Search, Plus, ArrowRight } from "lucide-react";
import AppShell from "@/components/AppShell";
import Seo from "@/components/Seo";
import SectionHeader from "@/components/SectionHeader";
import UploadCsvDialog from "@/components/UploadCsvDialog";
import { useDatasets } from "@/hooks/use-datasets";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function Datasets() {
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
        title="Datasets • Flight Plan Intelligence"
        description="Browse uploaded CSV datasets and run AI-driven analysis for metrics, anomalies, and executive summary."
      />

      <div className="space-y-6">
        <SectionHeader
          testId="datasets-header"
          eyebrow="Data Hangar"
          title="Datasets"
          description="Your CSV uploads—ready for metric computation and anomaly detection."
          right={
            <UploadCsvDialog
              trigger={
                <Button
                  data-testid="datasets-upload"
                  className="btn-sheen rounded-xl bg-gradient-to-r from-primary to-primary/75 text-primary-foreground shadow-lg shadow-primary/20 hover:-translate-y-0.5"
                  onClick={() => {}}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Upload CSV
                </Button>
              }
              onUploaded={(id) => (window.location.href = `/datasets/${id}`)}
            />
          }
        />

        <div className="rounded-2xl border border-card-border bg-card/60 p-4 shadow-lift">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative w-full md:w-[420px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search datasets…"
                data-testid="datasets-search"
                className="h-11 rounded-xl border-2 border-input bg-background/40 pl-9 focus:border-primary focus:ring-4 focus:ring-primary/15"
              />
            </div>

            <div className="text-xs text-muted-foreground" data-testid="datasets-count">
              {isLoading ? "Loading…" : `${filtered.length} shown`}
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
                <p className="text-sm font-semibold text-destructive" data-testid="datasets-error">
                  Failed to load datasets
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {(error as Error)?.message ?? "Unknown error"}
                </p>
                <Button
                  className="mt-4 rounded-xl"
                  variant="secondary"
                  data-testid="datasets-retry"
                  onClick={() => window.location.reload()}
                >
                  Retry
                </Button>
              </Card>
            ) : filtered.length === 0 ? (
              <Card className="col-span-full rounded-2xl border-card-border bg-card/70 p-6 text-center">
                <p className="text-sm font-semibold text-foreground" data-testid="datasets-empty-title">
                  Nothing matches your search
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Try a different keyword or upload a new dataset.
                </p>
              </Card>
            ) : (
              filtered.map((d) => (
                <Card
                  key={d.id}
                  className="group rounded-2xl border-card-border bg-card/70 p-4 shadow-lift transition-premium hover:-translate-y-0.5 hover:border-card-border/90"
                  data-testid={`datasets-card-${d.id}`}
                >
                  <p className="truncate text-sm font-semibold text-foreground">{d.name}</p>
                  <p className="mt-1 truncate text-xs text-muted-foreground">{d.originalFilename}</p>

                  <div className="mt-4 flex items-center justify-between gap-3">
                    <Link
                      href={`/datasets/${d.id}`}
                      data-testid={`datasets-open-${d.id}`}
                      className="inline-flex h-10 items-center justify-center rounded-xl border border-card-border bg-background/30 px-4 text-sm font-semibold text-foreground/90 transition-premium hover:bg-background/45 hover:border-card-border/90 ring-focus"
                    >
                      Open
                      <ArrowRight className="ml-2 h-4 w-4 opacity-70 transition-premium group-hover:translate-x-0.5" />
                    </Link>

                    <Link
                      href={`/datasets/${d.id}#run`}
                      data-testid={`datasets-run-${d.id}`}
                      className="inline-flex h-10 items-center justify-center rounded-xl bg-primary/12 px-4 text-sm font-semibold text-primary ring-1 ring-primary/20 transition-premium hover:bg-primary/16 hover:ring-primary/30 ring-focus"
                    >
                      Run
                    </Link>
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
