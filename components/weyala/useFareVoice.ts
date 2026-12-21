"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import type { FareLanded } from "@/lib/shift-store";

export type VoiceLang = "am-ET" | "en-US";

/** Fresh window: only announce fares that landed in the last few seconds. */
const FRESH_MS = 5000;

const METHOD_WORDS: Record<VoiceLang, Record<FareLanded["paymentMethod"], string>> = {
  "en-US": { telebirr: "Telebirr", cbe_birr: "C B E Birr", bank_qr: "bank QR", cash: "cash" },
  "am-ET": { telebirr: "በቴሌብር", cbe_birr: "በሲቢኢ ብር", bank_qr: "በባንክ ኪው አር", cash: "በጥሬ ገንዘብ" },
};

export function fareAnnouncement(f: FareLanded, lang: VoiceLang): string {
  const method = METHOD_WORDS[lang][f.paymentMethod];
  return lang === "am-ET"
    ? `${f.amountETB} ብር ${method} ተከፍሏል። ወንበር ${f.seatId}። ወደ ${f.destinationStop}።`
    : `${f.amountETB} birr received by ${method}. Seat ${f.seatId}, to ${f.destinationStop}.`;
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
