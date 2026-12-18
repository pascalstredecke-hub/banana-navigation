import { NextResponse, type NextRequest } from "next/server";
import { directionsBodySchema } from "@/lib/validation";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { directions, MapboxConfigError, MapboxUpstreamError } from "@/services/mapbox.server";
import { distance } from "@/lib/geo";

export const runtime = "nodejs";

/** POST /api/directions – Routenberechnung (Proxy zu Mapbox Directions). */
export async function POST(req: NextRequest) {
  if (!rateLimit(`dir:${clientKey(req.headers)}`, 30, 60_000)) {
    return NextResponse.json({ error: "Zu viele Anfragen. Bitte kurz warten." }, { status: 429 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Ungültiges JSON" }, { status: 400 });
  }
  const parsed = directionsBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Ungültige Anfrage" }, { status: 400 });
  }
  const r = parsed.data;
  // Mapbox Directions erlaubt max. ~10.000 km Luftlinie; wir begrenzen auf Europa-Distanzen.
  if (distance(r.origin, r.destination) > 4_000_000) {
    return NextResponse.json({ error: "Ziel ist zu weit entfernt." }, { status: 400 });
  }
  try {
    const routes = await directions(r, req.nextUrl.origin);
    if (routes.length === 0) return NextResponse.json({ error: "Keine Route gefunden." }, { status: 404 });
    return NextResponse.json({ routes }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof MapboxConfigError) return NextResponse.json({ error: e.message }, { status: 503 });
    if (e instanceof MapboxUpstreamError)
      return NextResponse.json({ error: e.message }, { status: e.status === 404 ? 404 : 502 });
    console.error("[directions]", e);
    return NextResponse.json({ error: "Routenberechnung fehlgeschlagen." }, { status: 500 });
  }
}
