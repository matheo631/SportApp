"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { computeProgression, type ProgressedBlock } from "@/lib/suggestions/computeProgression";
import type { TemplateBlock } from "@/lib/types/domain";

const QUICK_PERCENTS = [5, 10];

export function ProgressionSuggestion({ blocks }: { blocks: TemplateBlock[] }) {
  const router = useRouter();
  const [preview, setPreview] = useState<ProgressedBlock[] | null>(null);
  const [customOpen, setCustomOpen] = useState(false);
  const [customPercent, setCustomPercent] = useState("15");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function showPreview(percent: number) {
    setError(null);
    setPreview(computeProgression(blocks, percent));
  }

  function cancel() {
    setPreview(null);
    setCustomOpen(false);
  }

  async function confirm() {
    if (!preview) return;
    setSaving(true);
    setError(null);
    const supabase = createClient();

    for (const block of preview) {
      const { error: updateError } = await supabase
        .from("template_blocks")
        .update(
          block.work_mode === "reps"
            ? { work_reps: block.newValue }
            : { work_seconds: block.newValue },
        )
        .eq("id", block.id);
      if (updateError) {
        setSaving(false);
        setError(updateError.message);
        return;
      }
    }

    setSaving(false);
    setPreview(null);
    router.refresh();
  }

  return (
    <Card>
      <p className="text-sm font-semibold">Prêt à passer un cran plus haut ?</p>
      <p className="mt-1 text-xs text-muted">
        Augmente le temps de travail de chaque bloc pour ta prochaine séance.
      </p>

      {preview ? (
        <div className="mt-4 flex flex-col gap-3">
          <ul className="flex flex-col gap-1.5">
            {preview.map((block) => {
              const unit = block.work_mode === "reps" ? "reps" : "s";
              return (
                <li key={block.id} className="text-sm text-foreground">
                  {block.exercise_name} :{" "}
                  <span className="text-muted">
                    {block.previousValue}
                    {unit}
                  </span>{" "}
                  <span className="text-accent-green">
                    → {block.newValue}
                    {unit}
                  </span>
                </li>
              );
            })}
          </ul>
          {error && <p className="text-sm text-danger">{error}</p>}
          <div className="flex gap-2">
            <Button onClick={confirm} disabled={saving}>
              {saving ? "…" : "Confirmer"}
            </Button>
            <Button variant="ghost" onClick={cancel} disabled={saving}>
              Annuler
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {QUICK_PERCENTS.map((percent) => (
            <Button
              key={percent}
              variant="secondary"
              onClick={() => showPreview(percent)}
            >
              +{percent}%
            </Button>
          ))}
          {customOpen ? (
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min={1}
                value={customPercent}
                onChange={(e) => setCustomPercent(e.target.value)}
                className="h-11 w-20"
              />
              <span className="text-sm text-muted">%</span>
              <Button
                variant="secondary"
                onClick={() => showPreview(Number(customPercent) || 0)}
              >
                Appliquer
              </Button>
            </div>
          ) : (
            <Button variant="ghost" onClick={() => setCustomOpen(true)}>
              Personnalisé
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}
