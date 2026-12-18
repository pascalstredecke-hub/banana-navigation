import type { ManeuverIcon } from "@/features/navigation/core/instructions";

/** Manöver-Piktogramme (eigene SVG-Pfade, 48×48). */
const PATHS: Record<ManeuverIcon, string> = {
  straight: "M24 42V8 M14 18 24 8l10 10",
  right: "M16 42V24a6 6 0 0 1 6-6h18 M32 10l8 8-8 8",
  "slight-right": "M18 42V28l16-16 M24 10h12v12",
  "sharp-right": "M16 8v22a6 6 0 0 0 10 4l14-12 M28 20h12v12",
  left: "M32 42V24a6 6 0 0 0-6-6H8 M16 10l-8 8 8 8",
  "slight-left": "M30 42V28L14 12 M24 10H12v12",
  "sharp-left": "M32 8v22a6 6 0 0 1-10 4L8 22 M20 20H8v12",
  uturn: "M32 42V18a8 8 0 0 0-16 0v14 M8 26l8 8 8-8",
  roundabout: "M24 42V30 M24 30a8 8 0 1 1 6-13 M30 9v8h-8",
  merge: "M24 42V22L12 8 M24 22 36 8 M30 8h6v6",
  "fork-left": "M24 42V26L12 12 M24 26l12-14 M10 20v-8h8",
  "fork-right": "M24 42V26L12 12 M24 26l12-14 M38 20v-8h-8",
  arrive: "M24 6c-7 0-12 5-12 12 0 9 12 22 12 22s12-13 12-22c0-7-5-12-12-12z M24 22a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  depart: "M24 42V8 M14 18 24 8l10 10",
};

export function ManeuverArrow({ icon, className = "h-14 w-14" }: { icon: ManeuverIcon; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" stroke="currentColor" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[icon]} />
    </svg>
  );
}
