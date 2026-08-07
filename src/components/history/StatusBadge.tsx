import type { SessionStatus } from "@/lib/types/domain";

const LABELS: Record<SessionStatus, string> = {
  completed: "Terminée",
  abandoned: "Abandonnée",
  in_progress: "En cours",
};

const CLASSES: Record<SessionStatus, string> = {
  completed: "bg-accent-green/10 text-accent-green border-accent-green/30",
  abandoned: "bg-danger/10 text-danger border-danger/30",
  in_progress: "bg-accent-orange/10 text-accent-orange border-accent-orange/30",
};

export function StatusBadge({ status }: { status: SessionStatus }) {
  return (
    <span
      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${CLASSES[status]}`}
    >
      {LABELS[status]}
    </span>
  );
}
