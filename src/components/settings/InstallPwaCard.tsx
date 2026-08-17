"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

type Platform = "standalone" | "ios" | "installable" | "other";

// Read once at mount time (lazy initializer, not an effect) — these checks
// are synchronous and don't need to react to anything changing later.
function detectInitialPlatform(): Platform {
  if (typeof window === "undefined") return "other";

  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    // iOS Safari exposes this non-standard property instead of display-mode.
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (isStandalone) return "standalone";

  if (/iphone|ipad|ipod/i.test(window.navigator.userAgent)) return "ios";

  return "other";
}

export function InstallPwaCard() {
  const [platform, setPlatform] = useState<Platform>(detectInitialPlatform);
  const [installEvent, setInstallEvent] =
    useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    if (platform !== "other") return;

    function handleBeforeInstallPrompt(event: Event) {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
      setPlatform("installable");
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    return () =>
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt,
      );
    // Only meant to run once on mount, using the initial value of `platform`
    // (still "other" at that point) — re-subscribing on every platform
    // change would be pointless churn.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (platform === "standalone") {
    return (
      <Card>
        <p className="text-sm font-semibold text-accent-green">
          ✓ Application déjà installée
        </p>
        <p className="mt-1 text-xs text-muted">
          Tu utilises SportApp en plein écran, sans barre d&apos;adresse.
        </p>
      </Card>
    );
  }

  if (platform === "ios") {
    return (
      <Card>
        <p className="text-sm font-semibold">
          Installer sur l&apos;écran d&apos;accueil
        </p>
        <ol className="mt-3 flex flex-col gap-2 text-sm text-muted">
          <li>
            1. Appuie sur le bouton{" "}
            <span className="inline-flex items-center gap-1 text-foreground">
              Partager
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M12 3v13M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>{" "}
            en bas de Safari.
          </li>
          <li>2. Choisis « Sur l&apos;écran d&apos;accueil ».</li>
          <li>3. Confirme avec « Ajouter ».</li>
        </ol>
        <p className="mt-3 text-xs text-muted">
          L&apos;icône SportApp apparaît alors sur ton écran d&apos;accueil, et
          l&apos;app s&apos;ouvre en plein écran quand tu la relances depuis
          celle-ci.
        </p>
      </Card>
    );
  }

  if (platform === "installable" && installEvent) {
    return (
      <Card>
        <p className="text-sm font-semibold">
          Installer sur l&apos;écran d&apos;accueil
        </p>
        <p className="mt-1 text-xs text-muted">
          Installe SportApp pour l&apos;ouvrir en plein écran, sans navigateur.
        </p>
        <Button
          className="mt-3"
          onClick={async () => {
            await installEvent.prompt();
            setInstallEvent(null);
          }}
        >
          Installer
        </Button>
      </Card>
    );
  }

  return (
    <Card>
      <p className="text-sm font-semibold">
        Installer sur l&apos;écran d&apos;accueil
      </p>
      <p className="mt-1 text-xs text-muted">
        Depuis le menu de ton navigateur, cherche une option « Ajouter à
        l&apos;écran d&apos;accueil » ou « Installer l&apos;application ».
      </p>
    </Card>
  );
}
