import { Building2, Coffee, Flag, Home, Landmark, MapPin, ShoppingBag, Utensils, Briefcase, Signpost } from "lucide-react";
import type { Place } from "@/types";

/** Passendes Symbol je Ortstyp/Kategorie. */
export function PlaceIcon({ place, className = "h-5 w-5" }: { place: Place; className?: string }) {
  const c = (place.category ?? "").toLowerCase();
  if (place.id === "home") return <Home className={className} />;
  if (place.id === "work") return <Briefcase className={className} />;
  if (place.kind === "poi") {
    if (/restaurant|imbiss|food|pizza|burger|essen/.test(c)) return <Utensils className={className} />;
    if (/café|cafe|coffee|bäckerei|bakery/.test(c)) return <Coffee className={className} />;
    if (/shop|store|geschäft|supermarkt|mall|laden/.test(c)) return <ShoppingBag className={className} />;
    if (/museum|monument|sehensw|attraction|landmark|kirche|church|park/.test(c)) return <Landmark className={className} />;
    return <Flag className={className} />;
  }
  if (place.kind === "street") return <Signpost className={className} />;
  if (place.kind === "place" || place.kind === "locality" || place.kind === "region") return <Building2 className={className} />;
  return <MapPin className={className} />;
}
