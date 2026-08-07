"use client";

import { useRouter, usePathname } from "next/navigation";
import { useRef, useState } from "react";

// Same order as BottomNav's tabs — swipe only acts on these 4 top-level
// pages, not on detail/form routes nested under them.
const TAB_ORDER = ["/dashboard", "/templates", "/sports", "/history"];

const SWIPE_THRESHOLD_X = 60;
const SWIPE_MAX_Y = 60;
const ANIM_DURATION_MS = 180;
const EDGE_RESISTANCE = 0.3;

type Phase = "idle" | "dragging" | "animating";

export function SwipeNavigation({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const [dragX, setDragX] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");

  const index = TAB_ORDER.indexOf(pathname);

  function handleTouchStart(event: React.TouchEvent) {
    if (index === -1 || phase === "animating") return;
    const touch = event.touches[0];
    touchStart.current = { x: touch.clientX, y: touch.clientY };
    setPhase("dragging");
  }

  function handleTouchMove(event: React.TouchEvent) {
    const start = touchStart.current;
    if (!start || phase !== "dragging") return;
    const touch = event.touches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dy) > SWIPE_MAX_Y) return;

    // Rubber-band resistance past the first/last tab, so it's obvious you
    // can't go further instead of the content just not moving at all.
    const atStart = index === 0 && dx > 0;
    const atEnd = index === TAB_ORDER.length - 1 && dx < 0;
    setDragX(atStart || atEnd ? dx * EDGE_RESISTANCE : dx);
  }

  function handleTouchEnd(event: React.TouchEvent) {
    const start = touchStart.current;
    touchStart.current = null;

    if (!start || phase !== "dragging") {
      setPhase("idle");
      return;
    }

    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    const crossesThreshold =
      Math.abs(dy) <= SWIPE_MAX_Y && Math.abs(dx) >= SWIPE_THRESHOLD_X;
    const nextIndex = dx < 0 ? index + 1 : index - 1;
    const canNavigate =
      crossesThreshold && nextIndex >= 0 && nextIndex < TAB_ORDER.length;

    setPhase("animating");

    if (canNavigate) {
      const width = window.innerWidth;
      setDragX(dx < 0 ? -width : width);
      window.setTimeout(() => {
        router.push(TAB_ORDER[nextIndex]);
        // Same state update batch as the route change — snaps back to 0
        // with no transition, so the new page doesn't visibly re-slide.
        setPhase("idle");
        setDragX(0);
      }, ANIM_DURATION_MS);
    } else {
      setDragX(0);
      window.setTimeout(() => setPhase("idle"), ANIM_DURATION_MS);
    }
  }

  return (
    <div
      className="flex flex-1 flex-col"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className="flex flex-1 flex-col"
        style={{
          transform: `translateX(${dragX}px)`,
          transition:
            phase === "animating"
              ? `transform ${ANIM_DURATION_MS}ms ease-out`
              : "none",
        }}
      >
        {children}
      </div>
    </div>
  );
}
