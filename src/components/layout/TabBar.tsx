"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { NAV_ITEMS } from "./nav-items";

/** Untere Tab-Leiste (Mobil). */
export function TabBar({ className }: { className?: string }) {
  const path = usePathname();
  const items = NAV_ITEMS.filter((i) => i.href !== "/about");
  return (
    <nav aria-label="Hauptmenü" className={cn("glass-strong flex items-stretch justify-around rounded-[22px] px-1 py-1 lg:hidden", className)}>
      {items.map(({ href, label, icon: Icon }) => {
        const active = href === "/" ? path === "/" : path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn("flex min-h-[52px] flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl text-[10px] font-medium transition", active ? "text-neon-pink" : "text-muted")}
          >
            <Icon className={cn("h-5 w-5", active && "drop-shadow-[0_0_8px_rgb(255_62_165/0.8)]")} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
