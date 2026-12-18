/**
 * Sprachausgabe über die Web Speech API (deutsch).
 * Plattform-Adapter: Eine native App würde hier AVSpeechSynthesizer verwenden.
 */

export interface SpeakOptions {
  volume?: number;
  rate?: number;
  pitch?: number;
  voiceURI?: string | null;
  /** Laufende Ansage abbrechen (Standard: true – Navigation ist zeitkritisch). */
  interrupt?: boolean;
}

export function speechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function germanVoices(): SpeechSynthesisVoice[] {
  if (!speechSupported()) return [];
  return window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("de"));
}

/**
 * Bekannte, angenehm klingende deutsche Stimmen (je Plattform), beste zuerst.
 * iOS/macOS: Anna, Helena, Petra, Marlene – in "Erweitert"/"Premium" deutlich natürlicher.
 * Edge/Windows: neuronale "Natural"-Stimmen. Chrome/Android: Google Deutsch.
 */
const FRIENDLY = [/katja.*natural/i, /seraphina/i, /amala.*natural/i, /natural/i, /anna/i, /helena/i, /petra/i, /marlene/i, /google deutsch/i, /vicki/i];

export function rankVoice(v: Pick<SpeechSynthesisVoice, "name" | "lang" | "localService">): number {
  let score = 0;
  if (/premium|erweitert|enhanced|neural|natural/i.test(v.name)) score += 100;
  const i = FRIENDLY.findIndex((re) => re.test(v.name));
  if (i >= 0) score += 50 - i;
  if (v.lang === "de-DE") score += 10;
  // monotone Novelty-/Effektstimmen meiden
  if (/compact|eloquence|grandpa|grandma|rocko|shelley|flo|reed|sandy|eddy/i.test(v.name)) score -= 80;
  return score;
}

function pickVoice(uri?: string | null): SpeechSynthesisVoice | undefined {
  const voices = germanVoices();
  if (uri) {
    const v = voices.find((x) => x.voiceURI === uri);
    if (v) return v;
  }
  return [...voices].sort((a, b) => rankVoice(b) - rankVoice(a))[0];
}

export function speak(text: string, opts: SpeakOptions = {}) {
  if (!speechSupported() || !text) return;
  const synth = window.speechSynthesis;
  if (opts.interrupt !== false) synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "de-DE";
  const voice = pickVoice(opts.voiceURI);
  if (voice) u.voice = voice;
  u.volume = opts.volume ?? 1;
  u.rate = opts.rate ?? 0.95;
  u.pitch = opts.pitch ?? 1.08;
  synth.speak(u);
}

/**
 * iOS Safari gibt Sprache erst nach einer Benutzerinteraktion frei.
 * Diese Funktion muss direkt in einem Klick-Handler aufgerufen werden.
 */
export function unlockSpeech() {
  if (!speechSupported()) return;
  const u = new SpeechSynthesisUtterance(" ");
  u.volume = 0;
  window.speechSynthesis.speak(u);
}

export function stopSpeech() {
  if (speechSupported()) window.speechSynthesis.cancel();
}
