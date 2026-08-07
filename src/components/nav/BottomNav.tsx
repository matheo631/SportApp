"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/dashboard", label: "Accueil" },
  { href: "/templates", label: "Séances" },
  { href: "/sports", label: "Sports" },
  { href: "/history", label: "Historique" },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="sticky bottom-0 z-10 border-t border-border bg-surface/95 backdrop-blur">
      <ul className="mx-auto flex max-w-3xl">
        {ITEMS.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                className="flex flex-col items-center gap-1 py-3 text-xs font-medium"
              >
                <span
                  className={`h-1.5 rounded-full transition-all duration-200 ${active ? "w-5 bg-accent-green" : "w-1.5 bg-border"}`}
                />
                <span className={active ? "text-foreground" : "text-muted"}>
                  {item.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
