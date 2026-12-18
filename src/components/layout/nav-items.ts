import { Home, Info, Map, Search, Settings, Star } from "lucide-react";

export const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/map", label: "Karte", icon: Map },
  { href: "/search", label: "Suche", icon: Search },
  { href: "/favorites", label: "Favoriten", icon: Star },
  { href: "/settings", label: "Einstellungen", icon: Settings },
  { href: "/about", label: "Über", icon: Info },
] as const;
