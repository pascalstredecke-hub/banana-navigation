/**
 * Sprachausgabe über die Web Speech API (deutsch).
 * Plattform-Adapter: Eine native App würde hier AVSpeechSynthesizer verwenden.
 */

export interface SpeakOptions {
  volume?: number;
  rate?: number;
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

function pickVoice(uri?: string | null): SpeechSynthesisVoice | undefined {
  const voices = germanVoices();
  if (uri) {
    const v = voices.find((x) => x.voiceURI === uri);
    if (v) return v;
  }
  // Bevorzugt hochwertige / lokale de-DE-Stimmen
  return (
    voices.find((v) => v.lang === "de-DE" && /premium|enhanced|natural|neural/i.test(v.name)) ??
    voices.find((v) => v.lang === "de-DE" && v.localService) ??
    voices.find((v) => v.lang === "de-DE") ??
    voices[0]
  );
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
  u.rate = opts.rate ?? 1;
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
