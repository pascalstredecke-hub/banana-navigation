import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { Logo } from "@/components/ui/Logo";

export const metadata: Metadata = { title: "Über" };

const FACTS = [
  ["Karte", "Mapbox GL JS – echte Vektorkarten mit 3D-Gebäuden"],
  ["Suche", "Mapbox Geocoding API v6 + Search Box API (POIs)"],
  ["Routing", "Mapbox Directions API mit Verkehrslage, Alternativen und Tempolimits"],
  ["Ansagen", "Web Speech API, deutsch"],
  ["Standort", "Browser Geolocation API – nur nach Einwilligung"],
];

export default function AboutPage() {
  return (
    <>
      <PageHeader kicker="Info" title="Über Banana Navigation" />
      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <section className="glass rounded-[var(--radius-card)] p-6">
          <Logo />
          <p className="mt-5 text-sm leading-relaxed text-muted">
            Banana Navigation ist eine Navigations-Web-App im Neon-Look einer nächtlichen Küstenmetropole. Sie
            berechnet echte Routen, führt dich mit Sprachansagen und funktioniert als installierbare App auf iPhone,
            Android und Desktop.
          </p>
          <dl className="mt-6 divide-y divide-white/5">
            {FACTS.map(([k, v]) => (
              <div key={k} className="flex gap-4 py-3 text-sm">
                <dt className="w-24 shrink-0 font-semibold text-neon-cyan">{k}</dt>
                <dd className="text-ink/85">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="glass rounded-[var(--radius-card)] p-6 text-sm leading-relaxed text-muted">
          <h2 className="mb-3 font-display text-lg font-semibold text-ink">Wichtige Hinweise</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              Web-Apps erhalten keine zuverlässigen GPS-Daten im Hintergrund. Ist das iPhone gesperrt oder die App
              nicht im Vordergrund, pausieren Standort und Ansagen. Lass die App während der Fahrt geöffnet.
            </li>
            <li>Banana Navigation ist nicht CarPlay-kompatibel. CarPlay ist für eine spätere native iOS-App geplant.</li>
            <li>Tempolimits werden nur angezeigt, wenn Mapbox für den Abschnitt verlässliche Daten liefert.</li>
            <li>Achte immer auf den Verkehr und die Beschilderung – sie haben Vorrang vor der App.</li>
          </ul>
          <p className="mt-4 text-xs text-dim">
            Kartendaten © Mapbox © OpenStreetMap-Mitwirkende. Inspiriert von Neon-Ästhetik; keine Verbindung zu
            Spieleherstellern, keine fremden Marken.
          </p>
        </section>
      </div>
    </>
  );
}
