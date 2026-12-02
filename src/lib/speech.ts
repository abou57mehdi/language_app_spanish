/**
 * Spanish pronunciation through the browser's built-in speech engine.
 * Free, on-device, no API key and no network request: Chromium and Safari ship
 * Spanish voices through the OS text-to-speech service.
 */

let cachedVoice: SpeechSynthesisVoice | null = null;

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

function pickSpanishVoice(): SpeechSynthesisVoice | null {
  if (cachedVoice) return cachedVoice;
  // Chromium fills the voice list asynchronously, so this can be empty early.
  const voices = window.speechSynthesis.getVoices();
  cachedVoice =
    voices.find((voice) => voice.lang.toLowerCase() === 'es-es') ??
    voices.find((voice) => voice.lang.toLowerCase().startsWith('es')) ??
    null;
  return cachedVoice;
}

export function speakSpanish(text: string): void {
  const trimmed = text.trim();
  if (!trimmed || !isSpeechSupported()) return;

  const synth = window.speechSynthesis;
  // Tapping the button again restarts rather than queues a second take.
  synth.cancel();

  const utterance = new SpeechSynthesisUtterance(trimmed);
  utterance.lang = 'es-ES';
  utterance.rate = 0.9;
  const voice = pickSpanishVoice();
  if (voice) utterance.voice = voice;
  synth.speak(utterance);
}
