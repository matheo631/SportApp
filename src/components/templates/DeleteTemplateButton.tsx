"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";

export function DeleteTemplateButton({ templateId }: { templateId: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    setLoading(true);
    const supabase = createClient();
    await supabase.from("workout_templates").delete().eq("id", templateId);
    router.push("/templates");
    router.refresh();
  }

  if (confirming) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted">Supprimer définitivement ?</span>
        <Button variant="danger" onClick={handleDelete} disabled={loading}>
          Confirmer
        </Button>
        <Button
          variant="ghost"
          onClick={() => setConfirming(false)}
          disabled={loading}
        >
          Annuler
        </Button>
      </div>
    );
  }

  return (
    <Button variant="ghost" className="text-danger" onClick={() => setConfirming(true)}>
      Supprimer
    </Button>
  );
}
