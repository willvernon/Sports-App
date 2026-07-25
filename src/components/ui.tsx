import type { ReactNode } from "react";
import type { EventStatus } from "@/lib/types";

/** Pulsing dot + label for in-progress games. */
export function LiveBadge({ status }: { status: EventStatus }) {
  if (status.state === "live") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-live)]/15 px-2 py-0.5 text-[11px] font-bold text-[var(--color-live)]">
        <span className="live-dot h-1.5 w-1.5 rounded-full bg-[var(--color-live)]" />
        {status.shortDetail || "LIVE"}
      </span>
    );
  }

  if (status.state === "final") {
    return (
      <span className="rounded-full bg-[var(--color-surface-3)] px-2 py-0.5 text-[11px] font-bold text-[var(--color-muted)]">
        {status.shortDetail || "Final"}
      </span>
    );
  }

  if (status.state === "postponed") {
    return (
      <span className="rounded-full bg-[var(--color-warn)]/15 px-2 py-0.5 text-[11px] font-bold text-[var(--color-warn)]">
        PPD
      </span>
    );
  }

  return (
    <span className="text-[11px] font-semibold text-[var(--color-muted)] tabular">
      {status.shortDetail}
    </span>
  );
}

export function Card({
  children,
  className = "",
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "section" | "article";
}) {
  return (
    <Tag
      className={`rounded-[var(--radius-card)] border border-[var(--color-line-soft)] bg-[var(--color-surface)] ${className}`}
    >
      {children}
    </Tag>
  );
}

export function SectionTitle({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between px-4 pb-2 pt-5">
      <h2 className="text-[13px] font-bold uppercase tracking-[0.09em] text-[var(--color-muted)]">
        {children}
      </h2>
      {action}
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="mx-4 rounded-[var(--radius-card)] border border-dashed border-[var(--color-line)] px-6 py-10 text-center">
      <p className="text-sm font-semibold text-[var(--color-text)]">{title}</p>
      {hint ? <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--color-faint)]">{hint}</p> : null}
    </div>
  );
}

/**
 * Honest labelling for simulated data.
 *
 * Betting lines and video are mocked until real API keys are present. Showing
 * invented numbers unlabelled would be genuinely misleading — money decisions
 * get made off these — so anything simulated is always marked.
 */
export function SimulatedTag({ className = "" }: { className?: string }) {
  return (
    <span
      className={`rounded bg-[var(--color-warn)]/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[var(--color-warn)] ${className}`}
      title="Simulated data — add an API key to show real numbers"
    >
      Sim
    </span>
  );
}

/** Banner explaining why the screen is showing fixtures instead of live data. */
export function SourceNotice({
  source,
  reason,
}: {
  source: "live" | "fixture";
  reason?: string;
}) {
  if (source === "live") return null;

  return (
    <div className="mx-4 mb-3 rounded-xl border border-[var(--color-warn)]/25 bg-[var(--color-warn)]/8 px-3.5 py-2.5">
      <p className="text-[12px] font-semibold text-[var(--color-warn)]">Sample data</p>
      <p className="mt-0.5 text-[11.5px] leading-relaxed text-[var(--color-muted)]">
        {reason
          ? `Live ESPN data is unavailable (${reason}). Showing generated fixtures.`
          : "Showing generated fixtures instead of live ESPN data."}
      </p>
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-[var(--color-surface-2)] ${className}`} />;
}
