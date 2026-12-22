/**
 * Seat labels per script. Seats 1–15 show their number. Bonus seats show
 * B1 / B2 in Latin-script locales and ት 1 / ት 2 (ትርፍ, "extra") in
 * Ethiopic-script locales (Amharic, Tigrinya).
 */
import type { SeatId } from "@/lib/contracts";

export const seatLabelLatin = (id: SeatId): string => String(id);

export const seatLabelEthiopic = (id: SeatId): string =>
  id === "B1" ? "ት 1" : id === "B2" ? "ት 2" : String(id);
