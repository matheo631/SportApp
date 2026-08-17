"use client";

import { useState } from "react";
import type { SportSeriesResult } from "@/lib/stats/computeSportSeries";

const WIDTH = 600;
const HEIGHT = 220;
const PADDING_LEFT = 32;
const PADDING_RIGHT = 8;
const PADDING_TOP = 12;
const PADDING_BOTTOM = 24;

function niceMax(value: number): number {
  if (value <= 0) return 10;
  const magnitude = Math.pow(10, Math.floor(Math.log10(value)));
  const steps = [1, 2, 2.5, 5, 10];
  for (const step of steps) {
    const candidate = step * magnitude;
    if (candidate >= value) return candidate;
  }
  return 10 * magnitude;
}

function formatDayLabel(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" });
}

export function SportLineChart({ days, series }: SportSeriesResult) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);

  const plotWidth = WIDTH - PADDING_LEFT - PADDING_RIGHT;
  const plotHeight = HEIGHT - PADDING_TOP - PADDING_BOTTOM;

  const maxMinutes = niceMax(
    Math.max(
      1,
      ...series.flatMap((s) => days.map((day) => s.minutesByDate[day] ?? 0)),
    ),
  );

  function xFor(index: number): number {
    if (days.length <= 1) return PADDING_LEFT + plotWidth / 2;
    return PADDING_LEFT + (index / (days.length - 1)) * plotWidth;
  }
  function yFor(minutes: number): number {
    return PADDING_TOP + plotHeight - (minutes / maxMinutes) * plotHeight;
  }

  function handlePointerMove(event: React.PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const relativeX = ((event.clientX - rect.left) / rect.width) * WIDTH;
    const ratio = (relativeX - PADDING_LEFT) / plotWidth;
    const index = Math.round(ratio * (days.length - 1));
    setHoverIndex(Math.min(days.length - 1, Math.max(0, index)));
  }

  if (series.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted">
        Pas encore de séance sur cette période.
      </p>
    );
  }

  const gridSteps = [0, 0.5, 1];

  return (
    <div>
      <div className="relative">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="w-full touch-none"
          role="img"
          aria-label="Minutes d'entraînement par jour et par sport"
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setHoverIndex(null)}
        >
          {gridSteps.map((step) => {
            const y = PADDING_TOP + plotHeight * (1 - step);
            return (
              <g key={step}>
                <line
                  x1={PADDING_LEFT}
                  x2={WIDTH - PADDING_RIGHT}
                  y1={y}
                  y2={y}
                  stroke="var(--border)"
                  strokeWidth={1}
                />
                <text
                  x={PADDING_LEFT - 6}
                  y={y}
                  textAnchor="end"
                  dominantBaseline="middle"
                  fontSize={9}
                  fill="var(--muted)"
                >
                  {Math.round(maxMinutes * step)}
                </text>
              </g>
            );
          })}

          {hoverIndex !== null && (
            <line
              x1={xFor(hoverIndex)}
              x2={xFor(hoverIndex)}
              y1={PADDING_TOP}
              y2={PADDING_TOP + plotHeight}
              stroke="var(--border)"
              strokeWidth={1}
            />
          )}

          {series.map((s) => {
            const points = days
              .map((day, i) => `${xFor(i)},${yFor(s.minutesByDate[day] ?? 0)}`)
              .join(" ");
            const lastIndex = days.length - 1;
            const lastY = yFor(s.minutesByDate[days[lastIndex]] ?? 0);
            return (
              <g key={s.key}>
                <polyline
                  points={points}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                <circle cx={xFor(lastIndex)} cy={lastY} r={6} fill="var(--surface)" />
                <circle cx={xFor(lastIndex)} cy={lastY} r={4} fill={s.color} />
                {hoverIndex !== null && (
                  <>
                    <circle
                      cx={xFor(hoverIndex)}
                      cy={yFor(s.minutesByDate[days[hoverIndex]] ?? 0)}
                      r={6}
                      fill="var(--surface)"
                    />
                    <circle
                      cx={xFor(hoverIndex)}
                      cy={yFor(s.minutesByDate[days[hoverIndex]] ?? 0)}
                      r={4}
                      fill={s.color}
                    />
                  </>
                )}
              </g>
            );
          })}

          <text
            x={xFor(0)}
            y={HEIGHT - 6}
            textAnchor="start"
            fontSize={9}
            fill="var(--muted)"
          >
            {formatDayLabel(days[0])}
          </text>
          <text
            x={xFor(days.length - 1)}
            y={HEIGHT - 6}
            textAnchor="end"
            fontSize={9}
            fill="var(--muted)"
          >
            {formatDayLabel(days[days.length - 1])}
          </text>
        </svg>

        {hoverIndex !== null && (
          <div
            className="pointer-events-none absolute top-0 rounded-lg border border-border bg-background p-2 text-xs shadow-lg"
            style={{
              left: `${(xFor(hoverIndex) / WIDTH) * 100}%`,
              transform:
                hoverIndex > days.length / 2
                  ? "translateX(-100%)"
                  : "translateX(0)",
            }}
          >
            <p className="mb-1 font-medium text-foreground">
              {formatDayLabel(days[hoverIndex])}
            </p>
            {series.map((s) => (
              <p key={s.key} className="flex items-center gap-1.5 text-muted">
                <span
                  className="inline-block h-0.5 w-3 shrink-0"
                  style={{ backgroundColor: s.color }}
                />
                <span className="text-foreground">
                  {Math.round(s.minutesByDate[days[hoverIndex]] ?? 0)} min
                </span>
                {s.label}
              </p>
            ))}
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
        {series.map((s) => (
          <span key={s.key} className="flex items-center gap-1.5 text-xs text-muted">
            <span
              className="inline-block h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: s.color }}
            />
            {s.label}
          </span>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setShowTable((v) => !v)}
        className="mt-3 text-xs font-medium text-accent-green"
      >
        {showTable ? "Masquer le tableau" : "Voir en tableau"}
      </button>

      {showTable && (
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-muted">
                <th className="py-1 pr-2 font-medium">Jour</th>
                {series.map((s) => (
                  <th key={s.key} className="py-1 pr-2 font-medium">
                    {s.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {days.map((day) => (
                <tr key={day} className="border-t border-border">
                  <td className="py-1 pr-2 text-foreground">{formatDayLabel(day)}</td>
                  {series.map((s) => (
                    <td key={s.key} className="py-1 pr-2 text-muted">
                      {Math.round(s.minutesByDate[day] ?? 0)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
