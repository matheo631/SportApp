"use client";

import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FieldGroup, Input, Label } from "@/components/ui/Input";

function traduireErreur(message: string): string {
  if (message.includes("Password should be at least")) {
    return "Le mot de passe doit faire au moins 6 caractères.";
  }
  if (message.includes("New password should be different")) {
    return "Le nouveau mot de passe doit être différent de l'ancien.";
  }
  return message;
}

export function ChangePasswordCard() {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(false);

    if (newPassword !== confirmPassword) {
      setError("Les deux mots de passe ne correspondent pas.");
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { error: updateError } = await supabase.auth.updateUser({
      password: newPassword,
    });
    setLoading(false);

    if (updateError) {
      setError(traduireErreur(updateError.message));
      return;
    }

    setNewPassword("");
    setConfirmPassword("");
    setSuccess(true);
  }

  return (
    <Card>
      <p className="text-sm font-semibold">Changer le mot de passe</p>
      <form onSubmit={handleSubmit} className="mt-3 flex flex-col gap-3">
        <FieldGroup>
          <Label htmlFor="new-password">Nouveau mot de passe</Label>
          <Input
            id="new-password"
            type="password"
            autoComplete="new-password"
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </FieldGroup>
        <FieldGroup>
          <Label htmlFor="confirm-password">Confirmer le mot de passe</Label>
          <Input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            required
            minLength={6}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </FieldGroup>

        {error && <p className="text-sm text-danger">{error}</p>}
        {success && (
          <p className="text-sm text-accent-green">
            Mot de passe mis à jour.
          </p>
        )}

        <Button type="submit" disabled={loading} className="mt-1">
          {loading ? "…" : "Mettre à jour"}
        </Button>
      </form>
    </Card>
  );
}
