"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EQUIPMENT_LABELS_FR, type Equipment } from "@/lib/exercises/exerciseLibrary";

const SELECTABLE_EQUIPMENT = (
  Object.keys(EQUIPMENT_LABELS_FR) as Equipment[]
).filter((eq) => eq !== "bodyweight");

export function EquipmentCard() {
  const [owned, setOwned] = useState<Set<Equipment>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from("user_equipment_settings")
        .select("owned_equipment")
        .eq("user_id", user.id)
        .maybeSingle();
      if (!cancelled) {
        setOwned(new Set((data?.owned_equipment as Equipment[] | undefined) ?? []));
        setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  function toggle(equipment: Equipment) {
    setSaved(false);
    setOwned((prev) => {
      const next = new Set(prev);
      if (next.has(equipment)) next.delete(equipment);
      else next.add(equipment);
      return next;
    });
  }

  async function handleSave() {
    setSaving(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setSaving(false);
      return;
    }
    await supabase.from("user_equipment_settings").upsert({
      user_id: user.id,
      owned_equipment: [...owned],
      updated_at: new Date().toISOString(),
    });
    setSaving(false);
    setSaved(true);
  }

  if (loading) {
    return (
      <Card>
        <p className="text-sm text-muted">Chargement…</p>
      </Card>
    );
  }

  return (
    <Card>
      <p className="text-sm font-semibold">Mon matériel</p>
      <p className="mt-1 text-xs text-muted">
        La bibliothèque d&apos;exercices (Callisthénie, Renforcement
        musculaire) ne proposera que les mouvements au poids du corps et ceux
        utilisant le matériel coché ci-dessous.
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        {SELECTABLE_EQUIPMENT.map((equipment) => {
          const checked = owned.has(equipment);
          return (
            <button
              key={equipment}
              type="button"
              onClick={() => toggle(equipment)}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
                checked
                  ? "border-accent-green bg-accent-green/10 text-accent-green"
                  : "border-border text-muted"
              }`}
            >
              {EQUIPMENT_LABELS_FR[equipment]}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex items-center gap-3">
        <Button onClick={handleSave} disabled={saving}>
          {saving ? "…" : "Enregistrer"}
        </Button>
        {saved && <span className="text-xs text-accent-green">Enregistré.</span>}
      </div>
    </Card>
  );
}
