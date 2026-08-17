import { haversineDistanceMeters, type GeoPoint } from "./geo";

export interface KmSplit {
  km: number;
  durationSeconds: number;
}

export interface RunStats {
  distanceMeters: number;
  durationSeconds: number;
  avgPaceSecondsPerKm: number | null;
  splits: KmSplit[];
  elevationGainMeters: number | null;
}

const ELEVATION_NOISE_THRESHOLD_METERS = 1;
const MIN_VALID_ALTITUDE_RATIO = 0.5;
const SPLIT_DISTANCE_METERS = 1000;

const EMPTY_STATS: RunStats = {
  distanceMeters: 0,
  durationSeconds: 0,
  avgPaceSecondsPerKm: null,
  splits: [],
  elevationGainMeters: null,
};

export function computeRunStats(points: GeoPoint[]): RunStats {
  if (points.length < 2) return EMPTY_STATS;

  const durationSeconds = Math.round(
    (points[points.length - 1].t - points[0].t) / 1000,
  );

  let distanceMeters = 0;
  let elevationGain = 0;
  let validAltitudeCount = points[0].alt != null ? 1 : 0;

  const splits: KmSplit[] = [];
  let splitStartTime = points[0].t;
  let nextSplitThreshold = SPLIT_DISTANCE_METERS;

  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    distanceMeters += haversineDistanceMeters(prev, curr);

    if (curr.alt != null) validAltitudeCount++;
    if (prev.alt != null && curr.alt != null) {
      const delta = curr.alt - prev.alt;
      if (delta > ELEVATION_NOISE_THRESHOLD_METERS) elevationGain += delta;
    }

    while (distanceMeters >= nextSplitThreshold) {
      splits.push({
        km: splits.length + 1,
        durationSeconds: Math.round((curr.t - splitStartTime) / 1000),
      });
      splitStartTime = curr.t;
      nextSplitThreshold += SPLIT_DISTANCE_METERS;
    }
  }

  const avgPaceSecondsPerKm =
    distanceMeters > 0
      ? Math.round((durationSeconds / distanceMeters) * 1000)
      : null;

  const elevationGainMeters =
    validAltitudeCount / points.length >= MIN_VALID_ALTITUDE_RATIO
      ? Math.round(elevationGain)
      : null;

  return {
    distanceMeters: Math.round(distanceMeters),
    durationSeconds,
    avgPaceSecondsPerKm,
    splits,
    elevationGainMeters,
  };
}

export interface ElevationPoint {
  distanceMeters: number;
  altMeters: number;
}

export function computeElevationProfile(points: GeoPoint[]): ElevationPoint[] {
  const profile: ElevationPoint[] = [];
  let cumDistance = 0;
  for (let i = 0; i < points.length; i++) {
    if (i > 0) cumDistance += haversineDistanceMeters(points[i - 1], points[i]);
    const alt = points[i].alt;
    if (alt != null) profile.push({ distanceMeters: cumDistance, altMeters: alt });
  }
  return profile;
}
