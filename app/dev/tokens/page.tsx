"use client";

import { useState } from "react";
import {
  HEAT_CLASSES,
  formatPercentile,
  heatFillColor,
  heatGlyph,
  percentileToHeatClass,
  percentileToSegments,
} from "@/tokens/heat";
import { ZONES, type ZoneId } from "@/tokens/zones";
import tokens from "@/tokens/tokens.json";

/**
 * Phase 0 acceptance: swatch page renders all 7 heat classes in both themes,
 * zone colors, typography scale, spacing, and radius tokens.
 */
export default function TokenSwatchPage() {
  const [isDark, setIsDark] = useState(true);

  return (
    <div className={isDark ? "dark" : ""}>
      <div className="min-h-screen bg-background text-foreground p-6 space-y-10 max-w-4xl mx-auto">
        <header className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Design Tokens</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Phase 0 swatch · store-layout master plan
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setIsDark((d) => !d);
              document.documentElement.classList.toggle("dark", !isDark);
            }}
            className="min-h-[44px] px-4 rounded-pill elevation-raised bg-card text-sm font-medium"
          >
            {isDark ? "Switch to light" : "Switch to dark"}
          </button>
        </header>

        {/* Zones */}
        <section className="space-y-3">
          <h2 className="text-section text-muted-foreground">Zone colors</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {(Object.keys(ZONES) as ZoneId[]).map((id) => {
              const z = ZONES[id];
              return (
                <div
                  key={id}
                  className="rounded-tile elevation-raised p-3 flex items-center gap-3 bg-card"
                >
                  <div
                    className="h-10 w-1.5 rounded-pill shrink-0"
                    style={{ backgroundColor: z.hex }}
                    aria-hidden
                  />
                  <div className="min-w-0">
                    <div className="font-semibold text-sm" style={{ color: z.hex }}>
                      {z.label}
                    </div>
                    <div className="text-xs text-muted-foreground font-tabular">
                      {z.hex} · {z.icon}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Heat classes */}
        <section className="space-y-3">
          <h2 className="text-section text-muted-foreground">Heat scale (7 classes)</h2>
          <div className="grid gap-2">
            {HEAT_CLASSES.map((cls) => (
              <div
                key={cls}
                className={`${cls} rounded-tile elevation-raised px-4 py-3 flex items-center justify-between border border-border`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className="text-lg font-bold font-tabular"
                    style={{ color: heatFillColor(cls) }}
                    aria-hidden
                  >
                    {heatGlyph(cls)}
                  </span>
                  <code className="text-sm font-mono">{cls}</code>
                </div>
                <span className="text-sm text-muted-foreground">
                  fill {heatFillColor(cls)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-2">
            <h3 className="text-label">Percentile → class live map</h3>
            <div className="grid grid-cols-5 sm:grid-cols-10 gap-1">
              {[5, 15, 30, 45, 55, 65, 80, 92, 50, 0].map((p) => {
                const cls = percentileToHeatClass(p);
                return (
                  <div
                    key={p}
                    className={`${cls} rounded-tile border border-border p-2 text-center`}
                  >
                    <div className="text-stat-table font-tabular">{p}</div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">
                      {heatGlyph(cls)} {formatPercentile(p)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Percentile bar demo */}
        <section className="space-y-3">
          <h2 className="text-section text-muted-foreground">Percentile bar segments</h2>
          {[12, 38, 62, 78, 95].map((p) => {
            const filled = percentileToSegments(p);
            const cls = percentileToHeatClass(p);
            const fill = heatFillColor(cls);
            return (
              <div key={p} className="flex items-center gap-3">
                <span className="text-stat-table w-12 font-tabular">{p}</span>
                <div className="flex gap-0.5 flex-1 max-w-xs">
                  {Array.from({ length: 10 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-1 flex-1 rounded-sm"
                      style={{
                        backgroundColor:
                          i < filled ? fill : "var(--heat-neutral-track)",
                      }}
                    />
                  ))}
                </div>
                <span className="text-delta text-muted-foreground w-12">
                  {formatPercentile(p)}
                </span>
              </div>
            );
          })}
        </section>

        {/* Typography */}
        <section className="space-y-3">
          <h2 className="text-section text-muted-foreground">Typography scale</h2>
          <div className="rounded-card elevation-raised bg-card p-4 space-y-3">
            <div className="text-stat-hero">24.1</div>
            <div className="text-stat-tile">24.1</div>
            <div className="text-stat-table">24.1</div>
            <div className="text-label">PTS · label</div>
            <div className="text-section text-zone-form">Form · section</div>
            <div className="text-sm">Body context line — 14/400</div>
            <div className="text-delta heat-text-pos">+2.3 vs L10</div>
          </div>
        </section>

        {/* Spacing / radius / elevation */}
        <section className="space-y-3">
          <h2 className="text-section text-muted-foreground">Spacing · radius · elevation</h2>
          <div className="flex flex-wrap items-end gap-2">
            {tokens.spacing.map((s) => (
              <div key={s} className="flex flex-col items-center gap-1">
                <div
                  className="bg-zone-overview/40 rounded-sm"
                  style={{ width: s, height: s }}
                />
                <span className="text-[10px] text-muted-foreground font-tabular">
                  {s}
                </span>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-3 mt-4">
            <div className="rounded-tile elevation-raised bg-card px-4 py-3 text-sm">
              tile 12px raised
            </div>
            <div className="rounded-card elevation-raised bg-card px-4 py-3 text-sm">
              card 16px raised
            </div>
            <div className="rounded-pill elevation-overlay bg-card/80 px-4 py-3 text-sm border border-border">
              pill overlay
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            Section gap (phone aisle): {tokens.sectionGap.phone}
          </p>
        </section>

        <footer className="text-xs text-muted-foreground pb-12 border-t border-border pt-4">
          Tokens source: <code>tokens/tokens.json</code> · CSS:{" "}
          <code>styles/themes.css</code> · Heat: <code>tokens/heat.ts</code>
        </footer>
      </div>
    </div>
  );
}
