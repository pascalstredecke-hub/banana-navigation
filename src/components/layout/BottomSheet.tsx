"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/cn";

/**
 * Unteres Bedienpanel (Mobil). Meldet seine Höhe als CSS-Variable --map-bottom-inset,
 * damit Mapbox-Attribution und Karten-Padding darüber bleiben.
 */
export function BottomSheet({ children, footer, className }: { children: ReactNode; footer?: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const ro = new ResizeObserver(() => root.style.setProperty("--map-bottom-inset", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.removeProperty("--map-bottom-inset");
    };
  }, []);

  return (
    <motion.div
      ref={ref}
      initial={{ y: 80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 220, damping: 26 }}
      className={cn("glass-strong pointer-events-auto rounded-t-[28px] px-4 pt-2", className)}
      style={{ paddingBottom: "calc(var(--safe-bottom) + 10px)" }}
    >
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        aria-label={collapsed ? "Panel ausklappen" : "Panel einklappen"}
        aria-expanded={!collapsed}
        className="mx-auto mb-2 flex h-6 w-full items-center justify-center"
      >
        <span className="h-1.5 w-12 rounded-full bg-white/25" />
      </button>
      <div className={cn("scrollbar-none overflow-y-auto transition-[max-height] duration-300", collapsed ? "max-h-0" : "max-h-[52dvh]")}>{children}</div>
      {footer && <div className="pt-3">{footer}</div>}
    </motion.div>
  );
}
