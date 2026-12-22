/**
 * Centralized UI dictionary: English (`en`) and Amharic (`am`).
 *
 * `am` is typed as `Dict` (= typeof `en`), so TypeScript fails the build if a
 * key is missing or extra in either language. Every user-facing string in the
 * app must come from here; never write UI copy inline in components.
 *
 * Wire values (stop names, enum strings, IDs) are never translated. Use the
 * display helpers here (`stop`, `method`, `fareStatus`, …) to render them.
 */
import { aa } from "@/lib/locales/aa";
import { om } from "@/lib/locales/om";
import { so } from "@/lib/locales/so";
import { seatLabelEthiopic, seatLabelLatin } from "@/lib/locales/seats";
import { STOPS_ETHIOPIC } from "@/lib/locales/stops";
import { ti } from "@/lib/locales/ti";
import type {
  FareStatus,
  PaymentMethod,
  PayoutMethod,
  SeatId,
  SeatStatus,
} from "@/lib/contracts";

export type Lang = "en" | "am" | "om" | "ti" | "so" | "aa";

/** Switcher order. `code` is the short chip label; `name` is the native name. */
export const LANG_INFO: readonly { lang: Lang; code: string; name: string; script: "latin" | "ethiopic" }[] = [
  { lang: "en", code: "EN", name: "English", script: "latin" },
  { lang: "am", code: "አማ", name: "አማርኛ", script: "ethiopic" },
  { lang: "om", code: "OM", name: "Afaan Oromoo", script: "latin" },
  { lang: "ti", code: "TI", name: "ትግርኛ", script: "ethiopic" },
  { lang: "so", code: "SO", name: "Soomaali", script: "latin" },
  { lang: "aa", code: "AA", name: "Qafar af", script: "latin" },
];
export const LANGS: readonly Lang[] = LANG_INFO.map((l) => l.lang);

// `|| 0` turns -0 into 0 so amounts never render as "-0".
const num = (n: number) => (n || 0).toLocaleString("en-US");

