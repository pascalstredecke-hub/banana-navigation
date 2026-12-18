import { z } from "zod";

/** Eingabevalidierung für die API-Endpunkte. */

const lng = z.number().finite().min(-180).max(180);
const lat = z.number().finite().min(-90).max(90);
export const lngLatSchema = z.tuple([lng, lat]);

export const geocodeQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .min(2, "Mindestens 2 Zeichen")
    .max(200, "Suchbegriff zu lang")
    // Steuerzeichen entfernen
    .transform((s) => s.replace(/[\u0000-\u001f\u007f]/g, "")),
  lng: z.coerce.number().min(-180).max(180).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  limit: z.coerce.number().int().min(1).max(10).default(8),
});

export const directionsBodySchema = z.object({
  origin: lngLatSchema,
  destination: lngLatSchema,
  profile: z.enum(["driving-traffic", "driving"]).default("driving-traffic"),
  avoidTolls: z.boolean().default(false),
  avoidMotorways: z.boolean().default(false),
  avoidFerries: z.boolean().default(false),
  bearing: z.number().finite().min(0).max(360).nullable().optional(),
});
