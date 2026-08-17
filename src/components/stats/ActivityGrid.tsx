import type { ActivityGrid as ActivityGridData } from "@/lib/stats/computeActivityGrid";

const DAY_LETTERS = ["L", "M", "M", "J", "V", "S", "D"];

function cellClassName(minutes: number): string {
  if (minutes <= 0) return "bg-surface border border-border";
  if (minutes <= 15) return "bg-accent-green/30";
  if (minutes <= 40) return "bg-accent-green/60";
  return "bg-accent-green";
}

function formatDate(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "long" });
}

export function ActivityGrid({ weeks }: { weeks: ActivityGridData }) {
  return (
    <div className="inline-flex gap-1">
      <div className="flex flex-col gap-1">
        {DAY_LETTERS.map((letter, i) => (
          <span
            key={i}
            className="flex h-2.5 w-3 items-center justify-center text-[8px] text-muted"
          >
            {i % 2 === 0 ? letter : ""}
          </span>
        ))}
      </div>
      <div className="flex gap-1">
        {weeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-1">
            {week.map((day) => (
              <div
                key={day.date}
                title={`${formatDate(day.date)} : ${day.minutes} min`}
                className={`h-2.5 w-2.5 rounded-sm ${cellClassName(day.minutes)}`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
