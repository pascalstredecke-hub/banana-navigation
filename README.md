# 🍌 Banana Navigation – *Drive different.*

Navigations-Web-App im Neon-Look einer nächtlichen Küstenmetropole: echte 3D-Karte, echte Adresssuche,
echte Routenberechnung mit Verkehrslage und Alternativen, deutsche Sprachansagen, Live-GPS und
automatische Neuberechnung bei Abweichung. Installierbar als PWA auf iPhone, Android und Desktop.

> Keine Original-GTA-Logos oder Spielelemente – Logo, Icons und Farben sind eigene Entwürfe.

---

## Schnellstart

Voraussetzungen: **Node.js ≥ 20.9** (getestet mit Node 22) und ein kostenloser **Mapbox-Account**.

```bash
npm install
cp .env.example .env.local     # Tokens eintragen (siehe unten)
npm run dev                    # http://localhost:3000
```

Produktionsbuild lokal:

```bash
npm run build && npm start
```

Alles prüfen (TypeScript, Unit-Tests, Build):

```bash
npm run check
```

### Mapbox-Zugangsdaten

| Variable | Wofür | Wo sichtbar | Empfehlung |
|---|---|---|---|
| `NEXT_PUBLIC_MAPBOX_TOKEN` | Kartenkacheln, Stil, Schriften (Mapbox GL JS) | **Browser** | Public-Token `pk.…` mit **URL-Restriktion** auf deine Domains (z. B. `http://localhost:3000`, `https://deine-domain.de`) |
| `MAPBOX_ACCESS_TOKEN` | Geocoding + Directions über die eigenen API-Routen | **nur Server** | eigener Public-Token `pk.…` ohne URL-Restriktion, nur für den Server. **Kein** `sk.…`-Token (wird abgelehnt). |
| `NEXT_PUBLIC_MAPBOX_STYLE_URL` | optional: eigener Mapbox-Studio-Stil | Browser | leer lassen → eingebauter „Neon Night“-Stil |

Ohne `MAPBOX_ACCESS_TOKEN` nutzt der Server lokal den öffentlichen Token als Fallback.
Ohne `NEXT_PUBLIC_MAPBOX_TOKEN` zeigt die App eine Einrichtungsanleitung statt der Karte.

Tokens erzeugst du unter <https://console.mapbox.com/account/access-tokens/>.

### Auf dem iPhone / Android testen

Standortzugriff funktioniert im Browser nur über **HTTPS** (Ausnahme: `localhost`). Für Tests auf dem Handy:

- `npm run dev:https` (selbstsigniertes Zertifikat, im Handy-Browser bestätigen) und `https://<deine-LAN-IP>:3000` öffnen, oder
- einen Tunnel wie `cloudflared tunnel --url http://localhost:3000` verwenden.

Die Tunnel- bzw. LAN-Adresse muss in der URL-Restriktion des öffentlichen Mapbox-Tokens stehen.

**Als App installieren:** iPhone → Safari → Teilen → „Zum Home-Bildschirm“. Android → Chrome → Menü → „App installieren“.
Der Service Worker ist nur im Produktionsbuild aktiv (`npm run build && npm start`).

---

## Funktionen

