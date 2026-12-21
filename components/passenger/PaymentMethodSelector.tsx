"use client";

import { Card, MockQR, PAYMENT_METHODS } from "@/components/ui";
import type { PaymentMethod, PayoutMethod } from "@/lib/contracts";
import { formatETB, isValidMockPhone, parseWholeBirr } from "@/lib/format";

export interface CashDraft {
  cashReceived: string;
  recipientPhone: string;
  payoutMethod: PayoutMethod;
}

const NOTES = [10, 50, 100, 200];

/** Payment method grid + the cash-with-digital-change preview. */
export function PaymentMethodSelector({
  method,
  onMethod,
  fareETB,
  cash,
  onCash,
  online,
  offlineBalanceETB,
  qrSeed,
}: {
  method: PaymentMethod;
  onMethod: (m: PaymentMethod) => void;
  fareETB: number | null;
  cash: CashDraft;
  onCash: (c: CashDraft) => void;
  online: boolean;
  offlineBalanceETB: number;
  qrSeed: string;
}) {
  return (
    <Card step={3} title="Pay">
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Payment method">
        {PAYMENT_METHODS.map((m) => {
          const active = m.id === method;
          return (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onMethod(m.id)}
              className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                active
                  ? "border-slate-950 ring-1 ring-slate-950"
                  : "border-slate-200 hover:border-slate-400"
              }`}
            >
              <span className={`size-8 shrink-0 rounded-lg ${m.swatch}`} aria-hidden />
              <span>
                <span className="block text-sm font-semibold text-slate-950">{m.label}</span>
                <span className="block text-[11px] text-slate-500">{m.hint}</span>
              </span>
            </button>
          );
        })}
      </div>

      {method !== "cash" && !online && (
        <p
          className={`mt-3 rounded-lg px-3 py-2 text-xs ${
            fareETB !== null && offlineBalanceETB < fareETB
              ? "bg-rose-50 text-rose-800"
              : "bg-amber-50 text-amber-900"
          }`}
        >
          Offline: this fare will be paid from your offline balance (
          {formatETB(offlineBalanceETB)}) and confirmed when you reconnect.
        </p>
      )}

      {method === "bank_qr" && online && (
        <div className="mt-3 flex items-center gap-4 rounded-xl bg-slate-50 p-3">
          <MockQR seed={qrSeed} size={96} />
          <p className="text-xs text-slate-600">
            Mock merchant QR for this taxi. In the prototype, tapping Pay simulates your bank
            app scanning it.
          </p>
        </div>
      )}

      {method === "cash" && <CashChangePanel fareETB={fareETB} cash={cash} onCash={onCash} />}
    </Card>
  );
}

function CashChangePanel({
  fareETB,
  cash,
  onCash,
}: {
  fareETB: number | null;
  cash: CashDraft;
  onCash: (c: CashDraft) => void;
}) {
  const received = parseWholeBirr(cash.cashReceived);
  const enough = received !== null && fareETB !== null && received >= fareETB;
  const change = enough ? received - fareETB : null;
  const phoneOk = isValidMockPhone(cash.recipientPhone);

  return (
    <div className="mt-3 space-y-3 rounded-xl bg-slate-50 p-3">
      <div>
        <label htmlFor="cash-received" className="text-xs font-medium text-slate-600">
          Cash you hand over (ETB)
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
              disabled={fareETB !== null && n < fareETB}
              onClick={() => onCash({ ...cash, cashReceived: String(n) })}
              className="rounded-lg border border-slate-300 bg-white px-2.5 text-sm tabular-nums disabled:opacity-30"
            >
              {n}
            </button>
          ))}
        </div>
        {received !== null && fareETB !== null && received < fareETB && (
          <p className="mt-1 text-xs text-rose-600">Cash must cover the {formatETB(fareETB)} fare.</p>
        )}
      </div>

      {change !== null && change > 0 && (
        <>
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <label className="text-xs font-medium text-slate-600">
              Send change to (mock number)
              <input
                value={cash.recipientPhone}
                onChange={(e) => onCash({ ...cash, recipientPhone: e.target.value.trim() })}
                placeholder="+251900000000"
                inputMode="tel"
                className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 font-mono text-sm ${
                  cash.recipientPhone && !phoneOk ? "border-rose-300" : "border-slate-300"
                }`}
              />
            </label>
            <label className="text-xs font-medium text-slate-600">
              Via
              <select
                value={cash.payoutMethod}
                onChange={(e) =>
                  onCash({ ...cash, payoutMethod: e.target.value as PayoutMethod })
                }
                className="mt-1 block rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm"
              >
                <option value="telebirr">Telebirr</option>
                <option value="wallet">Wallet</option>
              </select>
            </label>
          </div>
          {cash.recipientPhone && !phoneOk && (
            <p className="text-xs text-rose-600">Use +251 then 9 digits starting with 7 or 9.</p>
          )}
        </>
      )}

      {/* Digital change receipt preview */}
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-3 text-sm">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-slate-400">
          Change receipt preview
        </p>
        <Row label="Fare" value={fareETB !== null ? formatETB(fareETB) : "—"} />
        <Row label="Cash received" value={received !== null ? formatETB(received) : "—"} />
        <Row
          label="Change due"
          value={change !== null ? formatETB(change) : "—"}
          strong
        />
        {change !== null && change > 0 && (
          <Row
            label="To"
            value={`${cash.recipientPhone || "—"} · ${cash.payoutMethod === "telebirr" ? "Telebirr" : "Wallet"}`}
          />
        )}
        {change === 0 && <p className="mt-1 text-xs text-slate-500">Exact cash — no change due.</p>}
      </div>
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-3 py-0.5">
      <span className="text-slate-500">{label}</span>
      <span className={`tabular-nums ${strong ? "font-semibold text-slate-950" : "text-slate-800"}`}>
        {value}
      </span>
    </div>
  );
}
