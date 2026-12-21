/** Formatting and validation helpers for the UI. All values are mock. */

export function formatETB(amount: number): string {
  return `${amount.toLocaleString("en-US")} ETB`;
}

/** Taxi codes like "AA-4182" or "ADD-1042". IDs are opaque; this is a UI hint only. */
export const TAXI_CODE_PATTERN = /^[A-Z]{2,3}-\d{4}$/;

export function normalizeTaxiCode(raw: string): string {
  return raw.trim().toUpperCase();
}

export function isValidTaxiCode(code: string): boolean {
  return TAXI_CODE_PATTERN.test(code);
}

/** Mock Ethiopian mobile number in E.164, e.g. "+251900000000". */
export const PHONE_PATTERN = /^\+251[79]\d{8}$/;

export function isValidMockPhone(phone: string): boolean {
  return PHONE_PATTERN.test(phone);
}

/** Whole-birr, non-negative integer parse; returns null for anything else. */
export function parseWholeBirr(raw: string): number | null {
  if (!/^\d+$/.test(raw.trim())) return null;
  const n = Number(raw.trim());
  return Number.isSafeInteger(n) ? n : null;
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Addis_Ababa",
  });
}