| Bereich | Umsetzung |
|---|---|
| **3D-Karte** | Mapbox GL JS v3, eigener Neon-Stil (dark-v11 + Farbanpassung, violette 3D-Gebäude nach Höhe, Nebel & Sternenhimmel), perspektivische Kamera, Zoom/Neigung/Kompass, animierter Standort-Puck mit Richtungspfeil |
| **Zielsuche** | Live-Suche mit Entprellung. Adressen, Hausnummern, Straßen, Städte über **Geocoding API v6**; Sehenswürdigkeiten, Geschäfte, Restaurants über die **Search Box API** (POIs). Treffer in deiner Nähe zuerst, auf Europa begrenzt. Tastatursteuerung. |
| **Routen** | **Directions API** (`driving-traffic`): schnellste Route + Alternativen, Dauer, Entfernung, Ankunftszeit, Start-/Zielmarker, Alternativen auf der Karte antippbar, Optionen (Maut/Autobahn/Fähre vermeiden, Verkehr an/aus) |
| **Navigation** | Echte GPS-Position, Einrasten auf die Route, nächstes und übernächstes Manöver, Distanz, Geschwindigkeit, Tempolimit (nur wenn Mapbox verlässliche `maxspeed`-Daten liefert), Restkilometer, Restzeit, Ankunft, GPS-Koordinaten, Kamera folgt in Fahrtrichtung |
| **Neuberechnung** | Abweichung > 45–120 m (abhängig von GPS-Genauigkeit) bei 3 aufeinanderfolgenden Fixes → neue Route ab aktueller Position und Fahrtrichtung, mit 12 s Sperrzeit |
| **Sprachansagen** | Web Speech API, deutsch, „du“-Form: „In 300 Metern rechts abbiegen auf …“, „Jetzt rechts abbiegen.“, „Dem Straßenverlauf für 12 Kilometer folgen.“, „Du hast dein Ziel erreicht.“ Ansagezeitpunkte passen sich der Geschwindigkeit an (Stadt/Landstraße/Autobahn). Stimme, Lautstärke, Tempo einstellbar. |
| **Orte** | Zuhause, Arbeit, Favoriten, letzte Ziele (lokal gespeichert) |
| **PWA** | `manifest.json`, Service Worker mit Offline-Fallback, App-Icons inkl. maskable, iOS-Splash-Screens, animierter In-App-Splash, Standalone-Modus, Safe-Area-Unterstützung |
| **Layout** | Desktop: große Karte, seitliches Menü, Such-/Routenpanel. Mobil: Vollbildkarte, kompakte Suchleiste, unteres Bedienpanel, Tab-Leiste, große Touch-Ziele |

### Seiten

`/` Home · `/map` Karte · `/search` Suche · `/navigation` Navigation · `/favorites` Favoriten · `/settings` Einstellungen · `/about` Über · `/offline` Offline-Fallback

---

## Wichtige Einschränkungen

- **Keine Hintergrundnavigation.** Browser pausieren Geolocation und Sprachausgabe, wenn das Gerät gesperrt ist oder die Web-App im Hintergrund läuft. Banana Navigation behauptet das auch nicht, sondern weist im Navigationsmodus darauf hin und hält den Bildschirm per Screen Wake Lock an (sofern unterstützt).
- **iOS-Sprachausgabe** wird erst durch eine Benutzeraktion freigeschaltet – das passiert beim Tippen auf „Navigation starten“.
- **Nicht CarPlay-kompatibel.** CarPlay ist für eine spätere native iOS-App vorgesehen (siehe `docs/ARCHITECTURE.md`).
- **Tempolimits** fehlen auf vielen Abschnitten. Dann wird keins angezeigt, statt zu raten.
- Das Rate-Limit der API-Routen liegt im Arbeitsspeicher und reicht für einen einzelnen Server. Bei Serverless/mehreren Instanzen einen geteilten Speicher verwenden (z. B. Redis).

---

## Sicherheit & Datenschutz

- `.env.local` ist in `.gitignore`; im Repo liegt nur `.env.example`.
- Geocoding und Directions laufen über **eigene Server-Endpunkte** (`/api/geocode`, `/api/directions`). Der Server-Token erreicht nie den Browser.
- Eingaben werden mit **zod** validiert (Länge, Koordinatenbereiche, Enums), Steuerzeichen entfernt, Anfragen pro IP begrenzt.
- Security-Header: Content-Security-Policy (nur `self` + `*.mapbox.com`), `X-Frame-Options: DENY`, `nosniff`, strikte `Referrer-Policy`, `Permissions-Policy` (Geolocation nur für die eigene Seite).
- **Standort erst nach Einwilligung:** Beim ersten Start erklärt ein Dialog, wofür der Standort genutzt wird. Erst nach „Standort freigeben“ fragt der Browser nach seiner Berechtigung. Widerruf jederzeit in den Einstellungen.
- Schriften werden selbst gehostet (`@fontsource`), es gibt also keine Anfragen an Google Fonts und kein Tracking.
- Mapbox-Kacheln und API-Antworten werden vom Service Worker **nicht** gecacht.

