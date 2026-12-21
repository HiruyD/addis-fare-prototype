"use client";

import type { Lang } from "@/lib/i18n";
import { setLang, useLang, useT } from "@/lib/useI18n";

const OPTIONS: { lang: Lang; label: string; full: string }[] = [
  { lang: "en", label: "EN", full: "English" },
  { lang: "am", label: "አማ", full: "አማርኛ" },
];

/** EN | አማ switch. Persists to localStorage and syncs across tabs. */
export function LangToggle({ tone = "light" }: { tone?: "light" | "dark" }) {
  const lang = useLang();
  const t = useT();
  return (
    <div
      role="radiogroup"
      aria-label={t.common.language}
      className={`flex shrink-0 rounded-full p-0.5 text-xs font-semibold ${
        tone === "dark" ? "bg-white/15" : "bg-slate-100"
      }`}
    >
      {OPTIONS.map((o) => {
        const active = o.lang === lang;
        return (
          <button
            key={o.lang}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={o.full}
            lang={o.lang}
            onClick={() => setLang(o.lang)}
            className={`min-w-9 rounded-full px-2.5 py-1 transition ${
              active
                ? tone === "dark"
                  ? "bg-white text-blue-900"
                  : "bg-white text-slate-950 shadow-sm"
                : tone === "dark"
                  ? "text-white/80 hover:text-white"
                  : "text-slate-500 hover:text-slate-950"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
