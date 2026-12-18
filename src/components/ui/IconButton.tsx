"use client";
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  children: ReactNode;
  active?: boolean;
  size?: "md" | "lg";
}

/** Runder Glas-Button mit großer Touch-Fläche (min. 48 px). */
export const IconButton = forwardRef<HTMLButtonElement, Props>(function IconButton(
  { label, children, active, size = "md", className, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "glass flex items-center justify-center rounded-full text-ink transition active:scale-95",
        "hover:border-white/20 focus-visible:outline-2 focus-visible:outline-neon-cyan",
        size === "lg" ? "h-14 w-14" : "h-12 w-12",
        active && "text-neon-cyan shadow-[var(--shadow-neon-cyan)]",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
});
