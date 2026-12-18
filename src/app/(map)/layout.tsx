import { NavigationMap } from "@/features/map/components/NavigationMap";
import { Sidebar } from "@/components/layout/Sidebar";
import { FirstVisitConsent } from "@/components/FirstVisitConsent";

/**
 * Layout aller Kartenseiten. Die Mapbox-Instanz lebt hier und bleibt beim
 * Wechsel zwischen Home, Karte, Suche und Navigation erhalten.
 */
export default function MapLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative h-screen-dvh w-full overflow-hidden bg-night">
      <NavigationMap />
      <Sidebar />
      {children}
      <FirstVisitConsent />
    </div>
  );
}
