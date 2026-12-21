"use client";

import { useState } from "react";
import { Card } from "@/components/ui";
import { isValidTaxiCode, normalizeTaxiCode } from "@/lib/format";

const RECENT_CODES = ["AA-4182", "ADD-1042"];

/** Board a taxi by typing its code or a simulated QR scan. */
export function BoardingSelector({
  taxiCode,
  onBoard,
}: {
  taxiCode: string;
  onBoard: (code: string) => void;
}) {
  const [draft, setDraft] = useState(taxiCode);
  const [scanning, setScanning] = useState(false);
  const code = normalizeTaxiCode(draft);
  const valid = isValidTaxiCode(code);

  function simulateScan() {
    setScanning(true);
    setTimeout(() => {
      setScanning(false);
      setDraft("AA-4182");
      onBoard("AA-4182");
    }, 900);
  }

  return (
    <Card
      step={1}
      title="Board a taxi"
      aside={
        <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-xs font-semibold text-emerald-800">
          {taxiCode}
        </span>
      }
    >
      <div className="flex gap-2">
        <button
          type="button"
          onClick={simulateScan}
          disabled={scanning}
          className="flex shrink-0 items-center gap-2 rounded-xl bg-slate-950 px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
        >
          <QrIcon />
          {scanning ? "Scanning…" : "Scan QR"}
        </button>
        <form
          className="flex flex-1 gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) onBoard(code);
          }}
        >
          <label className="sr-only" htmlFor="taxi-code">
            Taxi code
          </label>
          <input
            id="taxi-code"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="AA-4182"
            autoCapitalize="characters"
            className={`w-full min-w-0 rounded-xl border px-3 py-2 font-mono text-sm uppercase outline-none focus:ring-2 focus:ring-emerald-500 ${
              draft && !valid ? "border-rose-300" : "border-slate-300"
            }`}
          />
          <button
            type="submit"
            disabled={!valid || code === taxiCode}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-medium text-slate-800 disabled:opacity-40"
          >
            Board
          </button>
        </form>
      </div>
      {draft && !valid && (
        <p className="mt-2 text-xs text-rose-600">Use the code on the taxi, e.g. AA-4182.</p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        Recent:
        {RECENT_CODES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => {
              setDraft(c);
              onBoard(c);
            }}
            className="rounded-full border border-slate-200 px-2.5 py-1 font-mono text-slate-700 hover:border-slate-400"
          >
            {c}
          </button>
        ))}
      </div>
    </Card>
  );
}

function QrIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M3 7V4a1 1 0 0 1 1-1h3M17 3h3a1 1 0 0 1 1 1v3M21 17v3a1 1 0 0 1-1 1h-3M7 21H4a1 1 0 0 1-1-1v-3" />
      <path d="M7 12h10" />
    </svg>
  );
}
