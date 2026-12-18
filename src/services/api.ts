import type { LngLat, Place, Route, RouteRequest } from "@/types";

/** Client-Service: spricht ausschließlich mit den eigenen API-Routen. */

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

async function handle<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new ApiError(data.error ?? `Fehler ${res.status}`, res.status);
  return data;
}

export async function searchPlaces(q: string, proximity?: LngLat | null, signal?: AbortSignal): Promise<Place[]> {
  const params = new URLSearchParams({ q });
  if (proximity) {
    params.set("lng", proximity[0].toFixed(5));
    params.set("lat", proximity[1].toFixed(5));
  }
  const res = await fetch(`/api/geocode?${params}`, { signal });
  return (await handle<{ places: Place[] }>(res)).places;
}

export async function fetchRoutes(req: RouteRequest, signal?: AbortSignal): Promise<Route[]> {
  const res = await fetch("/api/directions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
    signal,
  });
  return (await handle<{ routes: Route[] }>(res)).routes;
}
