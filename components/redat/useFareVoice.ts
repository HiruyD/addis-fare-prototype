"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import { DICTS, type Lang } from "@/lib/i18n";
import type { FareLanded } from "@/lib/shift-store";

export type VoiceLang = "am-ET" | "en-US";

/**
 * Default voice for each UI language. Browsers rarely ship Oromo, Tigrinya,
 * Somali or Afar voices, so those default to English; the Redat can switch.
 */
export const VOICE_FOR: Record<Lang, VoiceLang> = {
  en: "en-US",
  am: "am-ET",
  om: "en-US",
  ti: "en-US",
  so: "en-US",
  aa: "en-US",
};

/** Fresh window: only announce fares that landed in the last few seconds. */
const FRESH_MS = 5000;

/** Spoken text, built from the central dictionary for the voice's language. */
export function fareAnnouncement(f: FareLanded, voice: VoiceLang): string {
  const d = DICTS[voice === "am-ET" ? "am" : "en"];
  return d.voice.announce(
    f.amountETB,
    d.voice.method[f.paymentMethod],
    f.seatId,
    d.common.stop(f.destinationStop),
  );
}

// --- Speech support as an external store (avoids hydration mismatches) ---

function subscribeVoices(cb: () => void) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return () => {};
  window.speechSynthesis.addEventListener("voiceschanged", cb);
  return () => window.speechSynthesis.removeEventListener("voiceschanged", cb);
}

function supportSnapshot(): "none" | "no-amharic" | "amharic" {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return "none";
  const voices = window.speechSynthesis.getVoices();
  return voices.some((v) => v.lang.toLowerCase().startsWith("am")) ? "amharic" : "no-amharic";
}

export function useSpeechSupport() {
  return useSyncExternalStore(subscribeVoices, supportSnapshot, () => "none" as const);
}

export function speak(text: string, lang: VoiceLang) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const synth = window.speechSynthesis;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2)));
  if (voice) u.voice = voice;
  u.rate = 1;
  synth.cancel();
  synth.speak(u);
}

/**
 * Speaks each newly landed fare once, if enabled. Uses the browser Web Speech
 * API; if no Amharic voice is installed the browser falls back to its default.
 */
export function useFareVoice(
  landed: FareLanded | null,
  enabled: boolean,
  lang: VoiceLang,
) {
  const spoken = useRef<string | null>(null);
  useEffect(() => {
    if (!landed || !enabled) return;
    if (spoken.current === landed.fareIntentId) return;
    spoken.current = landed.fareIntentId;
    if (Date.now() - landed.at > FRESH_MS) return;
    speak(fareAnnouncement(landed, lang), lang);
  }, [landed, enabled, lang]);

  return useCallback(
    (f: FareLanded) => speak(fareAnnouncement(f, lang), lang),
    [lang],
  );
}

export { FRESH_MS };
