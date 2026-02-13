import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";

export default function MetricCard({
  label,
  valueText,
  hint,
  tone = "primary",
  testId,
}: {
  label: string;
  valueText: string;
  hint?: string;
  tone?: "primary" | "accent" | "muted";
  testId: string;
}) {
  const toneClasses =
    tone === "accent"
      ? "from-accent/18 to-accent/5 ring-1 ring-accent/15"
      : tone === "muted"
        ? "from-white/7 to-white/3 ring-1 ring-white/10"
        : "from-primary/18 to-primary/5 ring-1 ring-primary/15";

  return (
    <Card
      data-testid={testId}
      className={cn(
        "group relative overflow-hidden rounded-2xl border-card-border bg-card/70 p-4 shadow-lift transition-premium hover:-translate-y-0.5 hover:border-card-border/90",
        "hover:shadow-[0_26px_90px_rgba(0,0,0,0.55)]"
      )}
    >
      <div
        className={cn(
          "pointer-events-none absolute inset-0 opacity-100 transition-premium group-hover:opacity-100",
          "bg-gradient-to-br",
          toneClasses
        )}
      />
      <div className="relative">
        <p className="text-xs font-semibold tracking-wide text-muted-foreground">
          {label}
        </p>
        <div className="mt-2 flex items-end justify-between gap-3">
          <p className="text-2xl font-semibold text-foreground">{valueText}</p>
          {hint ? (
            <span className="rounded-full bg-white/5 px-2.5 py-1 text-[11px] text-muted-foreground ring-1 ring-white/10">
              {hint}
            </span>
          ) : null}
        </div>
      </div>
    </Card>
  );
}
