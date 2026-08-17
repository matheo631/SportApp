"use client";

import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  Polyline,
  CircleMarker,
  useMap,
} from "react-leaflet";
import type { LatLngExpression } from "leaflet";
import type { GeoPoint } from "@/lib/running/geo";

// CartoDB dark_all — gratuit, sans clé API, cohérent avec le thème sombre.
const DARK_TILE_URL =
  "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";
const DARK_TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';

function RecenteringLayer({
  positions,
  live,
}: {
  positions: LatLngExpression[];
  live: boolean;
}) {
  const map = useMap();

  useEffect(() => {
    if (!live || positions.length === 0) return;
    map.setView(positions[positions.length - 1], map.getZoom(), {
      animate: true,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, positions.length]);

  return null;
}

interface RunMapProps {
  points: GeoPoint[];
  className?: string;
  live?: boolean;
}

export function RunMap({ points, className = "", live = false }: RunMapProps) {
  const positions: LatLngExpression[] = points.map((p) => [p.lat, p.lng]);
  const center: LatLngExpression = positions.length
    ? positions[positions.length - 1]
    : [48.8566, 2.3522];

  return (
    <div className={`overflow-hidden rounded-2xl border border-border ${className}`}>
      <MapContainer
        center={center}
        zoom={positions.length ? 16 : 12}
        scrollWheelZoom={!live}
        dragging={true}
        className="h-full w-full"
        style={{ background: "#15151b" }}
      >
        <RecenteringLayer positions={positions} live={live} />
        <TileLayer url={DARK_TILE_URL} attribution={DARK_TILE_ATTRIBUTION} />
        {positions.length > 1 && (
          <Polyline positions={positions} pathOptions={{ color: "#3987e5", weight: 4 }} />
        )}
        {positions.length > 0 && (
          <CircleMarker
            center={positions[0]}
            radius={6}
            pathOptions={{ color: "#15151b", weight: 2, fillColor: "#199e70", fillOpacity: 1 }}
          />
        )}
        {positions.length > 1 && (
          <CircleMarker
            center={positions[positions.length - 1]}
            radius={6}
            pathOptions={{ color: "#15151b", weight: 2, fillColor: "#d95926", fillOpacity: 1 }}
          />
        )}
      </MapContainer>
    </div>
  );
}
