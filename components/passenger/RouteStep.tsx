"use client";

import { ROUTES, getRoute } from "@/lib/routes";
import type { TariffQuote } from "@/lib/tariff";
import { useT } from "@/lib/useI18n";
import { RouteMap } from "./RouteMap";
import { Panel } from "./SlideShell";

/** Step 02: route, origin/destination stops and the per-seat tariff. */
export function RouteStep({
  routeId,
  routeLocked,
  origins,
  destinations,
  originStop,
  destinationStop,
  fareETB,
  quote,
  distanceDraft,
  onDistance,
  onRoute,
  onOrigin,
  onDestination,
}: {
  routeId: string;
  routeLocked: boolean;
  origins: string[];
  destinations: string[];
  originStop: string;
  destinationStop: string;
  fareETB: number | null;
  quote: TariffQuote;
  distanceDraft: string;
  onDistance: (value: string) => void;
  onRoute: (id: string) => void;
  onOrigin: (s: string) => void;
  onDestination: (s: string) => void;
}) {
  const t = useT();
  const stops = getRoute(routeId)?.stops ?? [];
  const oi = stops.indexOf(originStop);
  const di = stops.indexOf(destinationStop);

  return (
    <div className="space-y-3">
      <Panel>
        <div className="mb-3 inline-flex max-w-full items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-800">
          <span className="truncate">{originStop ? t.common.stop(originStop) : "—"}</span>
          <span className="text-slate-400" aria-hidden>→</span>
          <span className="truncate">{destinationStop ? t.common.stop(destinationStop) : "—"}</span>
        </div>

        <h3 className="mb-2 text-sm font-semibold text-slate-950">{t.route.mapTitle}</h3>
        <RouteMap stops={stops} originStop={originStop} destinationStop={destinationStop} />

        <h3 className="mb-2 mt-4 text-sm font-semibold text-slate-950">{t.route.stopsTitle}</h3>
        <ol className="relative ml-2 border-l-2 border-slate-200">
          {stops.map((s, i) => {
            const inTrip = oi >= 0 && di >= 0 && i >= oi && i <= di;
            const role = i === oi ? t.route.start : i === di ? t.route.destination : null;
            return (
              <li key={s} className="relative pb-3 pl-5 last:pb-0">
                <span
                  className={`absolute -left-[7px] top-1.5 size-3 rounded-full border-2 ${
                    role ? "border-blue-800 bg-blue-800" : inTrip ? "border-blue-800 bg-white" : "border-slate-300 bg-white"
                  }`}
                  aria-hidden
                />
                <span className={`text-sm ${role ? "font-semibold text-slate-950" : "text-slate-500"}`}>
                  {t.common.stop(s)}
                  {role && <span className="ml-1 font-normal text-slate-500">({role})</span>}
                </span>
              </li>
            );
          })}
        </ol>

        <div className="mt-4 space-y-3 border-t border-slate-100 pt-3">
          <PillGroup label={t.route.from} options={origins} value={originStop} onChange={onOrigin} />
          <PillGroup label={t.route.to} options={destinations} value={destinationStop} onChange={onDestination} />
        </div>

        <label htmlFor="trip-distance" className="mt-4 block text-sm font-medium text-slate-800">
          {t.route.distanceLabel}
          <input
            id="trip-distance"
            type="number"
            min="0"
            max="20"
            step="any"
            inputMode="decimal"
            value={distanceDraft}
            onChange={(e) => onDistance(e.target.value)}
            placeholder={t.route.distancePlaceholder}
            className="mt-1 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-base"
          />
        </label>
        <p className="mt-1 text-xs text-slate-500">{t.route.distanceNote}</p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl bg-blue-50 px-3 py-2.5">
          <span className="flex items-center gap-2 text-sm text-blue-950">
            <TicketIcon />
            {t.route.baseTariff}
          </span>
          <span className="text-sm font-semibold tabular-nums text-blue-950">
            {fareETB !== null ? t.route.perSeat(t.common.money(fareETB)) : distanceDraft === "" ? t.route.enterDistance : quote.status === "needs_api_rate" ? t.route.needsApiRate : quote.status === "out_of_range" ? t.route.outOfRange : t.route.invalidDistance}
          </span>
        </div>
        <p className="mt-1.5 text-[11px] text-slate-400">{t.route.tariffNote}</p>
      </Panel>

      <Panel>
        <h3 className="mb-2 text-sm font-semibold text-slate-950">{t.route.changeRoute}</h3>
        <div className="grid gap-2">
          {ROUTES.map((r) => {
            const active = r.routeId === routeId;
            return (
              <button
                key={r.routeId}
                type="button"
                disabled={routeLocked && !active}
                onClick={() => onRoute(r.routeId)}
                aria-pressed={active}
                className={`rounded-xl border px-3 py-2 text-left text-sm transition disabled:opacity-40 ${
                  active ? "border-blue-700 bg-blue-50 ring-1 ring-blue-700" : "border-slate-200 hover:border-blue-300"
                }`}
              >
                {r.stops.map(t.common.stop).join(" → ")}
              </button>
            );
          })}
        </div>
        {routeLocked && <p className="mt-2 text-xs text-slate-500">{t.route.locked}</p>}
      </Panel>
    </div>
  );
}

function PillGroup({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  const t = useT();
  return (
    <div role="radiogroup" aria-label={label}>
      <p className="mb-1.5 text-xs font-medium text-slate-500">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => {
          const active = o === value;
          return (
            <button
              key={o}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(o)}
              className={`rounded-full border px-3 py-1.5 text-sm transition ${
                active
                  ? "border-blue-700 bg-blue-700 text-white"
                  : "border-slate-300 bg-white text-slate-700 hover:border-blue-400"
              }`}
            >
              {t.common.stop(o)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function TicketIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4 text-blue-800" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
      <path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v8a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2V8Z" />
      <path d="M13 6v12" strokeDasharray="2 2" />
    </svg>
  );
}
