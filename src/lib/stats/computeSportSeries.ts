export interface SportColor {
  label: string;
  color: string;
}

export interface SportSeries {
  key: string;
  label: string;
  color: string;
  minutesByDate: Record<string, number>;
}

export interface SportSeriesResult {
  days: string[];
  series: SportSeries[];
}

// Validated against the app's card surface (#15151b) with the dataviz skill's
// validator — all-pass on lightness, chroma, CVD separation and contrast.
// Fixed order, never generated: color identity must stay stable as the
// selected date range changes which sports have data.
export const SPORT_PALETTE = [
  "#3987e5", // blue
  "#d95926", // orange
  "#199e70", // aqua
  "#c98500", // yellow
  "#d55181", // magenta
  "#008300", // green
  "#9085e9", // violet
];
const OTHER_COLOR = "#8b8b96"; // muted — fold bucket, not a real identity slot
const OTHER_LABEL = "Autres sports";

/**
 * Assigns each sport a stable color slot, ordered alphabetically so the
 * mapping doesn't reshuffle as usage changes over time. Sports past the
 * palette length share the "Autres sports" fold bucket (see SPORT_PALETTE).
 */
export function assignSportColors(
  sports: { id: string; name: string }[],
): Map<string, SportColor> {
  const sorted = [...sports].sort((a, b) => a.name.localeCompare(b.name, "fr"));
  const map = new Map<string, SportColor>();
  sorted.forEach((sport, index) => {
    if (index < SPORT_PALETTE.length) {
      map.set(sport.id, { label: sport.name, color: SPORT_PALETTE[index] });
    }
  });
  return map;
}

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function computeSportSeries(
  sessions: { sport_id: string | null; started_at: string; total_duration_seconds: number | null }[],
  sportColors: Map<string, SportColor>,
  rangeDays: number,
  now: Date = new Date(),
): SportSeriesResult {
  const start = startOfDay(now);
  start.setDate(start.getDate() - (rangeDays - 1));

  const days: string[] = [];
  for (let i = 0; i < rangeDays; i++) {
    const d = startOfDay(start);
    d.setDate(d.getDate() + i);
    days.push(d.toISOString().slice(0, 10));
  }

  const seriesByKey = new Map<string, SportSeries>();

  for (const session of sessions) {
    const started = new Date(session.started_at);
    if (started < start) continue;
    const dateKey = startOfDay(started).toISOString().slice(0, 10);
    const minutes = (session.total_duration_seconds ?? 0) / 60;

    const mapped = session.sport_id ? sportColors.get(session.sport_id) : undefined;
    const key = mapped ? session.sport_id! : "other";
    const label = mapped ? mapped.label : OTHER_LABEL;
    const color = mapped ? mapped.color : OTHER_COLOR;

    let series = seriesByKey.get(key);
    if (!series) {
      series = { key, label, color, minutesByDate: {} };
      seriesByKey.set(key, series);
    }
    series.minutesByDate[dateKey] = (series.minutesByDate[dateKey] ?? 0) + minutes;
  }

  const series: SportSeries[] = [];
  for (const sportId of sportColors.keys()) {
    const s = seriesByKey.get(sportId);
    if (s) series.push(s);
  }
  const other = seriesByKey.get("other");
  if (other) series.push(other);

  return { days, series };
}
