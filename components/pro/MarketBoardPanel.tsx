"use client";

import type { MarketBoard } from "@/lib/types";
import { cn, formatOdds } from "@/lib/utils";

export function MarketBoardPanel({
  markets,
  className,
}: {
  markets: MarketBoard;
  className?: string;
}) {
  const now = markets.movement[markets.movement.length - 1];
  const open = markets.movement[0];

  return (
    <section
      aria-label="Betting markets"
      className={cn("space-y-3", className)}
    >
      {/* Line movement */}
      <div className="rounded-2xl bg-white/[0.04] p-3.5">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Line movement
          </h3>
          <span className="text-[10px] text-muted-foreground">
            Open → now
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-black/30 px-2 py-2">
            <div className="text-[10px] uppercase text-muted-foreground">
              Spread
            </div>
            <div className="text-sm font-bold tabular-nums">
              {now?.spread ?? "—"}
            </div>
            <div className="text-[10px] text-muted-foreground">
              open {open?.spread ?? "—"}
            </div>
          </div>
          <div className="rounded-xl bg-black/30 px-2 py-2">
            <div className="text-[10px] uppercase text-muted-foreground">
              Total
            </div>
            <div className="text-sm font-bold tabular-nums">
              {now?.total ?? "—"}
            </div>
            <div className="text-[10px] text-muted-foreground">
              open {open?.total ?? "—"}
            </div>
          </div>
          <div className="rounded-xl bg-black/30 px-2 py-2">
            <div className="text-[10px] uppercase text-muted-foreground">
              Home ML
            </div>
            <div className="text-sm font-bold tabular-nums">
              {typeof now?.homeMl === "number"
                ? formatOdds(now.homeMl)
                : "—"}
            </div>
            <div className="text-[10px] text-muted-foreground">
              open{" "}
              {typeof open?.homeMl === "number"
                ? formatOdds(open.homeMl)
                : "—"}
            </div>
          </div>
        </div>

        {/* Simple spark as bars across snapshots */}
        <div className="mt-3 flex h-12 items-end gap-1">
          {markets.movement.map((p) => {
            const total = p.total ?? 45;
            const min = Math.min(
              ...markets.movement.map((m) => m.total ?? 45)
            );
            const max = Math.max(
              ...markets.movement.map((m) => m.total ?? 45)
            );
            const range = Math.max(1, max - min);
            const h = 20 + ((total - min) / range) * 80;
            return (
              <div
                key={p.label}
                className="flex flex-1 flex-col items-center gap-1"
              >
                <div
                  className="w-full rounded-t bg-primary/70"
                  style={{ height: `${h}%` }}
                  title={`Total ${p.total}`}
                />
                <span className="text-[9px] text-muted-foreground">
                  {p.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Model vs market */}
      {(markets.modelTotal !== undefined ||
        markets.modelSpread !== undefined) && (
        <div className="rounded-2xl bg-white/[0.04] p-3.5">
          <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Model vs market
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-black/30 px-3 py-2">
              <div className="text-[10px] uppercase text-muted-foreground">
                Model total
              </div>
              <div className="text-lg font-bold tabular-nums">
                {markets.modelTotal}
              </div>
              <div className="text-[10px] text-muted-foreground">
                mkt {now?.total}
              </div>
            </div>
            <div className="rounded-xl bg-black/30 px-3 py-2">
              <div className="text-[10px] uppercase text-muted-foreground">
                Model spread
              </div>
              <div className="text-lg font-bold tabular-nums">
                {markets.modelSpread}
              </div>
              <div className="text-[10px] text-muted-foreground">
                mkt {now?.spread}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Public */}
      <div className="rounded-2xl bg-white/[0.04] p-3.5">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            {markets.public.source === "implied"
              ? "Implied win probability"
              : "Public ticket vs money"}
          </h3>
          {markets.public.sharpLean && (
            <span className="rounded-full bg-primary/20 px-2 py-0.5 text-[10px] font-bold uppercase text-primary">
              Sharp lean {markets.public.sharpLean}
            </span>
          )}
        </div>
        <div className="space-y-2">
          {markets.public.source === "implied" ? (
            <Bar
              label="Home win (no-vig ML)"
              pct={markets.public.homeBetPct}
              color="bg-primary"
            />
          ) : (
            <>
              <Bar
                label="Tickets on home"
                pct={markets.public.homeBetPct}
                color="bg-white/40"
              />
              <Bar
                label="Money on home"
                pct={markets.public.homeMoneyPct}
                color="bg-primary"
              />
            </>
          )}
        </div>
        <p className="mt-2 text-[10px] text-muted-foreground">
          {markets.public.source === "implied"
            ? "Vig-removed moneyline, not ticket or handle share."
            : `Source: ${markets.public.source}`}
        </p>
      </div>

      {/* Multi-book */}
      <div className="overflow-x-auto rounded-2xl bg-white/[0.04]">
        <table className="w-full min-w-[480px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-muted-foreground">
              <th className="px-3 py-2 text-left">Book</th>
              <th className="px-2 py-2 text-right">Home ML</th>
              <th className="px-2 py-2 text-right">Away ML</th>
              <th className="px-2 py-2 text-right">Spread</th>
              <th className="px-2 py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {markets.books.map((b) => (
              <tr key={b.book} className="border-b border-white/5 last:border-0">
                <td className="px-3 py-2 font-medium">{b.book}</td>
                <td
                  className={cn(
                    "px-2 py-2 text-right tabular-nums",
                    b.isBestHomeMl && "font-bold text-[hsl(var(--above))]"
                  )}
                >
                  {typeof b.homeMl === "number" ? formatOdds(b.homeMl) : "—"}
                </td>
                <td
                  className={cn(
                    "px-2 py-2 text-right tabular-nums",
                    b.isBestAwayMl && "font-bold text-[hsl(var(--above))]"
                  )}
                >
                  {typeof b.awayMl === "number" ? formatOdds(b.awayMl) : "—"}
                </td>
                <td
                  className={cn(
                    "px-2 py-2 text-right tabular-nums",
                    b.isBestSpread && "font-bold text-[hsl(var(--above))]"
                  )}
                >
                  {b.spread ?? "—"}
                </td>
                <td
                  className={cn(
                    "px-2 py-2 text-right tabular-nums",
                    b.isBestTotal && "font-bold text-[hsl(var(--above))]"
                  )}
                >
                  {b.total ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {markets.kalshi && markets.kalshi.length > 0 && (
        <div className="rounded-2xl bg-white/[0.04] p-3.5">
          <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Kalshi
          </h3>
          <div className="space-y-1.5">
            {markets.kalshi.map((k) => (
              <div
                key={k.title}
                className="flex items-center justify-between rounded-xl bg-black/30 px-3 py-2"
              >
                <span className="text-sm">{k.title}</span>
                <span className="text-sm font-bold tabular-nums">
                  {k.yesCents}¢
                  {k.volume ? (
                    <span className="ml-2 text-[10px] font-medium text-muted-foreground">
                      vol {k.volume.toLocaleString()}
                    </span>
                  ) : null}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="px-1 text-[10px] text-muted-foreground/80">
        {markets.sampleNote}
      </p>
    </section>
  );
}

function Bar({
  label,
  pct,
  color,
}: {
  label: string;
  pct: number;
  color: string;
}) {
  return (
    <div>
      <div className="mb-0.5 flex justify-between text-[11px]">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold tabular-nums">{Math.round(pct)}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
        <div
          className={cn("h-full rounded-full", color)}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
