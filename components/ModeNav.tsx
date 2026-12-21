"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const MODES = [
  { href: "/passenger", label: "Passenger", sub: "ተሳፋሪ" },
  { href: "/weyala", label: "Weyala", sub: "ወያላ" },
] as const;

/** Top-level Passenger / Weyala mode toggle. */
export function ModeNav() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-semibold text-slate-950">
          <span className="grid size-8 place-items-center rounded-lg bg-emerald-600 text-sm font-bold text-white">
            AF
          </span>
          <span className="hidden sm:inline">Addis Fare</span>
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-800">
            Mock
          </span>
        </Link>
        <nav
          aria-label="App mode"
          className="flex rounded-full bg-slate-100 p-1 text-sm font-medium"
        >
          {MODES.map((m) => {
            const active = pathname === m.href;
            return (
              <Link
                key={m.href}
                href={m.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-full px-4 py-1.5 transition ${
                  active
                    ? "bg-white text-slate-950 shadow-sm"
                    : "text-slate-600 hover:text-slate-950"
                }`}
              >
                {m.label}
                <span className="ml-1.5 text-xs text-slate-400">{m.sub}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
