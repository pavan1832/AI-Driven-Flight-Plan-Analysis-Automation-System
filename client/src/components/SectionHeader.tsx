import { ReactNode } from "react";
import { cn } from "@/lib/utils";

export default function SectionHeader({
  eyebrow,
  title,
  description,
  right,
  testId,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  right?: ReactNode;
  testId: string;
}) {
  return (
    <div
      className={cn(
        "animate-float-in flex flex-col gap-3 rounded-2xl border border-card-border/80 bg-card/60 p-5 shadow-lift",
        "md:flex-row md:items-end md:justify-between md:gap-6"
      )}
      data-testid={testId}
    >
      <div className="min-w-0">
        {eyebrow ? (
          <div className="mb-1.5 text-xs font-semibold tracking-[0.18em] text-primary/80 uppercase">
            {eyebrow}
          </div>
        ) : null}
        <h1 className="text-2xl leading-tight text-foreground sm:text-3xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>

      {right ? <div className="shrink-0">{right}</div> : null}
    </div>
  );
}