---

## Projektstruktur

```
src/
  app/                    Next.js App Router
    (map)/                Seiten mit gemeinsamer, dauerhafter 3D-Karte: /, /map, /search, /navigation
    (pages)/              Inhaltsseiten: /favorites, /settings, /about
    api/geocode|directions  Server-Proxys zu Mapbox (Token bleibt auf dem Server)
  components/             App-weite UI (Layout, Splash, Einwilligung, UI-Bausteine)
  features/
    map/                  NavigationMap, MapControls, Kartenstil, Kamera- und Standort-Store
    navigation/
      core/               ⚙️ plattformunabhängige Navigationslogik (keine React-/DOM-Abhängigkeit)
      components/         RoutePanel, TurnInstruction, SpeedIndicator, ETAIndicator, NavigationScreen
      store.ts            verbindet core mit GPS, API und UI
    search/               SearchBar, SearchScreen, useSearch
    favorites/            FavoritePlaces, FavoritesManager, Orte-Store
    settings/             SettingsPanel, Settings-Store
    home/                 HomeOverlay (Startbildschirm)
  hooks/                  useGeolocation, useWakeLock, useMediaQuery
  services/               mapbox.server.ts (Server), api.ts (Client), speech.ts (Web Speech)
  lib/                    Geo-Mathematik, Formatierung, Validierung, Rate-Limit
  types/                  gemeinsame Domänentypen
  styles/globals.css      Designsystem (Tailwind v4 @theme)
public/                   manifest.json, sw.js, Icons, Splash-Screens
scripts/generate-icons.mjs  Icons & Splash aus public/icons/icon.svg erzeugen (rsvg-convert + ImageMagick)
```

## Designsystem

| Token | Wert | Verwendung |
|---|---|---|
| `night` | `#080B14` | App-Hintergrund |
| `surface` | `#101725` | Panels, Karten |
| `neon-pink` | `#FF3EA5` | Route, Primäraktionen, Fokus |
| `neon-cyan` | `#00E5D4` | Standort, Ankunftszeit, Sekundärakzente |
| `neon-violet` | `#9B5CFF` | Verläufe, Gebäude, Alternativen |
| `ink` | `#FFFFFF` | Text |

Utility-Klassen: `glass`, `glass-strong` (Glassmorphism), `neon-text`, `neon-border`, `btn-neon`, `grid-bg`.
Typografie: *Space Grotesk* (Display) und *Inter* (Text), beide selbst gehostet.

## Tests

`npm test` prüft die Navigationslogik mit einer synthetischen Route: Geo-Mathematik, deutsche Formatierung,
Anweisungstexte, Routenfortschritt, Tempolimit je Abschnitt, Ansage-Abfolge bis zur Ankunft sowie
Abweichungserkennung mit Sperrzeit.

## Tech-Stack

Next.js 16 (App Router, Turbopack) · React 19 · TypeScript 7 · Tailwind CSS 4 · Framer Motion 15 ·
Mapbox GL JS 3 · Mapbox Geocoding v6 / Search Box / Directions v5 · Zustand 5 · Zod 4 · Lucide · Vitest 5

Supabase ist für spätere Benutzerkonten vorgesehen, aber noch nicht eingebunden: Die Stores in
`features/favorites/store.ts` und `features/settings/store.ts` nutzen `zustand/persist` und lassen
sich auf einen Supabase-Storage-Adapter umstellen, ohne dass sich die UI ändert.
