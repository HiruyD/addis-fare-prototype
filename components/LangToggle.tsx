"use client";

import { LANG_INFO, type Lang } from "@/lib/i18n";
import { setLang, useLang, useT } from "@/lib/useI18n";

/**
 * Compact language picker for six languages. A small chip shows the current
 * code (EN, አማ, OM, TI, SO, AA); tapping it opens the device's native picker
 * listing each language in its own name. Native pickers are large, familiar
 * and accessible on low-end phones, and the chip never overflows at 390px.
 * The choice persists in localStorage and syncs across tabs.
 */
export function LangToggle() {
  const lang = useLang();
  const t = useT();
  const current = LANG_INFO.find((l) => l.lang === lang) ?? LANG_INFO[0];

  return (
    <label
      data-i18n-skip
      className="relative flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 shadow-sm focus-within:ring-2 focus-within:ring-blue-600"
    >
      <GlobeIcon />
      <span aria-hidden lang={current.lang}>{current.code}</span>
      <ChevronIcon />
      <select
        aria-label={t.common.language}
        value={lang}
        onChange={(e) => setLang(e.target.value as Lang)}
        className="absolute inset-0 cursor-pointer appearance-none opacity-0"
      >
        {LANG_INFO.map((l) => (
          <option key={l.lang} value={l.lang} lang={l.lang}>
            {l.code} · {l.name}
          </option>
        ))}
      </select>
    </label>
  );
}

function GlobeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4 text-slate-500" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-3.5 text-slate-400" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
