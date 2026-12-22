"use client";

import { useState } from "react";
import { MockQR } from "@/components/ui";
import { isValidTaxiCode, normalizeTaxiCode } from "@/lib/format";
import { useT } from "@/lib/useI18n";
import { Panel } from "./SlideShell";

const RECENT_CODES = ["AA-4182", "ADD-1042"];
const DEFAULT_SCAN_CODE = "AA-4182";

/** Step 01: scan the taxi's QR (simulated) or type its code. */
export function BoardTaxiStep({
  draft,
  onDraft,
  boardedCode,
  onScanned,
  scanCode = DEFAULT_SCAN_CODE,
}: {
  draft: string;
  onDraft: (v: string) => void;
  boardedCode: string | null;
  onScanned: (code: string) => void;
  /** The plate on the simulated QR (the shared demo taxi's, when joined). */
  scanCode?: string;
}) {
  const t = useT();
  const [scanning, setScanning] = useState(false);
  const code = normalizeTaxiCode(draft);
  const invalid = draft.trim() !== "" && !isValidTaxiCode(code);

  function simulateScan() {
    setScanning(true);
    setTimeout(() => {
      setScanning(false);
      onScanned(scanCode);
    }, 1100);
  }

  return (
    <Panel>
      <h2 className="mb-3 text-base font-semibold text-slate-950">{t.board.title}</h2>

      {/* Simulated camera viewfinder */}
      <button
        type="button"
        onClick={simulateScan}
        disabled={scanning}
        aria-label={t.board.scanAria}
        className="relative block aspect-[4/4.6] w-full overflow-hidden rounded-xl bg-gradient-to-b from-slate-700 via-slate-800 to-blue-950"
      >
        {/* Minibus window silhouette */}
        <span className="absolute inset-x-0 top-[14%] h-[34%] bg-slate-600/60" aria-hidden />
        <span className="absolute inset-x-0 bottom-0 h-[22%] bg-blue-900/80" aria-hidden />
        <span className="absolute inset-x-[8%] top-[18%] h-[26%] rounded-md bg-slate-400/20" aria-hidden />

        {/* QR plate */}
        <span className="absolute left-1/2 top-1/2 grid -translate-x-1/2 -translate-y-1/2 place-items-center gap-1 rounded-md bg-white p-2 shadow-lg">
          <MockQR seed={scanCode} size={96} label={t.board.qrAria} />
          <span className="font-mono text-[11px] font-bold tracking-wider text-slate-900">
            {scanCode}
          </span>
        </span>

        {/* Viewfinder brackets */}
        <span className="pointer-events-none absolute left-1/2 top-1/2 size-[62%] -translate-x-1/2 -translate-y-1/2" aria-hidden>
          <span className="absolute left-0 top-0 h-6 w-6 rounded-tl-lg border-l-4 border-t-4 border-sky-300" />
          <span className="absolute right-0 top-0 h-6 w-6 rounded-tr-lg border-r-4 border-t-4 border-sky-300" />
          <span className="absolute bottom-0 left-0 h-6 w-6 rounded-bl-lg border-b-4 border-l-4 border-sky-300" />
          <span className="absolute bottom-0 right-0 h-6 w-6 rounded-br-lg border-b-4 border-r-4 border-sky-300" />
          {scanning && (
            <span className="absolute inset-x-2 top-1/2 h-0.5 animate-pulse bg-sky-300 shadow-[0_0_12px_2px] shadow-sky-300" />
          )}
        </span>

        <span className="absolute inset-x-0 bottom-3 px-3 text-center text-xs font-medium text-white/90">
          {scanning
            ? t.board.scanning
            : boardedCode
              ? t.board.boarded(boardedCode)
              : t.board.tapToScan}
        </span>
      </button>

      <label htmlFor="taxi-code" className="mt-4 block text-xs font-medium text-slate-600">
        {t.board.orEnter}
      </label>
      <input
        id="taxi-code"
        value={draft}
        onChange={(e) => onDraft(e.target.value)}
        placeholder="AA-4182"
        autoCapitalize="characters"
        autoComplete="off"
        className={`mt-1 w-full rounded-xl border bg-white px-3 py-2.5 font-mono text-sm uppercase outline-none focus:ring-2 focus:ring-blue-600 ${
          invalid ? "border-rose-300" : "border-slate-300"
        }`}
      />
      {invalid && <p className="mt-1 text-xs text-rose-600">{t.board.invalid}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        {t.board.recent}
        {[scanCode, ...RECENT_CODES.filter((c) => c !== scanCode)].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => onDraft(c)}
            className="rounded-full border border-slate-200 px-2.5 py-1 font-mono text-slate-700 hover:border-blue-400"
          >
            {c}
          </button>
        ))}
      </div>
    </Panel>
  );
}
