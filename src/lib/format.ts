/** Formatierungen für die deutsche Oberfläche. */

const nf1 = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 1 });
const nf0 = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 0 });

/** Anzeige-Distanz: "350 m", "1,2 km", "34 km". */
export function formatDistance(m: number): string {
  if (!Number.isFinite(m)) return "–";
  if (m < 1000) {
    const step = m < 100 ? 10 : 50;
    return `${Math.max(0, Math.round(m / step) * step)} m`;
  }
  return `${m < 10_000 ? nf1.format(m / 1000) : nf0.format(m / 1000)} km`;
}

/** Aufgeteilt in Wert und Einheit (für große Anzeigen). */
export function splitDistance(m: number): { value: string; unit: string } {
  const [value = "–", unit = ""] = formatDistance(m).split(" ");
  return { value, unit };
}

/** Dauer: "45 min", "1 h 20 min". */
export function formatDuration(s: number): string {
  if (!Number.isFinite(s)) return "–";
  const totalMin = Math.max(1, Math.round(s / 60));
  const h = Math.floor(totalMin / 60);
  const min = totalMin % 60;
  if (h === 0) return `${min} min`;
  return min === 0 ? `${h} h` : `${h} h ${min} min`;
}

/** Ankunftszeit als Uhrzeit, z. B. "14:35". */
export function formatEta(secondsFromNow: number, now = Date.now()): string {
  const d = new Date(now + secondsFromNow * 1000);
  return d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
}

/** Gesprochene Distanz: "300 Metern", "1 Kilometer", "1,5 Kilometern". */
export function spokenDistance(m: number): string {
  if (m < 1000) {
    const step = m < 200 ? 10 : 50;
    const v = Math.max(10, Math.round(m / step) * step);
    return `${v} Metern`;
  }
  const km = Math.round(m / 100) / 10; // auf 100 m genau
  if (km === 1) return "einem Kilometer";
  return `${nf1.format(km)} Kilometern`;
}

export function msToKmh(ms: number | null | undefined): number | null {
  if (ms == null || !Number.isFinite(ms) || ms < 0) return null;
  return ms * 3.6;
}
