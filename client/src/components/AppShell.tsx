import { PropsWithChildren } from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  Database,
  Sparkles,
  ArrowUpRight,
  BadgeInfo,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

function NavItem({
  href,
  icon: Icon,
  label,
  badge,
  testId,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  badge?: string;
  testId: string;
}) {
  const [location] = useLocation();
  const active = location === href || (href !== "/" && location.startsWith(href));

  return (
    <Link
      href={href}
      data-testid={testId}
      className={cn(
        "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-premium ring-focus",
        "text-sidebar-foreground/80 hover:text-sidebar-foreground",
        "hover:bg-sidebar-accent/70",
        active && "bg-sidebar-accent text-sidebar-foreground shadow-lift"
      )}
    >
      <span
        className={cn(
          "grid h-9 w-9 place-items-center rounded-xl border border-sidebar-border bg-sidebar-accent/30 transition-premium",
          "group-hover:border-sidebar-accent-foreground/20 group-hover:bg-sidebar-accent/60",
          active && "border-sidebar-accent-foreground/20 bg-sidebar-accent/70"
        )}
      >
        <Icon className={cn("h-4.5 w-4.5", active ? "text-primary" : "text-primary/80")} />
      </span>
      <span className="font-medium">{label}</span>
      {badge ? (
        <span className="ml-auto rounded-full border border-sidebar-border bg-sidebar-accent/40 px-2 py-0.5 text-[11px] text-sidebar-foreground/80">
          {badge}
        </span>
      ) : null}
      {active ? (
        <span className="pointer-events-none absolute inset-y-2 left-1 w-1 rounded-full bg-primary/90 blur-[0.2px]" />
      ) : null}
    </Link>
  );
}

export default function AppShell({ children }: PropsWithChildren) {
  return (
    <div className="min-h-dvh bg-background bg-noise">
      <div className="relative z-[1]">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] overflow-hidden">
          <div
            className="absolute left-1/2 top-[-220px] h-[520px] w-[980px] -translate-x-1/2 rounded-full blur-3xl"
            style={{
              background:
                "radial-gradient(circle at 50% 50%, rgba(34,211,238,0.22), rgba(34,211,238,0.06) 40%, rgba(0,0,0,0) 70%)",
            }}
          />
          <div
            className="absolute right-[-180px] top-[40px] h-[520px] w-[520px] rounded-full blur-3xl"
            style={{
              background:
                "radial-gradient(circle at 30% 30%, rgba(251,191,36,0.18), rgba(251,191,36,0.05) 40%, rgba(0,0,0,0) 70%)",
            }}
          />
        </div>

        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-5 sm:px-6 lg:grid-cols-[320px_1fr] lg:gap-8 lg:px-8 lg:py-8">
          <aside className="lg:sticky lg:top-6">
            <div className="glass glow-primary rounded-2xl p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary/12 ring-1 ring-primary/25">
                      <Sparkles className="h-4.5 w-4.5 text-primary" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold tracking-tight text-foreground">
                        Flight Plan Intelligence
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        AI-driven analysis & automation
                      </p>
                    </div>
                  </div>
                </div>

                <Button
                  asChild
                  variant="secondary"
                  size="sm"
                  className="hidden sm:inline-flex"
                >
                  <a
                    href="https://example.com"
                    target="_blank"
                    rel="noreferrer"
                    data-testid="sidebar-docs"
                    className="btn-sheen"
                    onClick={(e) => {
                      // keep as real link; handler ensures "wired"
                      e.currentTarget.blur();
                    }}
                  >
                    <BadgeInfo className="mr-2 h-4 w-4" />
                    Docs
                    <ArrowUpRight className="ml-1.5 h-4 w-4 opacity-70" />
                  </a>
                </Button>
              </div>

              <Separator className="my-4 bg-sidebar-border/70" />

              <nav className="space-y-1">
                <NavItem
                  href="/"
                  icon={LayoutDashboard}
                  label="Dashboard"
                  testId="nav-dashboard"
                />
                <NavItem
                  href="/datasets"
                  icon={Database}
                  label="Datasets"
                  badge="CSV"
                  testId="nav-datasets"
                />
              </nav>

              <Separator className="my-4 bg-sidebar-border/70" />

              <div className="rounded-xl border border-sidebar-border bg-sidebar-accent/20 p-3">
                <p className="text-xs font-medium text-sidebar-foreground">
                  Pro tip
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Upload your flight plan CSV, then run an analysis with{" "}
                  <span className="text-foreground/90">AI Executive Summary</span>{" "}
                  enabled for an instant brief.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] text-primary/90 ring-1 ring-primary/20">
                    Metrics
                  </span>
                  <span className="rounded-full bg-accent/10 px-2.5 py-1 text-[11px] text-accent ring-1 ring-accent/20">
                    Anomalies
                  </span>
                  <span className="rounded-full bg-white/5 px-2.5 py-1 text-[11px] text-muted-foreground ring-1 ring-white/10">
                    Summary
                  </span>
                </div>
              </div>
            </div>
          </aside>

          <main className="min-w-0">{children}</main>
        </div>
      </div>
    </div>
  );
}
