"use client";

import { cn } from "@/lib/utils";

interface FormSparklineProps {
  values: number[];
  className?: string;
  ariaLabel?: string;
}

/** Simple SVG sparkline — no chart library */
export function FormSparkline({
  values,
  className,
  ariaLabel = "Form trend",
}: FormSparklineProps) {
  if (values.length < 2) return null;

  const w = 160;
  const h = 40;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const points = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * w;
      const y = h - ((v - min) / range) * (h - 6) - 3;
      return `${x},${y}`;
    })
    .join(" ");

  const last = values[values.length - 1];
  const first = values[0];
  const up = last >= first;

  return (
    <div className={cn("rounded-2xl bg-white/[0.05] px-3 py-3", className)}>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          Form
        </span>
        <span
          className={cn(
            "text-xs font-semibold tabular-nums",
            up ? "text-green-400" : "text-red-400"
          )}
        >
          {last.toFixed(1)}
        </span>
      </div>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="h-10 w-full"
        role="img"
        aria-label={ariaLabel}
      >
        <polyline
          fill="none"
          stroke={up ? "rgb(74 222 128)" : "rgb(248 113 113)"}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
        />
      </svg>
    </div>
  );
}
