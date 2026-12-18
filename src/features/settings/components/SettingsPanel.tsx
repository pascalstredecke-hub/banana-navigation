"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Building2, Car, MapPin, MonitorSmartphone, RotateCcw, Trash2, Volume2 } from "lucide-react";
import { useSettings } from "@/features/settings/store";
import { usePlaces } from "@/features/favorites/store";
import { germanVoices, rankVoice, speak, speechSupported } from "@/services/speech";
import { cn } from "@/lib/cn";

function Section({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className="glass rounded-[var(--radius-card)] p-5">
      <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-semibold">
        <span className="text-neon-pink">{icon}</span>
        {title}
      </h2>
      <div className="flex flex-col divide-y divide-white/5">{children}</div>
    </section>
  );
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-3">
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
      <span className="relative inline-flex h-7 w-12 shrink-0 items-center">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <span className="absolute inset-0 rounded-full bg-white/10 transition peer-checked:bg-neon-pink peer-checked:shadow-[0_0_16px_rgb(255_62_165/0.6)] peer-focus-visible:outline-2 peer-focus-visible:outline-neon-cyan" />
        <span className="absolute left-1 h-5 w-5 rounded-full bg-white transition peer-checked:translate-x-5" />
      </span>
    </label>
  );
}

/** Einstellungen: Sprache, Route, Karte, Datenschutz. */
export function SettingsPanel() {
  const s = useSettings();
  const clearRecents = usePlaces((p) => p.clearRecents);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    setSupported(speechSupported());
    if (!speechSupported()) return;
    const load = () => setVoices([...germanVoices()].sort((a, b) => rankVoice(b) - rankVoice(a)));
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", load);
  }, []);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Section icon={<Volume2 className="h-5 w-5" />} title="Sprachansagen">
        <Toggle label="Sprachansagen" hint="Deutsche Ansagen über die Web Speech API" checked={s.voiceEnabled} onChange={(v) => s.set("voiceEnabled", v)} />
        {!supported && <p className="py-3 text-sm text-warn">Dieser Browser unterstützt keine Sprachausgabe.</p>}
        <label className="flex items-center justify-between gap-4 py-3 text-sm">
          Lautstärke
          <input type="range" min={0} max={1} step={0.1} value={s.voiceVolume} onChange={(e) => s.set("voiceVolume", Number(e.target.value))} className="w-40 accent-[#FF3EA5]" />
        </label>
        <label className="flex items-center justify-between gap-4 py-3 text-sm">
          Sprechtempo
          <input type="range" min={0.8} max={1.3} step={0.05} value={s.voiceRate} onChange={(e) => s.set("voiceRate", Number(e.target.value))} className="w-40 accent-[#FF3EA5]" />
        </label>
        <label className="flex items-center justify-between gap-4 py-3 text-sm">
          Tonhöhe
          <input type="range" min={0.8} max={1.3} step={0.02} value={s.voicePitch} onChange={(e) => s.set("voicePitch", Number(e.target.value))} className="w-40 accent-[#FF3EA5]" />
        </label>
        {voices.length > 0 && (
          <label className="flex items-center justify-between gap-4 py-3 text-sm">
            Stimme
            <select
              value={s.voiceURI ?? ""}
              onChange={(e) => s.set("voiceURI", e.target.value || null)}
              className="max-w-[55%] rounded-xl border border-line bg-surface px-3 py-2 text-sm"
            >
              <option value="">Automatisch (freundlichste)</option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="py-3">
          <button
            type="button"
            onClick={() =>
              speak("Hallo! In 300 Metern rechts abbiegen. Du machst das super.", {
                volume: s.voiceVolume,
                rate: s.voiceRate,
                pitch: s.voicePitch,
                voiceURI: s.voiceURI,
              })
            }
            className="rounded-xl bg-white/5 px-4 py-2 text-sm font-medium text-neon-cyan hover:bg-white/10"
          >
            Ansage testen
          </button>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            Tipp fürs iPhone: Einstellungen → Bedienungshilfen → Gesprochene Inhalte → Stimmen → Deutsch → z. B.
            „Anna (Erweitert)“ oder „Helena (Premium)“ laden. Danach hier als Stimme auswählen – klingt viel
            natürlicher.
          </p>
        </div>
      </Section>

      <Section icon={<Car className="h-5 w-5" />} title="Route">
        <Toggle label="Verkehrslage berücksichtigen" hint="Echtzeit-Verkehr (Mapbox driving-traffic)" checked={s.profile === "driving-traffic"} onChange={(v) => s.set("profile", v ? "driving-traffic" : "driving")} />
        <Toggle label="Mautstraßen vermeiden" checked={s.avoidTolls} onChange={(v) => s.set("avoidTolls", v)} />
        <Toggle label="Autobahnen vermeiden" checked={s.avoidMotorways} onChange={(v) => s.set("avoidMotorways", v)} />
        <Toggle label="Fähren vermeiden" checked={s.avoidFerries} onChange={(v) => s.set("avoidFerries", v)} />
      </Section>

      <Section icon={<Building2 className="h-5 w-5" />} title="Karte & Anzeige">
        <Toggle label="3D-Gebäude" checked={s.buildings3d} onChange={(v) => s.set("buildings3d", v)} />
        <Toggle label="Bildschirm während Navigation anlassen" hint="Screen Wake Lock, sofern vom Browser unterstützt" checked={s.keepScreenOn} onChange={(v) => s.set("keepScreenOn", v)} />
      </Section>

      <Section icon={<MapPin className="h-5 w-5" />} title="Datenschutz">
        <Toggle
          label="Standort verwenden"
          hint="Nur auf diesem Gerät; Koordinaten gehen nur zur Routen-/Suchanfrage an Mapbox."
          checked={s.locationConsent === true}
          onChange={(v) => s.set("locationConsent", v)}
        />
        <div className="flex flex-wrap gap-2 py-3">
          <button type="button" onClick={clearRecents} className="flex items-center gap-2 rounded-xl bg-white/5 px-4 py-2 text-sm hover:bg-white/10">
            <Trash2 className="h-4 w-4" /> Verlauf löschen
          </button>
          <button type="button" onClick={s.reset} className={cn("flex items-center gap-2 rounded-xl bg-white/5 px-4 py-2 text-sm hover:bg-white/10")}>
            <RotateCcw className="h-4 w-4" /> Einstellungen zurücksetzen
          </button>
        </div>
        <p className="flex items-start gap-2 py-3 text-xs leading-relaxed text-muted">
          <MonitorSmartphone className="mt-0.5 h-4 w-4 shrink-0" />
          Favoriten, Verlauf und Einstellungen werden ausschließlich lokal im Browser gespeichert. Es gibt kein Tracking.
        </p>
      </Section>
    </div>
  );
}
