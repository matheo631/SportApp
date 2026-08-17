"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  EQUIPMENT_LABELS_FR,
  EXERCISE_LIBRARY,
  MUSCLE_GROUPS,
  type Equipment,
  type LibraryExercise,
} from "@/lib/exercises/exerciseLibrary";

interface ExercisePickerModalProps {
  ownedEquipment: Equipment[];
  onSelect: (exercise: LibraryExercise) => void;
  onClose: () => void;
}

export function ExercisePickerModal({
  ownedEquipment,
  onSelect,
  onClose,
}: ExercisePickerModalProps) {
  const [search, setSearch] = useState("");
  const [muscleGroup, setMuscleGroup] = useState<string | null>(null);

  const availableLibrary = EXERCISE_LIBRARY.filter(
    (exercise) =>
      exercise.equipment === "bodyweight" ||
      ownedEquipment.includes(exercise.equipment),
  );

  const results = availableLibrary.filter((exercise) => {
    const matchesSearch = exercise.nameFr
      .toLowerCase()
      .includes(search.trim().toLowerCase());
    const matchesGroup = !muscleGroup || exercise.muscleGroup === muscleGroup;
    return matchesSearch && matchesGroup;
  });

  // Rendered via a portal straight onto <body> — SwipeNavigation wraps the
  // page in a div with an inline `transform`, which (per the CSS spec) turns
  // it into the containing block for any `fixed` descendant. Without the
  // portal, this modal's `fixed inset-0` would position itself relative to
  // that (short) transformed box instead of the actual viewport, so it
  // rendered off-screen/low on the page instead of as a fullscreen overlay.
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center">
      <div className="flex h-[88vh] w-full max-w-lg flex-col rounded-t-2xl border border-border bg-surface sm:h-[80vh] sm:rounded-2xl">
        {/* Bloc fixe (ne défile pas) : titre, recherche, filtres — pour
            laisser un maximum de hauteur réelle à la liste des résultats,
            qui elle défile dans son propre espace borné (flex-1 min-h-0). */}
        <div className="flex flex-col gap-3 p-5 pb-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Bibliothèque d&apos;exercices</h2>
            <Button variant="ghost" size="icon" onClick={onClose} aria-label="Fermer">
              ✕
            </Button>
          </div>

          {ownedEquipment.length === 0 && (
            <p className="text-xs text-muted">
              Poids du corps uniquement — configure ton{" "}
              <span className="text-foreground">matériel</span> dans
              Paramètres pour voir plus d&apos;exercices.
            </p>
          )}

          <Input
            placeholder="Rechercher un mouvement…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setMuscleGroup(null)}
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${
                muscleGroup === null
                  ? "border-accent-green text-accent-green"
                  : "border-border text-muted"
              }`}
            >
              Tous
            </button>
            {MUSCLE_GROUPS.map((group) => (
              <button
                key={group}
                type="button"
                onClick={() => setMuscleGroup(group)}
                className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${
                  muscleGroup === group
                    ? "border-accent-green text-accent-green"
                    : "border-border text-muted"
                }`}
              >
                {group}
              </button>
            ))}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">
          <div className="flex flex-col gap-2">
            {results.length === 0 && (
              <p className="py-6 text-center text-sm text-muted">
                Aucun mouvement trouvé.
              </p>
            )}
            {results.map((exercise) => (
              <button
                key={exercise.slug}
                type="button"
                onClick={() => onSelect(exercise)}
                className="flex items-center gap-3 rounded-xl border border-border bg-background p-2 text-left transition-colors hover:bg-surface-hover"
              >
                <img
                  src={exercise.gifUrl}
                  alt={exercise.nameFr}
                  className="h-16 w-16 shrink-0 rounded-lg object-cover"
                  loading="lazy"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{exercise.nameFr}</p>
                  <p className="text-xs text-accent-green">
                    {exercise.muscleGroup}
                    {exercise.equipment !== "bodyweight" &&
                      ` · ${EQUIPMENT_LABELS_FR[exercise.equipment]}`}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">{exercise.howTo}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
