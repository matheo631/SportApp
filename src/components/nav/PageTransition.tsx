"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";

// Same order as BottomNav/SwipeNavigation — used to tell whether a
// navigation between two tabs moves "forward" or "backward" through them.
const TAB_ORDER = ["/dashboard", "/templates", "/sports", "/history"];

export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [renderedPath, setRenderedPath] = useState(pathname);
  const [prevIndex, setPrevIndex] = useState(() => TAB_ORDER.indexOf(pathname));
  const [direction, setDirection] = useState<"forward" | "backward">(
    "forward",
  );

  // Render-phase state update (no refs — refs can't be read/written during
  // render): derives the slide direction the moment the pathname changes,
  // before this content ever paints. React re-renders immediately with the
  // new state instead of committing the stale output — see React docs on
  // adjusting state during render for why this conditional pattern is safe.
  if (pathname !== renderedPath) {
    const nextIndex = TAB_ORDER.indexOf(pathname);
    const goingBackward =
      prevIndex !== -1 && nextIndex !== -1 && nextIndex < prevIndex;
    setDirection(goingBackward ? "backward" : "forward");
    setRenderedPath(pathname);
    setPrevIndex(nextIndex);
  }

  return (
    <div
      key={pathname}
      className={
        direction === "backward" ? "page-slide-in-left" : "page-slide-in-right"
      }
    >
      {children}
    </div>
  );
}
