/**
 * Display names for fixture stops in Ethiopic script. Wire values stay the
 * English stop names from data/mock-routes.json. Latin-script locales (Oromo,
 * Somali, Afar) show the fixture names as-is.
 *
 * Note: "Arat Kilo" (አራት ኪሎ) is a place name, not a distance.
 */

/** Amharic spellings. */
export const STOPS_ETHIOPIC: Record<string, string> = {
  // East–West core
  "Tor Hailoch": "ጦር ኃይሎች",
  Mexico: "ሜክሲኮ",
  "Meskel Square": "መስቀል አደባባይ",
  Kazanchis: "ካዛንቺስ",
  Megenagna: "መገናኛ",
  // Bole / airport strip
  "Bole Michael": "ቦሌ ሚካኤል",
  "Bole (Medhanealem)": "ቦሌ (መድኃኔዓለም)",
  "Edna Mall": "ኤድና ሞል",
  Atlas: "አትላስ",
  Urael: "ኡራኤል",
  Stadium: "ስታዲየም",
  // North–south market / industrial
  Merkato: "መርካቶ",
  Gotera: "ጎተራ",
  Kera: "ቄራ",
  Saris: "ሳሪስ",
  Kality: "ቃሊቲ",
  // Historic & eastern hub
  Piassa: "ፒያሳ",
  "Arat Kilo": "አራት ኪሎ",
  Ambassador: "አምባሳደር",
  CMC: "ሲኤምሲ",
  Ayat: "አያት",
};

/**
 * Tigrinya spellings: same place names, but Tigrinya writes a word-initial
 * "a" with ኣ rather than አ. DRAFT: confirm with a native speaker.
 */
export const STOPS_TIGRINYA: Record<string, string> = {
  ...STOPS_ETHIOPIC,
  "Meskel Square": "መስቀል ኣደባባይ",
  Atlas: "ኣትላስ",
  "Arat Kilo": "ኣራት ኪሎ",
  Ambassador: "ኣምባሳደር",
  Ayat: "ኣያት",
};
