"use client";

import Link from "next/link";
import { useT } from "@/lib/useI18n";
import { LangToggle } from "./LangToggle";

/**
 * Top app bar on every page: brand (links home) and the language picker.
 * There is deliberately no Passenger / Redat switch here, so people don't
 * change roles by accident; roles are chosen from the landing page cards or
 * by going straight to /passenger or /redat.
 */
export function ModeNav() {
  const t = useT();
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-3 py-3 sm:px-4">
        <Link href="/" className="flex min-w-0 items-center gap-2 font-semibold text-slate-950">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-blue-700 text-xs font-bold text-white">
            {t.common.appInitials}
          </span>
          <span className="truncate">{t.common.appName}</span>
          <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-800">
            {t.common.mock}
          </span>
        </Link>
        <LangToggle />
      </div>
    </header>
  );
}
