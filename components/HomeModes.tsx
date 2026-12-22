"use client";

import Link from "next/link";
import { useT } from "@/lib/useI18n";
import { ScrollHint } from "./ScrollHint";
import { DemoTaxiPicker } from "./demo/DemoTaxiPicker";

/** Landing page: mode picker (Passenger / Redat). */
export function HomeModes() {
  const t = useT();
  const modes = [
    {
      href: "/passenger",
      title: t.common.passenger,
      body: t.home.passengerBody,
      tone: "bg-blue-700",
    },
    {
      href: "/redat",
      title: t.common.redat,
      body: t.home.redatBody,
      tone: "bg-slate-950",
    },
  ];
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 px-6 py-14">
      <div className="space-y-4">
        <p className="text-sm font-semibold tracking-[0.12em] text-blue-700">
          {t.home.eyebrow}
        </p>
        <h1 className="text-4xl font-semibold tracking-tight text-balance text-slate-950 sm:text-5xl">
          {t.home.title}
        </h1>
        <p className="max-w-2xl text-lg leading-relaxed text-slate-600">{t.home.intro}</p>
      </div>
      <DemoTaxiPicker />
      <div className="grid gap-4 sm:grid-cols-2">
        {modes.map((m) => (
          <Link
            key={m.href}
            href={m.href}
            className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <span className={`mb-4 block h-1.5 w-10 rounded-full ${m.tone}`} />
            <h2 className="text-xl font-semibold text-slate-950">{m.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{m.body}</p>
            <p className="mt-4 text-sm font-semibold text-blue-700 group-hover:underline">
              {t.home.open(m.title)}
            </p>
          </Link>
        ))}
      </div>
      <ScrollHint target="window" placement="page" />
    </div>
  );
}
