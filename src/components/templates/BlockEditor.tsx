"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { FieldGroup, Input, Label } from "@/components/ui/Input";
import { ExercisePickerModal } from "@/components/exercises/ExercisePickerModal";
import { findLibraryExercise } from "@/lib/exercises/exerciseLibrary";
import type { Equipment } from "@/lib/exercises/exerciseLibrary";
import type { DraftBlock } from "./TemplateForm";

interface BlockEditorProps {
  block: DraftBlock;
  index: number;
  total: number;
  showLibraryPicker: boolean;
  ownedEquipment: Equipment[];
  onChange: (patch: Partial<DraftBlock>) => void;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

export function BlockEditor({
  block,
  index,
  total,
  showLibraryPicker,
  ownedEquipment,
  onChange,
  onRemove,
  onMoveUp,
  onMoveDown,
}: BlockEditorProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const libraryExercise = block.exercise_slug
    ? findLibraryExercise(block.exercise_slug)
    : null;

  return (
    <div className="rounded-xl border border-border bg-background p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-accent-orange">
          Bloc {index + 1}
        </span>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={index === 0}
            onClick={onMoveUp}
            aria-label="Monter"
          >
            ↑
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={index === total - 1}
            onClick={onMoveDown}
            aria-label="Descendre"
          >
            ↓
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onRemove}
            aria-label="Supprimer le bloc"
            className="text-danger"
          >
            ✕
          </Button>
        </div>
      </div>

      <FieldGroup>
        <Label htmlFor={`exercise-${block.key}`}>Exercice</Label>
        <div className="flex items-center gap-2">
          {libraryExercise && (
            <img
              src={libraryExercise.gifUrl}
              alt=""
              className="h-16 w-16 shrink-0 rounded-lg object-cover"
            />
          )}
          <Input
            id={`exercise-${block.key}`}
            value={block.exercise_name}
            onChange={(e) =>
              onChange({ exercise_name: e.target.value, exercise_slug: null })
            }
            placeholder="Ex : Corde à sauter"
            required
          />
        </div>
        {libraryExercise && (
          <p className="text-xs text-muted">{libraryExercise.howTo}</p>
        )}
        {showLibraryPicker && (
          <Button
            type="button"
            variant="ghost"
            className="self-start px-0 text-accent-green"
            onClick={() => setPickerOpen(true)}
          >
            Choisir un mouvement
          </Button>
        )}
      </FieldGroup>

      {pickerOpen && (
        <ExercisePickerModal
          ownedEquipment={ownedEquipment}
          onClose={() => setPickerOpen(false)}
          onSelect={(exercise) => {
            onChange({ exercise_name: exercise.nameFr, exercise_slug: exercise.slug });
            setPickerOpen(false);
          }}
        />
      )}

      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <FieldGroup>
          <Label htmlFor={`rounds-${block.key}`}>Rounds</Label>
          <Input
            id={`rounds-${block.key}`}
            type="number"
            min={1}
            value={block.rounds}
            onChange={(e) => onChange({ rounds: Number(e.target.value) })}
            required
          />
        </FieldGroup>
        <FieldGroup>
          <Label htmlFor={`work-${block.key}`}>
            {block.work_mode === "reps" ? "Répétitions" : "Travail (s)"}
          </Label>
          <div className="flex w-full overflow-hidden rounded-md border border-border text-[10px]">
            <button
              type="button"
              onClick={() => onChange({ work_mode: "duration" })}
              className={`flex-1 py-0.5 font-medium ${block.work_mode === "duration" ? "bg-accent-green text-[#04140a]" : "text-muted"}`}
            >
              Temps
            </button>
            <button
              type="button"
              onClick={() => onChange({ work_mode: "reps" })}
              className={`flex-1 py-0.5 font-medium ${block.work_mode === "reps" ? "bg-accent-green text-[#04140a]" : "text-muted"}`}
            >
              Reps
            </button>
          </div>
          {block.work_mode === "reps" ? (
            <Input
              id={`work-${block.key}`}
              type="number"
              min={1}
              value={block.work_reps ?? ""}
              onChange={(e) => onChange({ work_reps: Number(e.target.value) })}
              required
            />
          ) : (
            <Input
              id={`work-${block.key}`}
              type="number"
              min={1}
              value={block.work_seconds}
              onChange={(e) => onChange({ work_seconds: Number(e.target.value) })}
              required
            />
          )}
        </FieldGroup>
        <FieldGroup>
          <Label htmlFor={`rest-round-${block.key}`}>Repos/round (s)</Label>
          <Input
            id={`rest-round-${block.key}`}
            type="number"
            min={0}
            value={block.rest_between_rounds_seconds}
            onChange={(e) =>
              onChange({ rest_between_rounds_seconds: Number(e.target.value) })
            }
            required
          />
        </FieldGroup>
        <FieldGroup>
          <Label htmlFor={`rest-block-${block.key}`}>Repos fin bloc (s)</Label>
          <Input
            id={`rest-block-${block.key}`}
            type="number"
            min={0}
            value={block.rest_after_block_seconds}
            onChange={(e) =>
              onChange({ rest_after_block_seconds: Number(e.target.value) })
            }
            required
          />
        </FieldGroup>
      </div>
    </div>
  );
}
