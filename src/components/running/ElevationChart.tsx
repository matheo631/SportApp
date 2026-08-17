"use client";

import { useState } from "react";
import type { ElevationPoint } from "@/lib/running/computeRunStats";

const WIDTH = 600;
const HEIGHT = 160;
const PADDING_LEFT = 32;
const PADDING_RIGHT = 8;
const PADDING_TOP = 12;
const PADDING_BOTTOM = 20;
const LINE_COLOR = "#3987e5";

export function ElevationChart({ profile }: { profile: ElevationPoint[] }) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  if (profile.length < 2) {
    return (
      <p className="py-4 text-center text-sm text-muted">
        Profil de dénivelé non disponible — l&apos;altitude GPS de ce
        téléphone n&apos;a pas pu être exploitée sur cette sortie.
      </p>
    );
  }

  const plotWidth = WIDTH - PADDING_LEFT - PADDING_RIGHT;
  const plotHeight = HEIGHT - PADDING_TOP - PADDING_BOTTOM;

  const distances = profile.map((p) => p.distanceMeters);
  const altitudes = profile.map((p) => p.altMeters);
  const maxDistance = Math.max(...distances, 1);
  const minAlt = Math.min(...altitudes);
  const maxAlt = Math.max(...altitudes);
  const altRange = Math.max(maxAlt - minAlt, 1);

  function xFor(distanceMeters: number): number {
    return PADDING_LEFT + (distanceMeters / maxDistance) * plotWidth;
  }
  function yFor(altMeters: number): number {
    return (
      PADDING_TOP + plotHeight - ((altMeters - minAlt) / altRange) * plotHeight
    );
  }

  function handlePointerMove(event: React.PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const relativeX = ((event.clientX - rect.left) / rect.width) * WIDTH;
    const ratio = (relativeX - PADDING_LEFT) / plotWidth;
    const index = Math.round(ratio * (profile.length - 1));
    setHoverIndex(Math.min(profile.length - 1, Math.max(0, index)));
  }

  const linePoints = profile
    .map((p) => `${xFor(p.distanceMeters)},${yFor(p.altMeters)}`)
    .join(" ");
  const areaPoints = `${xFor(0)},${PADDING_TOP + plotHeight} ${linePoints} ${xFor(
    profile[profile.length - 1].distanceMeters,
  )},${PADDING_TOP + plotHeight}`;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full touch-none"
        role="img"
        aria-label="Profil de dénivelé"
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setHoverIndex(null)}
      >
        <line
          x1={PADDING_LEFT}
          x2={WIDTH - PADDING_RIGHT}
          y1={PADDING_TOP + plotHeight}
          y2={PADDING_TOP + plotHeight}
          stroke="var(--border)"
          strokeWidth={1}
        />
        <text
          x={PADDING_LEFT - 6}
          y={PADDING_TOP + 4}
          textAnchor="end"
          fontSize={9}
          fill="var(--muted)"
        >
          {Math.round(maxAlt)}m
        </text>
        <text
          x={PADDING_LEFT - 6}
          y={PADDING_TOP + plotHeight}
          textAnchor="end"
          fontSize={9}
          fill="var(--muted)"
        >
          {Math.round(minAlt)}m
        </text>

        <polygon points={areaPoints} fill={LINE_COLOR} fillOpacity={0.12} />
        <polyline
          points={linePoints}
          fill="none"
          stroke={LINE_COLOR}
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {hoverIndex !== null && (
          <>
            <line
              x1={xFor(profile[hoverIndex].distanceMeters)}
              x2={xFor(profile[hoverIndex].distanceMeters)}
              y1={PADDING_TOP}
              y2={PADDING_TOP + plotHeight}
              stroke="var(--border)"
              strokeWidth={1}
            />
            <circle
              cx={xFor(profile[hoverIndex].distanceMeters)}
              cy={yFor(profile[hoverIndex].altMeters)}
              r={6}
              fill="var(--surface)"
            />
            <circle
              cx={xFor(profile[hoverIndex].distanceMeters)}
              cy={yFor(profile[hoverIndex].altMeters)}
              r={4}
              fill={LINE_COLOR}
            />
          </>
        )}

        <text x={xFor(0)} y={HEIGHT - 4} textAnchor="start" fontSize={9} fill="var(--muted)">
          0 km
        </text>
        <text
          x={xFor(maxDistance)}
          y={HEIGHT - 4}
          textAnchor="end"
          fontSize={9}
          fill="var(--muted)"
        >
          {(maxDistance / 1000).toFixed(1)} km
        </text>
      </svg>

      {hoverIndex !== null && (
        <div
          className="pointer-events-none absolute top-0 rounded-lg border border-border bg-background p-2 text-xs shadow-lg"
          style={{
            left: `${(xFor(profile[hoverIndex].distanceMeters) / WIDTH) * 100}%`,
            transform:
              hoverIndex > profile.length / 2
                ? "translateX(-100%)"
                : "translateX(0)",
          }}
        >
          <p className="text-foreground">
            {(profile[hoverIndex].distanceMeters / 1000).toFixed(2)} km ·{" "}
            {Math.round(profile[hoverIndex].altMeters)} m
          </p>
        </div>
      )}
    </div>
  );
}
