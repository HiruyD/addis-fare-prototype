"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "@/lib/useI18n";
import { LangToggle } from "./LangToggle";

/** Top app bar on every page: brand, Passenger ⇄ Redat toggle, EN | አማ. */
export function ModeNav() {
  const pathname = usePathname();
  const t = useT();
  const modes = [
    { href: "/passenger", label: t.common.passenger },
    { href: "/redat", label: t.common.redat },
  ];
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-4">
        <Link href="/" className="flex min-w-0 items-center gap-2 font-semibold text-slate-950">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-blue-700 text-xs font-bold text-white">
            {t.common.appInitials}
          </span>
          <span className="hidden truncate sm:inline">{t.common.appName}</span>
          <span className="hidden rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-800 min-[420px]:inline">
            {t.common.mock}
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <nav
            aria-label={t.common.modeNav}
            className="flex rounded-full bg-slate-100 p-1 text-sm font-medium"
          >
            {modes.map((m) => {
              const active = pathname === m.href;
              return (
                <Link
                  key={m.href}
                  href={m.href}
                  aria-current={active ? "page" : undefined}
                  className={`whitespace-nowrap rounded-full px-3 py-1.5 transition sm:px-4 ${
                    active
                      ? "bg-white text-slate-950 shadow-sm"
                      : "text-slate-600 hover:text-slate-950"
                  }`}
                >
                  {m.label}
                </Link>
              );
            })}
          </nav>
          <LangToggle />
        </div>
      </div>
    </header>
  );
}
