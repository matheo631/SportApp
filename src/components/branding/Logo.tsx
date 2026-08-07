export function Logo({ textClassName = "text-3xl" }: { textClassName?: string }) {
  return (
    <div className="flex items-center gap-3">
      <svg width="40" height="40" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <path
          d="M6 10 L20 24 L6 38"
          stroke="#f5f5f7"
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M20 10 L34 24 L20 38"
          stroke="#39ff8f"
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className={`${textClassName} font-black tracking-tight`}>
        Sport<span className="text-accent-green">App</span>
      </span>
    </div>
  );
}
