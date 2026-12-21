"use client";

import { MockQR, PAYMENT_METHODS } from "@/components/ui";
import type { PaymentMethod, PayoutMethod, SeatId } from "@/lib/contracts";
import { formatETB, isValidMockPhone, parseWholeBirr } from "@/lib/format";
import { OfflineBalanceIndicator } from "./OfflineBalanceIndicator";
import { Panel } from "./SlideShell";

export interface CashDraft {
  cashReceived: string;
  recipientPhone: string;
  payoutMethod: PayoutMethod;
}

const NOTES = [50, 100, 200];

/** Step 04: review, tariff agreement, payment method and cash change. */
export function PayStep({
  seats,
  fareETB,
  totalETB,
  agreed,
  onAgree,
  method,
  onMethod,
  cash,
  onCash,
  online,
  offlineBalanceETB,
  queuedCount,
  qrSeed,
  simulateFailure,
  onSimulateFailure,
}: {
  seats: SeatId[];
  fareETB: number | null;
  totalETB: number;
  agreed: boolean;
  onAgree: (v: boolean) => void;
  method: PaymentMethod;
  onMethod: (m: PaymentMethod) => void;
  cash: CashDraft;
  onCash: (c: CashDraft) => void;
  online: boolean;
  offlineBalanceETB: number;
  queuedCount: number;
  qrSeed: string;
  simulateFailure: boolean;
  onSimulateFailure: (v: boolean) => void;
}) {
  const sorted = [...seats].sort((a, b) => a - b);
  return (
    <div className="space-y-3">
      <Panel>
        <h2 className="text-base font-semibold text-slate-950">Review &amp; Pay</h2>
        <div className="mt-1 flex items-baseline justify-between gap-3 text-sm">
          <span className="font-medium text-slate-800">
            {sorted.length} seat{sorted.length === 1 ? "" : "s"}
            {sorted.length > 0 && ` (Seat ${sorted.join(", ")})`}
          </span>
          <span className="text-lg font-semibold tabular-nums text-slate-950">{formatETB(totalETB)}</span>
        </div>
        {fareETB !== null && sorted.length > 1 && (
          <p className="text-xs text-slate-500">
            {sorted.length} × {formatETB(fareETB)}
          </p>
        )}

        <label className="mt-3 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-800">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => onAgree(e.target.checked)}
            className="mt-0.5 size-4 accent-blue-700"
          />
          <span>
            I agree to the listed tariff of <b className="tabular-nums">{formatETB(totalETB)}</b>
            <span className="block text-[11px] text-slate-500">
              Prototype tariff from the route fixture, not an official government fare.
            </span>
          </span>
        </label>

        <h3 className="mb-2 mt-4 text-sm font-semibold text-slate-950">Payment Method</h3>
        <div role="radiogroup" aria-label="Payment method" className="space-y-2">
          {PAYMENT_METHODS.map((m) => {
            const active = m.id === method;
            return (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onMethod(m.id)}
                className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                  active
                    ? "border-blue-700 bg-blue-50 ring-1 ring-blue-700"
                    : "border-slate-200 bg-white hover:border-blue-300"
                }`}
              >
                <MethodIcon method={m.id} />
                <span className="flex-1">
                  <span className="block text-sm font-semibold text-slate-950">{m.label}</span>
                  <span className="block text-[11px] text-slate-500">{m.hint}</span>
                </span>
                <span
                  className={`size-4 rounded-full border-2 ${active ? "border-blue-700 bg-blue-700 ring-2 ring-inset ring-white" : "border-slate-300"}`}
                  aria-hidden
                />
              </button>
            );
          })}
        </div>

        {method === "bank_qr" && online && (
          <div className="mt-3 flex items-center gap-3 rounded-xl bg-slate-50 p-3">
            <MockQR seed={qrSeed} size={84} />
            <p className="text-xs text-slate-600">
              Mock merchant QR for this taxi. Paying simulates your bank app scanning it.
            </p>
          </div>
        )}

        {method === "cash" && <CashChange totalETB={totalETB} cash={cash} onCash={onCash} />}

        {method !== "cash" && online && (
          <label className="mt-3 flex items-center gap-2 text-xs text-slate-500">
            <input
              type="checkbox"
              checked={simulateFailure}
              onChange={(e) => onSimulateFailure(e.target.checked)}
              className="accent-blue-700"
            />
            Simulate a declined payment
          </label>
        )}
      </Panel>

      <OfflineBalanceIndicator online={online} balanceETB={offlineBalanceETB} queuedCount={queuedCount} />
      {method !== "cash" && !online && offlineBalanceETB < totalETB && (
        <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-800">
          Offline balance is below {formatETB(totalETB)}. Top up or reconnect.
        </p>
      )}
    </div>
  );
}

function CashChange({
  totalETB,
  cash,
  onCash,
}: {
  totalETB: number;
  cash: CashDraft;
  onCash: (c: CashDraft) => void;
}) {
  const received = parseWholeBirr(cash.cashReceived);
  const change = received !== null && received >= totalETB ? received - totalETB : null;
  const phoneOk = isValidMockPhone(cash.recipientPhone);

  return (
    <div className="mt-3 space-y-3 rounded-xl bg-slate-50 p-3">
      <div>
        <label htmlFor="cash-received" className="text-xs font-medium text-slate-600">
          Cash you hand the Weyala (ETB)
        </label>
        <div className="mt-1 flex gap-2">
          <input
            id="cash-received"
            inputMode="numeric"
            value={cash.cashReceived}
            onChange={(e) => onCash({ ...cash, cashReceived: e.target.value })}
            className="w-24 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums"
          />
          {NOTES.map((n) => (
            <button
              key={n}
              type="button"
              disabled={n < totalETB}
              onClick={() => onCash({ ...cash, cashReceived: String(n) })}
              className="rounded-lg border border-slate-300 bg-white px-3 text-sm tabular-nums disabled:opacity-30"
            >
              {n}
            </button>
          ))}
        </div>
        {received !== null && received < totalETB && (
          <p className="mt-1 text-xs text-rose-600">Cash must cover {formatETB(totalETB)}.</p>
        )}
      </div>

      {change !== null && change > 0 && (
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <label className="text-xs font-medium text-slate-600">
            Digital change to (mock number)
            <input
              value={cash.recipientPhone}
              onChange={(e) => onCash({ ...cash, recipientPhone: e.target.value.trim() })}
              inputMode="tel"
              placeholder="+251900000000"
              className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 font-mono text-sm ${
                cash.recipientPhone && !phoneOk ? "border-rose-300" : "border-slate-300"
              }`}
            />
          </label>
          <label className="text-xs font-medium text-slate-600">
            Via
            <select
              value={cash.payoutMethod}
              onChange={(e) => onCash({ ...cash, payoutMethod: e.target.value as PayoutMethod })}
              className="mt-1 block rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm"
            >
              <option value="telebirr">Telebirr</option>
              <option value="wallet">Wallet</option>
            </select>
          </label>
          {cash.recipientPhone && !phoneOk && (
            <p className="col-span-2 text-xs text-rose-600">Use +251 then 9 digits starting with 7 or 9.</p>
          )}
        </div>
      )}

      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-3 text-sm">
        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-widest text-slate-400">
          Digital change receipt
        </p>
        <Row label="Fare total" value={formatETB(totalETB)} />
        <Row label="Cash received" value={received !== null ? formatETB(received) : "—"} />
        <Row label="Change due" value={change !== null ? formatETB(change) : "—"} strong />
        {change !== null && change > 0 && (
          <Row
            label="To"
            value={`${cash.recipientPhone || "—"} · ${cash.payoutMethod === "telebirr" ? "Telebirr" : "Wallet"}`}
          />
        )}
        {change === 0 && <p className="mt-1 text-xs text-slate-500">Exact cash, no change due.</p>}
      </div>
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-3 py-0.5">
      <span className="text-slate-500">{label}</span>
      <span className={`tabular-nums ${strong ? "font-semibold text-slate-950" : "text-slate-800"}`}>{value}</span>
    </div>
  );
}

/** Generic method glyphs (not provider logos). */
function MethodIcon({ method }: { method: PaymentMethod }) {
  const common = "size-9 shrink-0 rounded-lg p-1.5";
  if (method === "telebirr")
    return (
      <svg viewBox="0 0 24 24" className={`${common} bg-sky-100 text-sky-700`} fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
        <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
        <path d="M10 18h4" />
      </svg>
    );
  if (method === "cbe_birr")
    return (
      <svg viewBox="0 0 24 24" className={`${common} bg-violet-100 text-violet-700`} fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M14.5 9.5c-.5-1-1.4-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1.1 0-2-.5-2.5-1.5M12 6.5v11" />
      </svg>
    );
  if (method === "bank_qr")
    return (
      <svg viewBox="0 0 24 24" className={`${common} bg-slate-100 text-slate-700`} fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
        <path d="M3 10 12 4l9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" className={`${common} bg-emerald-100 text-emerald-700`} fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
      <rect x="2.5" y="6" width="19" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.5" />
    </svg>
  );
}
