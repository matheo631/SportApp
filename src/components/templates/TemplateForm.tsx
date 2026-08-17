"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FieldGroup, Input, Label } from "@/components/ui/Input";
import { BlockEditor } from "./BlockEditor";
import type { Equipment } from "@/lib/exercises/exerciseLibrary";
import type {
  Sport,
  TemplateBlock,
  WorkMode,
  WorkoutTemplate,
} from "@/lib/types/domain";

// Sports pour lesquels la bibliothèque d'exercices (avec GIF de démo) a du
// sens — callisthénie (poids du corps) et renforcement musculaire (matériel).
const LIBRARY_SPORTS = new Set(["Callisthénie", "Renforcement musculaire"]);

export interface DraftBlock {
  key: string;
  exercise_name: string;
  exercise_slug: string | null;
  rounds: number;
  work_mode: WorkMode;
  work_seconds: number;
  work_reps: number | null;
  rest_between_rounds_seconds: number;
  rest_after_block_seconds: number;
}

function newBlock(): DraftBlock {
  return {
    key: crypto.randomUUID(),
    exercise_name: "",
    exercise_slug: null,
    rounds: 10,
    work_mode: "duration",
    work_seconds: 40,
    work_reps: null,
    rest_between_rounds_seconds: 20,
    rest_after_block_seconds: 60,
  };
}

interface TemplateFormProps {
  sports: Sport[];
  ownedEquipment: Equipment[];
  initial?: {
    template: WorkoutTemplate;
    blocks: TemplateBlock[];
  };
}

