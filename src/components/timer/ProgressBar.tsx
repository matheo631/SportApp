export function ProgressBar({ ratio }: { ratio: number }) {
  const clamped = Math.min(1, Math.max(0, ratio));
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-surface">
      <div
        className="h-full rounded-full bg-accent-green transition-[width] duration-300"
        style={{ width: `${clamped * 100}%` }}
      />
    </div>
  );
}
