import { WifiOff } from "lucide-react";

export const metadata = { title: "Offline" };

/** Fallback-Seite des Service Workers bei fehlender Verbindung. */
export default function OfflinePage() {
  return (
    <main className="grid-bg flex h-screen-dvh flex-col items-center justify-center p-6 text-center">
      <WifiOff className="h-14 w-14 text-neon-pink" />
      <h1 className="mt-4 font-display text-3xl font-bold">Keine Verbindung</h1>
      <p className="mt-2 max-w-sm text-sm text-muted">
        Für Karte, Suche und Routen braucht Banana Navigation Internet. Deine Favoriten und Einstellungen bleiben
        gespeichert – sobald du wieder online bist, geht’s weiter.
      </p>
      <a href="/" className="btn-neon mt-6 rounded-2xl px-6 py-3 font-semibold text-white">
        Erneut versuchen
      </a>
    </main>
  );
}
