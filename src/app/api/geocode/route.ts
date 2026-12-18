import { NextResponse, type NextRequest } from "next/server";
import { geocodeQuerySchema } from "@/lib/validation";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { geocode, MapboxConfigError, MapboxUpstreamError } from "@/services/mapbox.server";

export const runtime = "nodejs";

/** GET /api/geocode?q=…&lng=…&lat=… – Adress- und POI-Suche (Proxy zu Mapbox). */
export async function GET(req: NextRequest) {
  if (!rateLimit(`geo:${clientKey(req.headers)}`, 60, 60_000)) {
    return NextResponse.json({ error: "Zu viele Anfragen. Bitte kurz warten." }, { status: 429 });
  }
  const parsed = geocodeQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Ungültige Anfrage" }, { status: 400 });
  }
  const { q, lng, lat, limit } = parsed.data;
  try {
    const places = await geocode(q, {
      limit,
      proximity: lng != null && lat != null ? [lng, lat] : undefined,
      referer: req.nextUrl.origin,
    });
    return NextResponse.json({ places }, { headers: { "Cache-Control": "private, max-age=60" } });
  } catch (e) {
    return errorResponse(e);
  }
}

function errorResponse(e: unknown) {
  if (e instanceof MapboxConfigError) return NextResponse.json({ error: e.message }, { status: 503 });
  if (e instanceof MapboxUpstreamError)
    return NextResponse.json({ error: e.message }, { status: e.status === 401 ? 503 : 502 });
  console.error("[geocode]", e);
  return NextResponse.json({ error: "Suche fehlgeschlagen." }, { status: 500 });
}
