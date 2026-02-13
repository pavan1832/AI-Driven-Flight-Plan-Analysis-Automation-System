import { cn } from "@/lib/utils";

export default function AnomalyBadge({
  severity,
  testId,
}: {
  severity: string;
  testId: string;
}) {
  const s = (severity || "unknown").toLowerCase();

  const styles =
    s === "critical"
      ? "bg-destructive/12 text-destructive ring-destructive/25"
      : s === "high"
        ? "bg-accent/12 text-accent ring-accent/25"
        : s === "medium"
          ? "bg-primary/10 text-primary ring-primary/20"
          : "bg-white/6 text-muted-foreground ring-white/10";

  return (
    <span
      data-testid={testId}
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1",
        styles
      )}
    >
      {severity}
    </span>
  );
}
