import { KeyRound } from "lucide-react";

/** Wird angezeigt, wenn kein NEXT_PUBLIC_MAPBOX_TOKEN konfiguriert ist. */
export function TokenMissing() {
  return (
    <div className="grid-bg absolute inset-0 flex items-center justify-center p-6">
      <div className="glass-strong max-w-lg rounded-[var(--radius-card)] p-7">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-neon-pink/15 text-neon-pink">
          <KeyRound className="h-6 w-6" />
        </div>
        <h2 className="font-display text-2xl font-semibold">Mapbox-Token fehlt</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Für die 3D-Karte, die Suche und die Routenberechnung braucht Banana Navigation einen Mapbox-Zugang.
        </p>
        <ol className="mt-4 space-y-2 text-sm text-ink/90">
          <li>1. Kostenlosen Account auf mapbox.com anlegen und einen Public-Token (pk.…) erzeugen.</li>
          <li>
            2. <code className="rounded bg-white/10 px-1.5 py-0.5">.env.example</code> nach{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5">.env.local</code> kopieren.
          </li>
          <li>
            3. Token bei <code className="rounded bg-white/10 px-1.5 py-0.5">NEXT_PUBLIC_MAPBOX_TOKEN</code> eintragen.
          </li>
          <li>4. Dev-Server neu starten.</li>
        </ol>
      </div>
    </div>
  );
}
