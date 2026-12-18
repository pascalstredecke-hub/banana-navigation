"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoMark } from "@/components/ui/Logo";
import { cn } from "@/lib/cn";
import { NAV_ITEMS } from "./nav-items";

/** Seitliches Menü (Desktop). */
export function Sidebar() {
  const path = usePathname();
  return (
    <nav aria-label="Hauptmenü" className="glass-strong fixed inset-y-3 left-3 z-30 hidden w-[76px] flex-col items-center gap-2 rounded-[28px] py-4 lg:flex">
      <Link href="/" aria-label="Banana Navigation – Start" className="mb-4">
        <LogoMark className="h-11 w-11" />
      </Link>
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = href === "/" ? path === "/" : path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            title={label}
            aria-label={label}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group relative flex h-12 w-12 items-center justify-center rounded-2xl transition",
              active ? "bg-neon-pink/15 text-neon-pink shadow-[var(--shadow-neon-pink)]" : "text-muted hover:bg-white/5 hover:text-ink",
            )}
          >
            <Icon className="h-5 w-5" />
            <span className="pointer-events-none absolute left-full ml-3 whitespace-nowrap rounded-lg bg-surface px-2.5 py-1 text-xs opacity-0 shadow-lg transition group-hover:opacity-100">
              {label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