export function TemplateForm({ sports, ownedEquipment, initial }: TemplateFormProps) {
  const router = useRouter();
  const [name, setName] = useState(initial?.template.name ?? "");
  const [description, setDescription] = useState(
    initial?.template.description ?? "",
  );
  const [sportId, setSportId] = useState(initial?.template.sport_id ?? "");
  const [blocks, setBlocks] = useState<DraftBlock[]>(() =>
    initial
      ? initial.blocks
          .sort((a, b) => a.position - b.position)
          .map((b) => ({
            key: b.id,
            exercise_name: b.exercise_name,
            exercise_slug: b.exercise_slug,
            rounds: b.rounds,
            work_mode: b.work_mode,
            work_seconds: b.work_seconds,
            work_reps: b.work_reps,
            rest_between_rounds_seconds: b.rest_between_rounds_seconds,
            rest_after_block_seconds: b.rest_after_block_seconds,
          }))
      : [newBlock()],
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const showLibraryPicker = LIBRARY_SPORTS.has(
    sports.find((sport) => sport.id === sportId)?.name ?? "",
  );

  function handleSportChange(newSportId: string) {
    setSportId(newSportId);
    const isRunning =
      sports.find((sport) => sport.id === newSportId)?.name ===
      "Course à pied";
    if (isRunning && !initial) {
      router.push("/run-gps/new");
    }
  }

  function updateBlock(key: string, patch: Partial<DraftBlock>) {
    setBlocks((prev) =>
      prev.map((b) => (b.key === key ? { ...b, ...patch } : b)),
    );
  }

  function removeBlock(key: string) {
    setBlocks((prev) => prev.filter((b) => b.key !== key));
  }

  function moveBlock(index: number, direction: -1 | 1) {
    setBlocks((prev) => {
      const next = [...prev];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("Donne un nom à la séance.");
      return;
    }
    if (blocks.length === 0) {
      setError("Ajoute au moins un bloc d'exercice.");
      return;
    }
    for (const b of blocks) {
      if (!b.exercise_name.trim()) {
        setError("Chaque bloc doit avoir un nom d'exercice.");
        return;
      }
      if (b.rounds < 1) {
        setError("Le nombre de rounds doit être supérieur à 0.");
        return;
      }
      if (b.work_mode === "duration" && b.work_seconds < 1) {
        setError("Le temps de travail doit être supérieur à 0.");
        return;
      }
      if (b.work_mode === "reps" && (b.work_reps ?? 0) < 1) {
        setError("Le nombre de répétitions doit être supérieur à 0.");
        return;
      }
    }

    setSaving(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setSaving(false);
      setError("Session expirée, reconnecte-toi.");
      return;
    }

    let templateId = initial?.template.id;

    if (templateId) {
      const { error: updateError } = await supabase
        .from("workout_templates")
        .update({
          name: name.trim(),
          description: description.trim() || null,
          sport_id: sportId || null,
        })
        .eq("id", templateId);
      if (updateError) {
        setSaving(false);
        setError(updateError.message);
        return;
      }
      const { error: deleteError } = await supabase
        .from("template_blocks")
        .delete()
        .eq("template_id", templateId);
      if (deleteError) {
        setSaving(false);
        setError(deleteError.message);
        return;
      }
    } else {
      const { data: inserted, error: insertError } = await supabase
        .from("workout_templates")
        .insert({
          user_id: user.id,
          name: name.trim(),
          description: description.trim() || null,
          sport_id: sportId || null,
        })
        .select("id")
        .single();
      if (insertError || !inserted) {
        setSaving(false);
        setError(insertError?.message ?? "Erreur lors de la création.");
        return;
      }
      templateId = inserted.id;
    }

    const blocksToInsert = blocks.map((b, index) => ({
      template_id: templateId,
      position: index,
      exercise_name: b.exercise_name.trim(),
      exercise_slug: b.exercise_slug,
      rounds: b.rounds,
      work_mode: b.work_mode,
      work_seconds: b.work_mode === "duration" ? b.work_seconds : 1,
      work_reps: b.work_mode === "reps" ? b.work_reps : null,
      rest_between_rounds_seconds: b.rest_between_rounds_seconds,
      rest_after_block_seconds: b.rest_after_block_seconds,
    }));

    const { error: blocksError } = await supabase
      .from("template_blocks")
      .insert(blocksToInsert);

    setSaving(false);
    if (blocksError) {
      setError(blocksError.message);
      return;
    }

    router.push(`/templates/${templateId}`);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <Card className="flex flex-col gap-4">
        <FieldGroup>
          <Label htmlFor="name">Nom de la séance</Label>
          <Input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex : Corde à sauter Tabata"
            required
          />
        </FieldGroup>
        <FieldGroup>
          <Label htmlFor="description">Description (optionnel)</Label>
          <Input
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </FieldGroup>
        <FieldGroup>
          <Label htmlFor="sport">Sport</Label>
          <select
            id="sport"
            value={sportId}
            onChange={(e) => handleSportChange(e.target.value)}
            className="h-11 w-full rounded-lg border border-border bg-surface px-3.5 text-sm text-foreground outline-none focus:border-accent-green"
          >
            <option value="">—</option>
            {sports.map((sport) => (
              <option key={sport.id} value={sport.id}>
                {sport.name}
              </option>
            ))}
          </select>
        </FieldGroup>
      </Card>

      <div className="flex flex-col gap-3">
        {blocks.map((block, index) => (
          <BlockEditor
            key={block.key}
            block={block}
            index={index}
            total={blocks.length}
            showLibraryPicker={showLibraryPicker}
            ownedEquipment={ownedEquipment}
            onChange={(patch) => updateBlock(block.key, patch)}
            onRemove={() => removeBlock(block.key)}
            onMoveUp={() => moveBlock(index, -1)}
            onMoveDown={() => moveBlock(index, 1)}
          />
        ))}
        <Button
          type="button"
          variant="secondary"
          onClick={() => setBlocks((prev) => [...prev, newBlock()])}
        >
          + Ajouter un bloc
        </Button>
      </div>

      {error && <p className="text-sm text-danger">{error}</p>}

      <Button type="submit" size="lg" disabled={saving}>
        {saving ? "Enregistrement…" : "Enregistrer la séance"}
      </Button>
    </form>
  );
}
