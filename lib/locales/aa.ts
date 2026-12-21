/**
 * Qafar af (Afar) — locale entry only.
 *
 * UI strings are intentionally NOT drafted here: they need a native Afar
 * translator. Until then every key falls back to English via
 * `withEnglishFallback`, so the app never shows a guessed instruction on a
 * payment screen. Add translated keys here (same shape as `en` in
 * lib/i18n.ts); anything left out keeps falling back to English.
 */
import type { PartialDict } from "@/lib/i18n";

export const aa: PartialDict = {
  meta: {
    htmlLang: "aa",
  },
};