const en = {
  meta: {
    htmlLang: "en",
    home: "iRedat Prototype",
    passenger: "Passenger · iRedat",
    redat: "Redat · iRedat",
  },
  common: {
    appName: "iRedat",
    appInitials: "iR",
    mock: "Mock",
    passenger: "Passenger",
    redat: "Redat",
    language: "Language",
    mockNotice:
      "Prototype only: all fares, balances and transfers are simulated. No money moves.",
    money: (n: number) => `${num(n)} ETB`,
    seat: (id: SeatId) => `Seat ${seatLabelLatin(id)}`,
    /** Short label drawn on the seat itself: 1–15, B1, B2. */
    seatLabel: (id: SeatId) => seatLabelLatin(id),
    stop: (name: string) => name,
    trip: (from: string, to: string) => `${from} → ${to}`,
    close: "Close",
  },
  method: {
    telebirr: { label: "Telebirr", hint: "Mobile wallet" },
    cbe_birr: { label: "CBE Birr", hint: "CBE mobile wallet" },
    bank_qr: { label: "Mobile Banking", hint: "Bank app · QR" },
    cash: { label: "Cash", hint: "Change sent digitally" },
  } satisfies Record<PaymentMethod, { label: string; hint: string }>,
  payout: {
    telebirr: "Telebirr",
    wallet: "Wallet",
  } satisfies Record<PayoutMethod, string>,
  fareStatus: {
    pending: "Pending",
    paid: "Paid",
    failed: "Failed",
    queued: "Queued",
  } satisfies Record<FareStatus | "queued", string>,
  seatStatus: {
    empty: "Empty",
    pending: "Pending",
    paid_digital: "Paid · digital",
    paid_cash: "Paid · cash",
  } satisfies Record<SeatStatus, string>,
  home: {
    eyebrow: "iRedat · Prototype",
    title: "A simpler way to pay for a minibus ride.",
    intro:
      "Pick a mode. Open both in separate windows to watch a fare move from passenger to Redat. Every payment here is simulated.",
    passengerBody:
      "Board by taxi code, pick your stops and seats, and pay with Telebirr, CBE Birr, Mobile Banking or cash with digital change.",
    redatBody:
      "See the 15-seat manifest, hear fares land, mark drop-offs and send cash change to a phone.",
    open: (mode: string) => `Open ${mode} mode →`,
  },
  shell: {
    appBar: "iRedat",
    initials: "iR",
    back: "Back",
    progress: "Booking progress",
    done: "Done",
    stepOf: (i: number, n: number) => `Step ${i} of ${n}`,
    steps: ["Board Taxi", "Route & Destination", "Seat Selection", "Payment & Tariff"],
  },
  board: {
    title: "Scan QR or Enter Taxi Code",
    scanAria: "Simulate scanning the taxi QR code",
    scanning: "Scanning…",
    boarded: (code: string) => `Boarded ${code} ✓`,
    tapToScan: "Tap to simulate a scan",
    orEnter: "Or enter taxi code",
    invalid: "Use the code on the taxi, e.g. AA-4182.",
    recent: "Recent:",
    qrAria: "Mock QR code (not scannable)",
  },
  route: {
    mapTitle: "Route map",
    mapAria: (stops: string[]) => `Schematic map: ${stops.join(" to ")}`,
    schematic: "Schematic, not to scale",
    stopsTitle: "Destination Stops",
    start: "Start",
    destination: "Destination",
    from: "From",
    to: "To",
    baseTariff: "Base tariff",
    perSeat: (m: string) => `${m} per seat`,
    notListed: "Not a listed trip",
    tariffNote: "Provisional illustrative table, pending the live tariff service. Not an official fare.",
    needsApiRate: "No rate yet for this trip",
    needsApiRateNotice:
      "The provisional table has no rate for this trip yet. Checkout opens once the live tariff service provides one.",
    outOfRange: "This trip is beyond the provisional table",
    changeRoute: "Change route",
    locked: "This taxi already has passengers, so its route is fixed.",
  },
  seats: {
    title: "Select Your Seats",
    taxi: (code: string) => `Taxi ${code}`,
    perSeat: (m: string) => `${m} / seat`,
    driver: "Driver",
    available: "Available",
    selected: "Selected",
    occupied: "Occupied",
    seatAria: (id: SeatId, state: string) => `Seat ${seatLabelLatin(id)}, ${state}`,
    tapSeats: "Tap one or more seats",
    selectedCount: (n: number, total: string) =>
      `${n} seat${n === 1 ? "" : "s"} selected (${total})`,
  },
  pay: {
    title: "Review & Pay",
    seatsSummary: (n: number, list: SeatId[]) =>
      `${n} seat${n === 1 ? "" : "s"}${list.length ? ` (Seat ${list.map(seatLabelLatin).join(", ")})` : ""}`,
    times: (n: number, m: string) => `${n} × ${m}`,
    agree: (m: string) => `I agree to the listed tariff of ${m}`,
    agreeNote: "Provisional illustrative tariff, pending the live tariff service. Not an official fare.",
    methodTitle: "Payment Method",
    qrNote: "Mock merchant QR for this taxi. Paying simulates your bank app scanning it.",
    simulateDecline: "Simulate a declined payment",
    offlineLow: (m: string) => `Offline balance is below ${m}. Top up or reconnect.`,
    cashHand: "Cash you hand the Redat (ETB)",
    cashMustCover: (m: string) => `Cash must cover ${m}.`,
    changeTo: "Digital change to (mock number)",
    via: "Via",
    phoneInvalid: "Use +251 then 9 digits starting with 7 or 9.",
    receiptTitle: "Digital change receipt",
    fareTotal: "Fare total",
    cashReceived: "Cash received",
    changeDue: "Change due",
    to: "To",
    exact: "Exact cash, no change due.",
  },
  offline: {
    online: "Online",
    offline: "Offline: paying from stored balance",
    balance: "offline balance",
    queued: (n: number) =>
      `${n} fare${n === 1 ? "" : "s"} queued; settles when you reconnect`,
    topUp: "Top up +100 (mock)",
    simulate: "Simulate offline",
    reconnect: "Reconnect",
  },
  cta: {
    enterCode: "Enter a taxi code",
    chooseTrip: "Choose a listed trip",
    rateNeeded: "No rate yet for this trip",
    selectSeat: "Select at least one seat",
    agreeFirst: "Agree to the tariff to continue",
    cashCover: "Enter cash that covers the fare",
    phoneNeeded: "Enter a mock +251 number for change",
    offlineLow: "Offline balance too low",
    nextRoute: "Next: Select Route",
    nextSeats: "Next: Select Seats",
    confirm: "Confirm & Review Tariff",
    payCash: (m: string) => `Pay ${m} in Cash`,
    payVia: (m: string, method: string) => `Pay ${m} via ${method}`,
    bookMore: "Book more seats",
  },
  receipt: {
    paidTitle: "Paid (simulated)",
    paidDetail: "Show this to the Redat if asked.",
    failedTitle: "Payment failed",
    failedDetail: "Your seats were released. Try again.",
    offlineTitle: "Paid offline, waiting to sync",
    offlineDetail: "Confirms when you reconnect.",
    cashTitle: "Hand cash to the Redat",
    cashDetail: "Waiting for the Redat to accept…",
    processingTitle: "Processing",
    processingDetail: (method: string) => `Waiting for ${method} confirmation…`,
    taxi: "Taxi",
    trip: "Trip",
    method: "Method",
    time: "Time",
    cashGiven: "Cash given",
    change: "Change",
    changeStatus: "Change status",
    changeSent: "Marked sent (simulated)",
    changePending: "Pending; sent after the cash is accepted",
  },
  redat: {
    occupied: (n: number, total: number, pending: number) =>
      `${n}/${total} seats occupied · ${pending} awaiting payment`,
    voiceAlerts: "Voice alerts",
    voiceLang: "Voice language",
    amharic: "Amharic",
    english: "English",
    test: "Test",
    cashChange: "Cash & change",
    noAmharicVoice:
      "No Amharic voice is installed in this browser, so it reads the Amharic text with its default voice. Preview:",
    noSpeech: "This browser has no speech support; the visual alert still works.",
    dropped: (seat: SeatId, dest: string | null) =>
      `Drop-off · seat ${seatLabelLatin(seat)} is free${dest ? ` (${dest})` : ""}`,
    undo: "Undo",
    howTitle: "How to use",
    how: [
      "Tap a paid seat at drop-off to free it.",
      "Tap a yellow cash seat to accept the cash, then send the change from Cash & change.",
      "Tap an empty seat to record a walk-in cash fare.",
    ],
    recentTitle: "Recent fares",
    noFares: "No fares yet this shift.",
    reset: "Reset mock shift",
    resetConfirm: "Clear all seats and shift totals in this mock?",
  },
  manifest: {
    front: "Front",
    seatCount: (n: number) => `${n} seats`,
    driver: "Driver",
    hintDropOff: "Tap · drop-off",
    hintAccept: "Tap · accept cash",
    hintWalkIn: "+ cash fare",
    hintAwaiting: "Awaiting payment…",
  },
  banner: {
    landed: "Fare landed",
    dismiss: "Dismiss",
  },
  drawer: {
    title: "Cash & change",
    subtitle: "Cash in, digital change out",
    toAccept: "Cash to accept",
    handsYou: (m: string) => `Hands you ${m}`,
    exactCash: "Exact cash",
    toStop: (s: string) => `to ${s}`,
    decline: "Decline",
    accept: "Accept cash",
    walkInTitle: "Walk-in cash fare",
    seat: "Seat",
    trip: "Trip",
    cashReceived: "Cash received",
    changeToPhone: "Change to phone / wallet",
    payoutAria: "Payout method",
    changeDue: "Change due",
    noEmpty: "No empty seats",
    noTrips: "No trips on this route",
    cashMustCover: "Cash must cover the fare",
    enterPhone: "Enter a mock +251 number",
    record: "Record cash fare",
    recorded: (seat: SeatId, m: string) => `Seat ${seatLabelLatin(seat)}: ${m} cash recorded`,
    payoutsTitle: "Change payouts",
    noChange: "No change owed yet.",
    sent: "Marked sent (mock)",
    send: "Send (simulated)",
    acceptFirst: "Accept the cash first",
    breakdown: (cash: string, fare: string, seat: SeatId, payout: string) =>
      `${cash} − ${fare} · seat ${seatLabelLatin(seat)} · ${payout}`,
  },
  voice: {
    /** Spoken text; also shown as a preview. Methods are spelled for TTS. */
    method: {
      telebirr: "Telebirr",
      cbe_birr: "C B E Birr",
      bank_qr: "mobile banking",
      cash: "cash",
    } satisfies Record<PaymentMethod, string>,
    announce: (amount: number, method: string, seat: SeatId, dest: string) =>
      `${amount} birr received by ${method}. Seat ${seatLabelLatin(seat)}, to ${dest}.`,
  },
  trip: {
    title: "Change your trip",
    going: (dest: string) => `Going to ${dest}`,
    extend: "Extend trip",
    getOff: "Get off early",
    extendTitle: "Where to now?",
    earlyTitle: "Where are you getting off?",
    extra: (m: string) => `+${m}`,
    noExtra: "No extra fare",
    refund: (m: string) => `Refund ${m}`,
    noRefund: "No refund",
    noRate: "No rate yet",
    noStops: "No stops available",
    payWith: "Pay the difference with",
    refundTo: "Refund to",
    refundReversal: (method: string) => `${method} (reversal)`,
    refundCash: "Cash from the Redat",
    confirmExtend: (m: string, stop: string) => `Pay ${m} and extend to ${stop}`,
    confirmExtendFree: (stop: string) => `Extend to ${stop}`,
    confirmEarly: (stop: string) => `Get off at ${stop}`,
    cashToRedat: (m: string) => `Hand ${m} to the Redat; they confirm it.`,
    redatApproves: "The Redat approves the refund and frees your seat.",
    offlineBlocked: "Reconnect to pay the difference digitally",
    processing: "Processing…",
    cancel: "Cancel",
    waitingRedat: "Waiting for the Redat",
    extended: (from: string, to: string, m: string) => `Extended ${from} → ${to} · +${m}`,
    gotOff: (to: string, m: string) => `Got off at ${to} · refund ${m}`,
    gotOffNoRefund: (to: string) => `Got off at ${to} · no refund`,
    status: { pending_redat: "Pending", settled: "Settled" },
  },
  review: {
    badgeExtension: (m: string) => `Ext. +${m}`,
    badgeRefund: (m: string) => `Refund ${m}`,
    hint: "Tap · review",
    title: "Trip changes",
    extensionRow: (seat: SeatId, from: string, to: string) => `Seat ${seatLabelLatin(seat)} · extends ${from} → ${to}`,
    refundRow: (seat: SeatId, to: string, from: string) => `Seat ${seatLabelLatin(seat)} · got off at ${to} (booked to ${from})`,
    acceptCash: (m: string) => `Accept ${m} cash`,
    refundCash: (m: string) => `Pay ${m} cash`,
    refundDigital: (m: string, method: string) => `Reverse ${m} to ${method}`,
    note: "Refunds are logged separately from gross fares. Settling a refund frees the seat.",
  },
  scroll: {
    hint: "Scroll down to see more",
  },
  bonus: {
    name: "Bonus seat",
    reveal: (label: string) => `Show bonus seat ${label}`,
    hide: (label: string) => `Hide bonus seat ${label}`,
    hintReveal: "+ Bonus seat",
    hintHide: "Tap · hide",
    blocked: (label: string) => `Bonus seat ${label} is in use. Clear or settle it before hiding.`,
  },
  summary: {
    aria: "Shift summary",
    shift: (code: string) => `Shift · ${code}`,
    digital: "Digital",
    cash: "Cash",
    changeDue: "Change due",
    pending: "Pending",
    paid: (n: number) => `${n} paid`,
    toSend: (n: number) => `${n} to send`,
    pendingFares: "awaiting action",
    refunds: "Refunds",
    refundSplit: (cash: string, digital: string) => `${cash} cash · ${digital} digital`,
  },
};

