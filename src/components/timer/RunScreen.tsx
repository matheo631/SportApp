"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTimerEngine } from "@/hooks/useTimerEngine";
import { usePreference } from "@/hooks/usePreference";
import {
  audioPreference,
  vibrationPreference,
  voicePreference,
} from "@/lib/preferences";
import { createClient } from "@/lib/supabase/client";
import { persistSession } from "@/lib/sessions/persistSession";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PhaseDisplay } from "./PhaseDisplay";
import { ProgressBar } from "./ProgressBar";
import { formatDurationLong } from "@/lib/utils/formatTime";
import { totalPlannedSeconds } from "@/lib/timer/buildTimeline";
import type { Phase } from "@/lib/timer/types";
import type { TemplateBlock } from "@/lib/types/domain";

interface RunScreenProps {
  templateId: string;
  templateName: string;
  sportId: string | null;
  blocks: TemplateBlock[];
  timeline: Phase[];
}

export function RunScreen({
  templateId,
  templateName,
  sportId,
  blocks,
  timeline,
}: RunScreenProps) {
  const router = useRouter();
  const { snapshot, start, pause, resume, skip, abandon } =
    useTimerEngine(timeline);
  const { enabled: audioOn, toggle: toggleAudio } = usePreference(audioPreference);
  const { enabled: vibrationOn, toggle: toggleVibration } =
    usePreference(vibrationPreference);
  const { enabled: voiceOn, toggle: toggleVoice } = usePreference(voicePreference);
  const startedAtRef = useRef<Date | null>(null);
  const savedRef = useRef(false);
  const [confirmingQuit, setConfirmingQuit] = useState(false);
  const [saving, setSaving] = useState(false);

  async function finishAndSave(status: "completed" | "abandoned") {
    if (savedRef.current) return;
    if (!startedAtRef.current) {
      router.push(`/templates/${templateId}`);
      return;
    }
    savedRef.current = true;
    setSaving(true);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push(`/templates/${templateId}`);
      return;
    }

    const sessionId = await persistSession({
      supabase,
      userId: user.id,
      templateId,
      templateName,
      sportId,
      blocks,
      timeline,
      snapshot,
      startedAt: startedAtRef.current,
      status,
    });

    router.push(sessionId ? `/history/${sessionId}` : `/templates/${templateId}`);
  }

  useEffect(() => {
    if (snapshot.status === "completed") {
      void finishAndSave("completed");
    }
    // finishAndSave intentionally omitted: it's stable enough for this
    // one-shot completion trigger and re-running it would be a no-op anyway.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot.status]);

  function handleStart() {
    startedAtRef.current = new Date();
    start();
  }

  function handleQuitConfirm() {
    abandon();
    void finishAndSave("abandoned");
  }

  const plannedSeconds = totalPlannedSeconds(timeline);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h1 className="text-lg font-bold tracking-tight">{templateName}</h1>
        <div className="flex flex-wrap gap-x-3 gap-y-1">
          <button
            onClick={toggleAudio}
            className="text-xs font-medium text-muted hover:text-foreground"
          >
            Son : {audioOn ? "activé" : "coupé"}
          </button>
          <button
            onClick={toggleVibration}
            className="text-xs font-medium text-muted hover:text-foreground"
          >
            Vibration : {vibrationOn ? "activée" : "coupée"}
          </button>
          <button
            onClick={toggleVoice}
            className="text-xs font-medium text-muted hover:text-foreground"
          >
            Voix : {voiceOn ? "activée" : "coupée"}
          </button>
        </div>
      </div>

      {snapshot.status === "idle" && (
        <Card className="flex flex-col items-center gap-4 py-10 text-center">
          <p className="text-sm text-muted">
            {blocks.length} bloc{blocks.length > 1 ? "s" : ""} · durée
            estimée {formatDurationLong(plannedSeconds)}
          </p>
          <Button size="lg" onClick={handleStart}>
            Démarrer
          </Button>
        </Card>
      )}

      {snapshot.status !== "idle" && (
        <>
          <Card>
            <PhaseDisplay snapshot={snapshot} blocks={blocks} />
            <ProgressBar
              ratio={snapshot.totalPlannedMs > 0
                ? snapshot.totalElapsedMs / snapshot.totalPlannedMs
                : 0}
            />
          </Card>

          {(snapshot.status === "running" || snapshot.status === "paused") && (
            <div className="flex flex-col gap-3">
              <div className="flex gap-3">
                {snapshot.status === "running" ? (
                  <Button variant="secondary" size="lg" className="flex-1" onClick={pause}>
                    Pause
                  </Button>
                ) : (
                  <Button size="lg" className="flex-1" onClick={resume}>
                    Reprendre
                  </Button>
                )}
                <Button
                  variant={snapshot.currentPhase?.mode === "reps" ? "primary" : "secondary"}
                  size="lg"
                  className="flex-1"
                  onClick={skip}
                >
                  {snapshot.currentPhase?.mode === "reps" ? "Terminé ✓" : "Passer"}
                </Button>
              </div>

              {confirmingQuit ? (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <span className="text-sm text-muted">Abandonner la séance ?</span>
                  <Button variant="danger" onClick={handleQuitConfirm} disabled={saving}>
                    Confirmer
                  </Button>
                  <Button variant="ghost" onClick={() => setConfirmingQuit(false)}>
                    Annuler
                  </Button>
                </div>
              ) : (
                <Button
                  variant="ghost"
                  className="text-danger"
                  onClick={() => setConfirmingQuit(true)}
                >
                  Quitter
                </Button>
              )}
            </div>
          )}

          {saving && (
            <p className="text-center text-sm text-muted">Enregistrement…</p>
          )}
        </>
      )}
    </div>
  );
}
