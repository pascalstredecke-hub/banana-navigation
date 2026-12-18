import { cn } from "@/lib/cn";

/** Eigenes Banana-Navigation-Logo (Bananen-Bogen + Navigationspfeil). Keine Fremdmarken. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("h-10 w-10", className)} aria-hidden="true">
      <defs>
        <linearGradient id="lg-banana" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FF3EA5" />
          <stop offset=".55" stopColor="#9B5CFF" />
          <stop offset="1" stopColor="#00E5D4" />
        </linearGradient>
        <filter id="lg-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.2" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="18" fill="#101725" stroke="url(#lg-banana)" strokeWidth="2" />
      <g filter="url(#lg-glow)">
        <path
          d="M15 40c8 9 26 9 34-6 2-4 3-9 2-14-1 7-6 14-14 17-8 3-16 2-22 3z"
          fill="url(#lg-banana)"
        />
        <path d="M32 15l8 16-8-4-8 4z" fill="#fff" />
      </g>
    </svg>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <LogoMark />
      {!compact && (
        <div className="leading-none">
          <div className="font-display text-lg font-bold tracking-[0.18em] text-ink">
            BANANA<span className="neon-text"> NAV</span>
          </div>
          <div className="mt-1 text-[11px] font-medium uppercase tracking-[0.32em] text-neon-cyan/80">Drive different.</div>
        </div>
      )}
    </div>
  );
}