export type Dict = typeof en;

const am: Dict = {
  meta: {
    htmlLang: "am",
    home: "አይ! ረዳት ሙከራ",
    passenger: "ተሳፋሪ · አይ! ረዳት",
    redat: "ረዳት · አይ! ረዳት",
  },
  common: {
    appName: "አይ! ረዳት",
    appInitials: "ረ",
    mock: "ሙከራ",
    passenger: "ተሳፋሪ",
    redat: "ረዳት",
    language: "ቋንቋ",
    mockNotice:
      "ሙከራ ብቻ፦ ሁሉም ክፍያዎች፣ ቀሪ ሂሳቦችና ዝውውሮች አስመሳይ ናቸው። ምንም ገንዘብ አይንቀሳቀስም።",
    money: (n: number) => `${num(n)} ብር`,
    seat: (id: SeatId) => `ወንበር ${seatLabelEthiopic(id)}`,
    seatLabel: (id: SeatId) => seatLabelEthiopic(id),
    stop: (name: string) => STOPS_ETHIOPIC[name] ?? name,
    trip: (from: string, to: string) => `${from} → ${to}`,
    close: "ዝጋ",
  },
  method: {
    telebirr: { label: "ቴሌብር", hint: "የሞባይል ቦርሳ" },
    cbe_birr: { label: "ሲቢኢ ብር", hint: "የሲቢኢ ሞባይል ቦርሳ" },
    bank_qr: { label: "ሞባይል ባንኪንግ", hint: "የባንክ መተግበሪያ · ኪውአር" },
    cash: { label: "ጥሬ ገንዘብ", hint: "መልሱ በዲጂታል ይላካል" },
  },
  payout: {
    telebirr: "ቴሌብር",
    wallet: "ቦርሳ",
  },
  fareStatus: {
    pending: "በመጠባበቅ",
    paid: "ተከፍሏል",
    failed: "አልተሳካም",
    queued: "በወረፋ",
  },
  seatStatus: {
    empty: "ባዶ",
    pending: "በመጠባበቅ",
    paid_digital: "ተከፍሏል · ዲጂታል",
    paid_cash: "ተከፍሏል · ጥሬ",
  },
  home: {
    eyebrow: "አይ! ረዳት · ሙከራ",
    title: "ለሚኒባስ ጉዞ ቀላል የክፍያ መንገድ።",
    intro:
      "ተገልጋይ ይምረጡ። ክፍያ ከተሳፋሪ ወደ ረዳት ሲሄድ ለማየት ሁለቱንም በተለያዩ መስኮቶች ከፍተው ማየት ይችላሉ። ሁሉም ነገር ክፍያዎችን ጨምሮ የሙከራ ናቸው።",
    passengerBody:
      "በታክሲ ኮድ ይሳፈሩ፣ ፌርማታዎንና ወንበርዎን ይምረጡ፣ ከዚያ በቴሌብር፣ በሲቢኢ ብር፣ በሞባይል ባንኪንግ ወይም በጥሬ ገንዘብ (መልሱ በዲጂታል) ይክፈሉ።",
    redatBody:
      "የ15 ወንበሮችን ዝርዝር ይመልከቱ፣ ክፍያ ሲገባ ለማየት ወይም ለመስማት፣ ወራጆችን ምልክት ለማድረግ እና፣ የጥሬ ገንዘብ መልስ ወደ ስልክ መላክ ይሞክሩ።",
    open: (mode: string) => `የ${mode} ሁነታን ክፈት →`,
  },
  shell: {
    appBar: "አይ! ረዳት",
    initials: "ረ",
    back: "ተመለስ",
    progress: "የጉዞ ማስያዝ ሂደት",
    done: "ተጠናቋል",
    stepOf: (i: number, n: number) => `ደረጃ ${i} ከ${n}`,
    steps: ["ታክሲ ይሳፈሩ", "መስመርና መድረሻ", "ወንበር ምርጫ", "ክፍያና ታሪፍ"],
  },
  board: {
    title: "ኪውአር ይቃኙ ወይም የታክሲ ኮድ ያስገቡ",
    scanAria: "የታክሲውን ኪውአር ኮድ መቃኘት አስመስል",
    scanning: "በመቃኘት ላይ…",
    boarded: (code: string) => `${code} ተሳፍረዋል ✓`,
    tapToScan: "ለመቃኘት ይንኩ (አስመሳይ)",
    orEnter: "ወይም የታክሲ ኮድ ያስገቡ",
    invalid: "በታክሲው ላይ ያለውን ኮድ ያስገቡ፤ ለምሳሌ AA-4182።",
    recent: "የቅርብ ጊዜ፦",
    qrAria: "አስመሳይ ኪውአር ኮድ (አይቃኝም)",
  },
  route: {
    mapTitle: "የመስመር ካርታ",
    mapAria: (stops: string[]) => `ንድፍ ካርታ፦ ${stops.join(" እስከ ")}`,
    schematic: "ንድፍ ብቻ፤ በትክክለኛ ልኬት አይደለም",
    stopsTitle: "የመድረሻ ፌርማታዎች",
    start: "መነሻ",
    destination: "መድረሻ",
    from: "ከ",
    to: "ወደ",
    baseTariff: "መደበኛ ታሪፍ",
    perSeat: (m: string) => `በወንበር ${m}`,
    notListed: "ያልተዘረዘረ ጉዞ",
    tariffNote: "ይህ ጊዜያዊ እና ምሳሌያዊ ታሪፍ ነው፤ የቀጥታ ታሪፍ አገልግሎት እስኪገናኝ ድረስ ይፋዊ አይደለም።",
    needsApiRate: "ለዚህ ጉዞ ገና ታሪፍ የለም",
    needsApiRateNotice:
      "ጊዜያዊው ሰንጠረዥ ለዚህ ጉዞ ገና ታሪፍ የለውም። የቀጥታ ታሪፍ አገልግሎቱ ዋጋ ሲሰጥ ክፍያ ይከፈታል።",
    outOfRange: "ይህ ጉዞ ከጊዜያዊው ሰንጠረዥ ውጭ ነው",
    changeRoute: "መስመር ቀይር",
    locked: "ታክሲው ተሳፋሪዎች ስላሉት መስመሩ አይቀየርም።",
  },
  seats: {
    title: "ወንበርዎን ይምረጡ",
    taxi: (code: string) => `ታክሲ ${code}`,
    perSeat: (m: string) => `${m} / ወንበር`,
    driver: "ሹፌር",
    available: "ክፍት",
    selected: "የተመረጠ",
    occupied: "የተያዘ",
    seatAria: (id: SeatId, state: string) => `ወንበር ${seatLabelEthiopic(id)}፣ ${state}`,
    tapSeats: "አንድ ወይም ከዚያ በላይ ወንበር ይንኩ",
    selectedCount: (n: number, total: string) => `${n} ወንበር ተመርጧል (${total})`,
  },
  pay: {
    title: "ዋጋውን አረጋግጠው ይክፈሉ",
    seatsSummary: (n: number, list: SeatId[]) =>
      `${n} ወንበር${list.length ? ` (ወንበር ${list.map(seatLabelEthiopic).join("፣ ")})` : ""}`,
    times: (n: number, m: string) => `${n} × ${m}`,
    agree: (m: string) => `በተገለጸው የ${m} ታሪፍ እስማማለሁ`,
    agreeNote: "ጊዜያዊ ምሳሌያዊ ታሪፍ ነው፤ የቀጥታ ታሪፍ አገልግሎት እስኪገናኝ ድረስ ይፋዊ አይደለም።",
    methodTitle: "የክፍያ ዘዴ",
    qrNote: "ለዚህ ታክሲ የቀረበ አስመሳይ ኪውአር። ሲከፍሉ የባንክ መተግበሪያዎ እንደቃኘው ይቆጠራል።",
    simulateDecline: "ያልተሳካ ክፍያ አስመስል",
    offlineLow: (m: string) => `ከመስመር ውጭ ያለው ቀሪ ሂሳብ ከ${m} ያነሰ ነው። ይሙሉ ወይም እንደገና ይገናኙ።`,
    cashHand: "ለረዳቱ የሚሰጡት ጥሬ ገንዘብ (ብር)",
    cashMustCover: (m: string) => `ጥሬ ገንዘቡ ${m} መሸፈን አለበት።`,
    changeTo: "ዲጂታል መልስ የሚላክበት (አስመሳይ ቁጥር)",
    via: "መላኪያ",
    phoneInvalid: "+251 ከዚያም በ7 ወይም በ9 የሚጀምሩ 9 አሃዞች ያስገቡ።",
    receiptTitle: "የዲጂታል መልስ ደረሰኝ",
    fareTotal: "ጠቅላላ ክፍያ",
    cashReceived: "የተሰጠ ጥሬ ገንዘብ",
    changeDue: "የሚመለስ መልስ",
    to: "ተቀባይ",
    exact: "ትክክለኛ መጠን ነው፤ መልስ የለም።",
  },
  offline: {
    online: "በመስመር ላይ",
    offline: "ከመስመር ውጭ፦ ከተቀመጠ ቀሪ ሂሳብ ይከፈላል",
    balance: "ከመስመር ውጭ ቀሪ ሂሳብ",
    queued: (n: number) => `${n} ክፍያ በወረፋ ላይ፤ ሲገናኙ ይረጋገጣል`,
    topUp: "+100 ሙላ (ሙከራ)",
    simulate: "ያለኔትወርክ ሞክር",
    reconnect: "በኢንተርኔት ለመጠቀም",
  },
  cta: {
    enterCode: "የታክሲ ኮድ ያስገቡ",
    chooseTrip: "የተዘረዘረ ጉዞ ይምረጡ",
    rateNeeded: "ለዚህ ጉዞ ገና ታሪፍ የለም",
    selectSeat: "ቢያንስ አንድ ወንበር ይምረጡ",
    agreeFirst: "ለመቀጠል በታሪፉ ይስማሙ",
    cashCover: "ክፍያውን የሚሸፍን ገንዘብ ያስገቡ",
    phoneNeeded: "ለመልስ አስመሳይ +251 ቁጥር ያስገቡ",
    offlineLow: "ከመስመር ውጭ ቀሪ ሂሳብ በቂ አይደለም",
    nextRoute: "ቀጣይ፦ መስመር ይምረጡ",
    nextSeats: "ቀጣይ፦ ወንበር ይምረጡ",
    confirm: "ታሪፉን ያረጋግጡ",
    payCash: (m: string) => `${m} በጥሬ ገንዘብ ይክፈሉ`,
    payVia: (m: string, method: string) => `${m} በ${method} ይክፈሉ`,
    bookMore: "ተጨማሪ ወንበር ይያዙ",
  },
  receipt: {
    paidTitle: "ተከፍሏል (አስመሳይ)",
    paidDetail: "ረዳቱ ከጠየቀ ይህን ያሳዩ።",
    failedTitle: "ክፍያው አልተሳካም",
    failedDetail: "ወንበሮችዎ ተለቀዋል። እንደገና ይሞክሩ።",
    offlineTitle: "ከመስመር ውጭ ተከፍሏል፤ ማመሳሰል ይጠበቃል",
    offlineDetail: "ሲገናኙ ይረጋገጣል።",
    cashTitle: "ጥሬ ገንዘቡን ለረዳቱ ይስጡ",
    cashDetail: "ረዳቱ እስኪቀበል በመጠባበቅ ላይ…",
    processingTitle: "በሂደት ላይ",
    processingDetail: (method: string) => `የ${method} ማረጋገጫ በመጠባበቅ ላይ…`,
    taxi: "ታክሲ",
    trip: "ጉዞ",
    method: "የክፍያ ዘዴ",
    time: "ሰዓት",
    cashGiven: "የተሰጠ ጥሬ ገንዘብ",
    change: "መልስ",
    changeStatus: "የመልስ ሁኔታ",
    changeSent: "እንደተላከ ተመዝግቧል (አስመሳይ)",
    changePending: "በመጠባበቅ ላይ፤ ገንዘቡ ሲቀበል ይላካል",
  },
  redat: {
    occupied: (n: number, total: number, pending: number) =>
      `${n}/${total} ወንበሮች ተይዘዋል · ${pending} ክፍያ በመጠባበቅ ላይ`,
    voiceAlerts: "የድምፅ ማሳወቂያ",
    voiceLang: "የድምፅ ቋንቋ",
    amharic: "አማርኛ",
    english: "እንግሊዝኛ",
    test: "ሞክር",
    cashChange: "ጥሬ ገንዘብና መልስ",
    noAmharicVoice:
      "በዚህ አሳሽ የአማርኛ ድምፅ አልተጫነም፤ ስለዚህ ጽሑፉን በነባሪ ድምፅ ያነባል። ቅድመ እይታ፦",
    noSpeech: "ይህ አሳሽ የድምፅ ንባብ አይደግፍም፤ የሚታየው ማሳወቂያ ግን ይሰራል።",
    dropped: (seat: SeatId, dest: string | null) =>
      `ወራጅ · ወንበር ${seatLabelEthiopic(seat)} ተለቋል${dest ? ` (${dest})` : ""}`,
    undo: "ቀልብስ",
    howTitle: "አጠቃቀም",
    how: [
      "ተሳፋሪው ሲወርድ (ወራጅ) የተከፈለበትን ወንበር በመንካት ይልቀቁ።",
      "ገንዘቡን ለመቀበል ቢጫውን ወንበር ይንኩ፤ ከዚያ መልሱን ከ«ጥሬ ገንዘብና መልስ» ይላኩ።",
      "በጥሬ ገንዘብ የሚከፍል አዲስ ተሳፋሪ ለመመዝገብ ባዶ ወንበር ይንኩ።",
    ],
    recentTitle: "የቅርብ ጊዜ ክፍያዎች",
    noFares: "በዚህ ፈረቃ እስካሁን ክፍያ የለም።",
    reset: "የሙከራ ፈረቃውን ዳግም አስጀምር",
    resetConfirm: "በዚህ ሙከራ ውስጥ ያሉትን ሁሉንም ወንበሮችና የፈረቃ ድምሮች ላጥፋ?",
  },
  manifest: {
    front: "ፊት",
    seatCount: (n: number) => `${n} ወንበሮች`,
    driver: "ሹፌር",
    hintDropOff: "ንካ · ወራጅ",
    hintAccept: "ንካ · ገንዘብ ተቀበል",
    hintWalkIn: "+ ጥሬ ክፍያ",
    hintAwaiting: "ክፍያ በመጠባበቅ…",
  },
  banner: {
    landed: "ክፍያ ገብቷል",
    dismiss: "ዝጋ",
  },
  drawer: {
    title: "ጥሬ ገንዘብና መልስ",
    subtitle: "ጥሬ ገንዘብ ይገባል፣ መልስ በዲጂታል ይወጣል",
    toAccept: "የሚቀበሉት ጥሬ ገንዘብ",
    handsYou: (m: string) => `${m} ይሰጥዎታል`,
    exactCash: "ትክክለኛ መጠን",
    toStop: (s: string) => `ወደ ${s}`,
    decline: "አትቀበል",
    accept: "ገንዘቡን ተቀበል",
    walkInTitle: "አዲስ የጥሬ ገንዘብ ተሳፋሪ",
    seat: "ወንበር",
    trip: "ጉዞ",
    cashReceived: "የተቀበሉት ገንዘብ",
    changeToPhone: "መልስ ወደ ስልክ / ቦርሳ",
    payoutAria: "የመልስ መላኪያ ዘዴ",
    changeDue: "የሚመለስ መልስ",
    noEmpty: "ባዶ ወንበር የለም",
    noTrips: "በዚህ መስመር ጉዞ የለም",
    cashMustCover: "ገንዘቡ ክፍያውን መሸፈን አለበት",
    enterPhone: "አስመሳይ +251 ቁጥር ያስገቡ",
    record: "ጥሬ ክፍያ መዝግብ",
    recorded: (seat: SeatId, m: string) => `ወንበር ${seatLabelEthiopic(seat)}፦ ${m} ጥሬ ክፍያ ተመዝግቧል`,
    payoutsTitle: "የመልስ ክፍያዎች",
    noChange: "እስካሁን የሚመለስ መልስ የለም።",
    sent: "ተልኳል (ሙከራ)",
    send: "ላክ (አስመሳይ)",
    acceptFirst: "መጀመሪያ ገንዘቡን ይቀበሉ",
    breakdown: (cash: string, fare: string, seat: SeatId, payout: string) =>
      `${cash} − ${fare} · ወንበር ${seatLabelEthiopic(seat)} · ${payout}`,
  },
  voice: {
    method: {
      telebirr: "በቴሌብር",
      cbe_birr: "በሲቢኢ ብር",
      bank_qr: "በሞባይል ባንኪንግ",
      cash: "በጥሬ ገንዘብ",
    },
    announce: (amount: number, method: string, seat: SeatId, dest: string) =>
      `${amount} ብር ${method} ተከፍሏል። ወንበር ${seatLabelEthiopic(seat)}። ወደ ${dest}።`,
  },
  trip: {
    title: "ጉዞዎን ይቀይሩ",
    going: (dest: string) => `ወደ ${dest} በመሄድ ላይ`,
    extend: "ጉዞ አራዝም",
    getOff: "ቀድሞ መውረድ (ወራጅ)",
    extendTitle: "አሁን ወዴት?",
    earlyTitle: "የት ይወርዳሉ?",
    extra: (m: string) => `+${m}`,
    noExtra: "ተጨማሪ ክፍያ የለም",
    refund: (m: string) => `${m} ተመላሽ`,
    noRefund: "ተመላሽ የለም",
    noRate: "ገና ታሪፍ የለም",
    noStops: "የሚመረጥ ፌርማታ የለም",
    payWith: "ልዩነቱን በዚህ ይክፈሉ",
    refundTo: "ተመላሹ የሚደርስበት",
    refundReversal: (method: string) => `${method} (ተመላሽ)`,
    refundCash: "ከረዳቱ በጥሬ ገንዘብ",
    confirmExtend: (m: string, stop: string) => `${m} ከፍለው እስከ ${stop} ያራዝሙ`,
    confirmExtendFree: (stop: string) => `እስከ ${stop} ያራዝሙ`,
    confirmEarly: (stop: string) => `${stop} ላይ ይውረዱ`,
    cashToRedat: (m: string) => `${m} ለረዳቱ ይስጡ፤ ረዳቱ ያረጋግጣል።`,
    redatApproves: "ረዳቱ ተመላሹን አጽድቆ ወንበርዎን ይለቃል።",
    offlineBlocked: "ልዩነቱን በዲጂታል ለመክፈል እንደገና ይገናኙ",
    processing: "በሂደት ላይ…",
    cancel: "ተው",
    waitingRedat: "ረዳቱን በመጠባበቅ ላይ",
    extended: (from: string, to: string, m: string) => `ተራዝሟል ${from} → ${to} · +${m}`,
    gotOff: (to: string, m: string) => `${to} ላይ ወርዷል · ${m} ተመላሽ`,
    gotOffNoRefund: (to: string) => `${to} ላይ ወርዷል · ተመላሽ የለም`,
    status: { pending_redat: "በመጠባበቅ", settled: "ተጠናቋል" },
  },
  review: {
    badgeExtension: (m: string) => `ማራዘሚያ +${m}`,
    badgeRefund: (m: string) => `ተመላሽ ${m}`,
    hint: "ንካ · ተመልከት",
    title: "የጉዞ ለውጦች",
    extensionRow: (seat: SeatId, from: string, to: string) => `ወንበር ${seatLabelEthiopic(seat)} · ${from} → ${to} ያራዝማል`,
    refundRow: (seat: SeatId, to: string, from: string) => `ወንበር ${seatLabelEthiopic(seat)} · ${to} ላይ ወርዷል (የተያዘው እስከ ${from})`,
    acceptCash: (m: string) => `${m} ጥሬ ተቀበል`,
    refundCash: (m: string) => `${m} በጥሬ ክፈል`,
    refundDigital: (m: string, method: string) => `${m} ወደ ${method} መልስ`,
    note: "ተመላሾች ከጠቅላላ ክፍያ ተለይተው ይመዘገባሉ። ተመላሽ ሲጠናቀቅ ወንበሩ ይለቀቃል።",
  },
  scroll: {
    hint: "ተጨማሪ ለማየት ወደ ታች ያንሸራትቱ",
  },
  bonus: {
    name: "ትርፍ ወንበር",
    reveal: (label: string) => `ትርፍ ወንበር ${label} አሳይ`,
    hide: (label: string) => `ትርፍ ወንበር ${label} ደብቅ`,
    hintReveal: "+ ትርፍ ወንበር",
    hintHide: "ንካ · ደብቅ",
    blocked: (label: string) => `ትርፍ ወንበር ${label} በጥቅም ላይ ነው። ከመደበቅዎ በፊት ያጽዱት ወይም ያጠናቅቁት።`,
  },
  summary: {
    aria: "የፈረቃ ማጠቃለያ",
    shift: (code: string) => `ፈረቃ · ${code}`,
    digital: "ዲጂታል",
    cash: "ጥሬ ገንዘብ",
    changeDue: "የሚመለስ",
    pending: "በመጠባበቅ",
    paid: (n: number) => `${n} ተከፍሏል`,
    toSend: (n: number) => `${n} የሚላክ`,
    pendingFares: "እርምጃ የሚጠብቁ",
    refunds: "ተመላሽ",
    refundSplit: (cash: string, digital: string) => `${cash} ጥሬ · ${digital} ዲጂታል`,
  },
};

/**
 * A locale that may leave any key out. Leaves (strings, functions, arrays)
 * are replaced whole; objects are merged key by key.
 */
export type PartialDict<T = Dict> = {
  [K in keyof T]?: T[K] extends string | readonly unknown[] | ((...args: never[]) => unknown)
    ? T[K]
    : PartialDict<T[K]>;
};

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Deep-merges a partial locale over English, so missing keys fall back safely. */
export function withEnglishFallback(partial: PartialDict): Dict {
  const merge = (base: Record<string, unknown>, over: Record<string, unknown>): Record<string, unknown> => {
    const out: Record<string, unknown> = { ...base };
    for (const [k, v] of Object.entries(over)) {
      if (v === undefined) continue;
      out[k] = isPlainObject(v) && isPlainObject(base[k]) ? merge(base[k], v) : v;
    }
    return out;
  };
  return merge(en as unknown as Record<string, unknown>, partial as Record<string, unknown>) as unknown as Dict;
}

export const DICTS: Record<Lang, Dict> = {
  en,
  am, // complete: typed as Dict, so a missing Amharic key fails the build
  om: withEnglishFallback(om),
  ti: withEnglishFallback(ti),
  so: withEnglishFallback(so),
  aa: withEnglishFallback(aa),
};
