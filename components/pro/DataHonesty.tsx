"use client";

import type { DataProvenance } from "@/lib/types";
import { cn } from "@/lib/utils";

export function DataHonesty({
  provenance,
  className,
}: {
  provenance: DataProvenance;
  className?: string;
}) {
  const when = new Date(provenance.updatedAt).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <p
      className={cn(
        "px-1 text-[10px] leading-relaxed text-muted-foreground/80",
        className
      )}
    >
      <span className="font-medium text-muted-foreground">
        {provenance.source}
      </span>
      {" · "}
      Updated {when}
      {provenance.sampleNote ? ` · ${provenance.sampleNote}` : ""}
    </p>
  );
}
