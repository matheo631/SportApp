"use client";

import dynamic from "next/dynamic";
import type { GeoPoint } from "@/lib/running/geo";

const RunMap = dynamic(() => import("./RunMap").then((m) => m.RunMap), {
  ssr: false,
  loading: () => (
    <div className="flex h-64 items-center justify-center rounded-2xl border border-border bg-surface text-sm text-muted">
      Chargement de la carte…
    </div>
  ),
});

export function RunDetailMap({ points }: { points: GeoPoint[] }) {
  return <RunMap points={points} className="h-64" />;
}
