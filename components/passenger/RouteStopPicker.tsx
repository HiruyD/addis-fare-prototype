"use client";

import { Card } from "@/components/ui";
import type { SeatId, SeatState } from "@/lib/contracts";
import { formatETB } from "@/lib/format";
import {
  ROUTES,
  destinationsFor,
  findFare,
  originsFor,
  routeLabel,
} from "@/lib/routes";

/** Route, origin/destination stops, seat, and the ETB tariff preview. */
export function RouteStopPicker({
  routeId,
  routeLocked,
  originStop,
  destinationStop,
  seatId,
  seats,
  onRoute,
  onOrigin,
  onDestination,
  onSeat,
}: {
  routeId: string;
  routeLocked: boolean;
  originStop: string;
  destinationStop: string;
  seatId: SeatId | null;
  seats: SeatState[];
  onRoute: (routeId: string) => void;
  onOrigin: (stop: string) => void;
  onDestination: (stop: string) => void;
  onSeat: (seatId: SeatId) => void;
}) {
  const origins = originsFor(routeId);
  const destinations = destinationsFor(routeId, originStop);
  const fare = findFare(routeId, originStop, destinationStop);

  return (
    <Card step={2} title="Route, stop & seat">
      <div className="space-y-3">
        <div className="grid gap-2 sm:grid-cols-2">
          {ROUTES.map((r) => {
            const active = r.routeId === routeId;
            return (
              <button
                key={r.routeId}
                type="button"
                disabled={routeLocked && !active}
                onClick={() => onRoute(r.routeId)}
                className={`rounded-xl border px-3 py-2 text-left text-sm transition disabled:opacity-40 ${
                  active
                    ? "border-emerald-500 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-500"
                    : "border-slate-200 hover:border-slate-400"
                }`}
              >
                <span className="block font-medium">{routeLabel(r)}</span>
                <span className="font-mono text-[11px] text-slate-500">{r.routeId}</span>
              </button>
            );
          })}
        </div>
        {routeLocked && (
          <p className="text-xs text-slate-500">
            Route is locked while seats are occupied on this taxi.
          </p>
        )}

        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
          <StopSelect
            label="From"
            value={originStop}
            options={origins}
            onChange={onOrigin}
          />
          <span className="pb-2.5 text-slate-400" aria-hidden>
            →
          </span>
          <StopSelect
            label="To"
            value={destinationStop}
            options={destinations}
            onChange={onDestination}
          />
        </div>

        <div>
          <p className="mb-1.5 text-xs font-medium text-slate-600">Seat</p>
          <div className="grid grid-cols-7 gap-1.5">
            {seats.map((s) => {
              const free = s.status === "empty";
              const active = s.seatId === seatId;
              return (
                <button
                  key={s.seatId}
                  type="button"
                  disabled={!free}
                  onClick={() => onSeat(s.seatId)}
                  aria-pressed={active}
                  aria-label={`Seat ${s.seatId}${free ? "" : " (taken)"}`}
                  className={`aspect-square rounded-lg border text-sm font-semibold tabular-nums transition ${
                    active
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : free
                        ? "border-slate-200 text-slate-700 hover:border-slate-400"
                        : "border-slate-100 bg-slate-100 text-slate-300 line-through"
                  }`}
                >
                  {s.seatId}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-slate-950 px-4 py-3 text-white">
          <div>
            <p className="text-[11px] uppercase tracking-widest text-slate-400">Tariff</p>
            <p className="text-sm text-slate-300">
              {originStop && destinationStop
                ? `${originStop} → ${destinationStop}`
                : "Choose your stops"}
            </p>
          </div>
          <p className="text-2xl font-semibold tabular-nums">
            {fare ? formatETB(fare.amountETB) : "—"}
          </p>
        </div>
        <p className="text-[11px] text-slate-400">
          Illustrative prototype tariffs from data/mock-routes.json, not official fares.
        </p>
      </div>
    </Card>
  );
}

function StopSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  return (
    <label className="block text-xs font-medium text-slate-600">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950"
      >
        <option value="" disabled>
          Select stop
        </option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}
