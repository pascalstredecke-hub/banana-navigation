# Architektur & spätere native iOS-/CarPlay-App

## Schichten

```
┌──────────────────────────────────────────────────────────────┐
│ UI (React)          features/*/components, app/*              │  ← nur Web
├──────────────────────────────────────────────────────────────┤
│ Zustand / Adapter   features/navigation/store.ts, hooks/*     │  ← verbindet Plattform-APIs
│                     services/speech.ts, hooks/useGeolocation  │
├──────────────────────────────────────────────────────────────┤
│ Domäne (pur)        features/navigation/core/*, lib/geo.ts,   │  ← portierbar
│                     lib/format.ts, types/index.ts             │
├──────────────────────────────────────────────────────────────┤
│ Routing-Daten       app/api/* → services/mapbox.server.ts     │  ← eigener Backend-Vertrag
└──────────────────────────────────────────────────────────────┘
```

### 1. Routing-Daten (Backend-Vertrag)

`POST /api/directions` liefert `Route[]` im **eigenen**, Mapbox-unabhängigen Format (`types/index.ts`):
Geometrie, Schritte mit Manövern, Dauer, Distanz, Tempolimit je Segment.
Eine native App kann denselben Endpunkt verwenden oder die Mapbox Navigation SDK direkt nutzen.

### 2. Navigationszustand (Domäne)

`NavigationSession` (`core/session.ts`) ist eine reine Zustandsmaschine:

| Eingang | Ausgang |
|---|---|
| `update(fix: GeoFix)` | `SessionUpdate { status, progress, speed, announcement, shouldReroute }` |
| `setRoute(route)` | setzt Fortschritt und Ansagen zurück |

Abhängigkeiten: nur `lib/geo` und `lib/format`. Kein React, kein DOM, kein Mapbox GL.

- `progress.ts`: Projektion auf die Route (mit Suchfenster gegen Sprünge bei Schleifen), Schritt-Ermittlung, Restwerte, Tempolimit
- `announcer.ts`: *wann* angesagt wird (geschwindigkeitsabhängige Schwellen)
- `instructions.ts`: *was* angesagt bzw. angezeigt wird (deutsche Texte, Symbol-Schlüssel)

### 3. UI-Logik

React-Komponenten lesen nur aus Stores und rufen Aktionen auf. Kamera und Kartendarstellung stecken
ausschließlich in `features/map`.

## Abbildung auf eine native App (SwiftUI + CarPlay)

| Web (heute) | iOS nativ (später) |
|---|---|
| `types/index.ts` | `struct Route`, `RouteStep`, `Maneuver`, `GeoFix` (Codable, gleiche Feldnamen → JSON aus `/api/directions` direkt dekodierbar) |
| `core/session.ts`, `progress.ts`, `announcer.ts`, `instructions.ts` | 1:1-Port nach Swift (`NavigationSession` als `@Observable`-Klasse). Die Vitest-Fälle dienen als Vorlage für XCTest. |
| `hooks/useGeolocation.ts` | `CLLocationManager` mit `allowsBackgroundLocationUpdates` (Background Mode „Location updates“) |
| `services/speech.ts` | `AVSpeechSynthesizer` + `AVAudioSession` (Ducking anderer Audioquellen) |
| `features/navigation/store.ts` | ViewModel, das `NavigationSession` mit Location, Speech und API verbindet |
| `NavigationMap` (Mapbox GL JS) | Mapbox Maps SDK for iOS oder MapKit |
| `TurnInstruction`, `ETAIndicator` … | SwiftUI-Views auf dem iPhone; in CarPlay: `CPMapTemplate`, `CPManeuver`, `CPTravelEstimates`, `CPNavigationSession` |
| `maneuverIcon()` | Symbol-Schlüssel → `CPManeuver.symbolImage` |

**CarPlay-Voraussetzungen:** CarPlay-Navigations-Entitlement von Apple (`com.apple.developer.carplay-maps`),
eigener `CPTemplateApplicationSceneDelegate`, Kartendarstellung im `CPWindow`.

> Die Web-App ist **nicht** CarPlay-kompatibel und wird auch nicht so beworben. CarPlay kommt
> ausschließlich über die spätere native iOS-Integration.
