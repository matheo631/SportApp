"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { persistRun } from "@/lib/running/persistRun";
import { computeRunStats } from "@/lib/running/computeRunStats";
import { haversineDistanceMeters, type GeoPoint } from "@/lib/running/geo";
import { formatDistance, formatPace, formatSeconds } from "@/lib/utils/formatTime";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

const RunMap = dynamic(() => import("./RunMap").then((m) => m.RunMap), {
  ssr: false,
  loading: () => (
    <div className="flex h-56 items-center justify-center rounded-2xl border border-border bg-surface text-sm text-muted">
      Chargement de la carte…
    </div>
  ),
});

const MIN_POINT_DISTANCE_METERS = 3;

type TrackerStatus = "idle" | "tracking";

interface RunTrackerProps {
  sportId: string | null;
}

function geoErrorMessage(error: GeolocationPositionError): string {
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return "Permission de localisation refusée. Autorise l'accès à la position dans les réglages de ton navigateur pour suivre ta sortie.";
    case error.POSITION_UNAVAILABLE:
      return "Position indisponible. Vérifie que le GPS est activé.";
    case error.TIMEOUT:
      return "Délai dépassé pour obtenir ta position. Réessaie en extérieur, loin des bâtiments.";
    default:
      return "Impossible d'accéder à la position.";
  }
}

export function RunTracker({ sportId }: RunTrackerProps) {
  const router = useRouter();
  const [status, setStatus] = useState<TrackerStatus>("idle");
  const [points, setPoints] = useState<GeoPoint[]>([]);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmingQuit, setConfirmingQuit] = useState(false);
  const [saving, setSaving] = useState(false);

  const watchIdRef = useRef<number | null>(null);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const startedAtRef = useRef<Date | null>(null);
  const lastAcceptedRef = useRef<GeoPoint | null>(null);
  const savedRef = useRef(false);

  const requestWakeLock = useCallback(async () => {
    try {
      if ("wakeLock" in navigator) {
        wakeLockRef.current = await navigator.wakeLock.request("screen");
      }
    } catch {
      // Nice-to-have; ignore if unsupported/denied.
    }
  }, []);

  const releaseWakeLock = useCallback(() => {
    wakeLockRef.current?.release().catch(() => {});
    wakeLockRef.current = null;
  }, []);

  useEffect(() => releaseWakeLock, [releaseWakeLock]);

  useEffect(() => {
    if (status !== "tracking") return;
    const intervalId = setInterval(() => {
      if (startedAtRef.current) {
        setElapsedSeconds(
          Math.round((Date.now() - startedAtRef.current.getTime()) / 1000),
        );
      }
    }, 1000);
    return () => clearInterval(intervalId);
  }, [status]);

  const stopWatching = useCallback(() => {
    if (watchIdRef.current != null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    releaseWakeLock();
  }, [releaseWakeLock]);

  useEffect(() => stopWatching, [stopWatching]);

  function handleStart() {
    if (!("geolocation" in navigator)) {
      setErrorMessage("La géolocalisation n'est pas disponible sur cet appareil.");
      return;
    }
    setErrorMessage(null);
    setPoints([]);
    lastAcceptedRef.current = null;
    savedRef.current = false;
    startedAtRef.current = new Date();
    setElapsedSeconds(0);
    setStatus("tracking");
    void requestWakeLock();

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const point: GeoPoint = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          alt: position.coords.altitude,
          t: position.timestamp,
        };
        const last = lastAcceptedRef.current;
        if (
          last &&
          haversineDistanceMeters(last, point) < MIN_POINT_DISTANCE_METERS
        ) {
          return;
        }
        lastAcceptedRef.current = point;
        setPoints((prev) => [...prev, point]);
      },
      (error) => {
        setErrorMessage(geoErrorMessage(error));
        if (lastAcceptedRef.current == null) {
          stopWatching();
          setStatus("idle");
        }
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 },
    );
  }

  async function finishAndSave(finalStatus: "completed" | "abandoned") {
    if (savedRef.current) return;
    savedRef.current = true;
    stopWatching();
    setStatus("idle");
    setSaving(true);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user || !startedAtRef.current || points.length < 2) {
      router.push("/run-gps");
      return;
    }

    const runId = await persistRun({
      supabase,
      userId: user.id,
      sportId,
      startedAt: startedAtRef.current,
      points,
      status: finalStatus,
    });

    router.push(runId ? `/run-gps/${runId}` : "/run-gps");
  }

  const stats = computeRunStats(points);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-lg font-bold tracking-tight">Course à pied (GPS)</h1>

      {errorMessage && (
        <Card className="border-danger/40 bg-danger/10">
          <p className="text-sm text-danger">{errorMessage}</p>
        </Card>
      )}

      {status === "idle" && !saving && (
        <Card className="flex flex-col items-center gap-4 py-10 text-center">
          <p className="text-sm text-muted">
            Le suivi GPS ne fonctionne que téléphone allumé, écran actif —
            garde l&apos;appli ouverte pendant ta sortie.
          </p>
          <Button size="lg" onClick={handleStart}>
            Démarrer la course
          </Button>
        </Card>
      )}

      {status === "tracking" && (
        <>
          <RunMap points={points} live className="h-56" />

          <Card>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <p className="text-xs uppercase tracking-wide text-muted">
                  Distance
                </p>
                <p className="mt-1 text-xl font-bold text-accent-green">
                  {formatDistance(stats.distanceMeters)}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-muted">
                  Durée
                </p>
                <p className="mt-1 text-xl font-bold text-accent-green">
                  {formatSeconds(elapsedSeconds)}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-muted">
                  Allure
                </p>
                <p className="mt-1 text-xl font-bold text-accent-green">
                  {formatPace(stats.avgPaceSecondsPerKm)}
                </p>
              </div>
            </div>
          </Card>

          <div className="flex flex-col gap-3">
            <Button size="lg" onClick={() => void finishAndSave("completed")}>
              Terminer
            </Button>
            {confirmingQuit ? (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="text-sm text-muted">Annuler cette sortie ?</span>
                <Button
                  variant="danger"
                  onClick={() => void finishAndSave("abandoned")}
                >
                  Confirmer
                </Button>
                <Button variant="ghost" onClick={() => setConfirmingQuit(false)}>
                  Continuer la sortie
                </Button>
              </div>
            ) : (
              <Button
                variant="ghost"
                className="text-danger"
                onClick={() => setConfirmingQuit(true)}
              >
                Annuler
              </Button>
            )}
          </div>
        </>
      )}

      {saving && (
        <p className="text-center text-sm text-muted">Enregistrement…</p>
      )}
    </div>
  );
}
