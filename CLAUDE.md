# CLAUDE.md — iRedat UI prototype

Read `AGENTS.md` and `SPEC.md` first. This file covers the **UI** layer only.
The product is called **iRedat** (አይ! ረዳት); `addis-fare` survives only in the repo
name and storage keys, which stay so saved data is not lost.
Backend/API/ledger work belongs on `feat/ledger-sim`.

## Ground rules

- **Contract is shared.** Import `FareIntent`, `CashChangeRecord`, `SeatState`,
  `SeatId` and the enum types from `@/lib/contracts`. Never redeclare them or add
  fields; contract changes go through `SPEC.md` + `lib/contracts.ts` together.
  UI-only shapes (e.g. `FareLanded`, `MockRoute`) live next to the code that
  uses them and must not be sent over the wire.
- **Routes come from `data/mock-routes.json`** via `@/lib/routes` (ordered stop
  names; any forward trip is valid, no reverse trips). **Fares come only from
  `quoteTrip()` in `lib/tariff.ts`.**
- **Never show kilometres.** Distances live inside `lib/tariff.ts` (internal
  stop km → provisional brackets). `quoteTrip()` returns no distance; the UI
  only shows stop names and ETB. `needs_api_rate` (the unquoted 10.1–15.0 km
  gap) must block checkout / trip changes with `t.route.needsApiRateNotice`.
- **Corridors:** four Addis corridors (`tor-hailoch-megenagna`,
  `bole-michael-mexico`, `merkato-kality`, `piassa-ayat`). Internal km keep
  every trip in the 10/20/35 ETB brackets except one deliberate gap demo,
  **Merkato → Kality**. Adding a stop means: fixture + `ROUTE_STOP_KM` +
  `STOPS_ETHIOPIC` (and a `STOPS_TIGRINYA` override if the spelling differs).
  "Arat Kilo" is a place name, not a distance.
- **Everything is mock.** No payment SDKs, keys, real phone numbers or network
  calls to providers. "paid" / "sent" are simulated; always show `MockNotice`
  near payment or transfer outcomes.
- **ETB amounts are whole-birr integers.** Parse input with `parseWholeBirr`;
  display with `t.common.money(n)` (→ `20 ETB` / `20 ብር`).
  `changeDueETB = cashReceivedETB - fareAmountETB`.
- **Terminology.** The crew member is the **Redat (ረዳት)** in code, UI and
  docs. The crew route is `/redat`; `next.config.ts` permanently redirects the
  retired path so old links don't 404. Never show the old term in the UI.

## Seats: 15 fixed + 2 optional bonus seats, one shared layout

`SeatId` is 1–15 (`BASE_SEAT_IDS`) or `"B1"` / `"B2"` (`BONUS_SEAT_IDS`);
`SEAT_IDS` lists all 17 in display order. Sort with `compareSeats`, parse
`<select>` values with `parseSeatId`, and never do arithmetic on seat IDs. Both
the Passenger seat picker and the Redat manifest render `<MinibusCabin/>`,
which places seats from `SEAT_TOP_ROW` + `SEAT_BODY_ROWS`:

```
[ Driver ]   [ 1 ] [ 2 ]      ← top row: 3 equal 1fr tracks; Driver→1 gap 16px, 1→2 gap 8px
   3   ·  4  ·  5 ·  _        ← rows 2–5: 4-column grid, `null` = aisle
   6   ·  7  ·  8 ·  _
   9   · 10  · 11 ·  _
  12   · 13  · 14 · 15        ← back row of four
```

`MinibusCabin` draws the minibus from above, nose up: shell, glass, door beside
the aisle, plate. It takes `renderSeat(id)`; bodywork is `aria-hidden` and never
shows status. A seat is a **cushion** (its state) with a **backrest** behind it
(on the Redat side, the action label). Strong backrest = the Redat can act; pale
and dashed = waiting on a digital payment. Colours are the `van-*` / `seat-*`
tokens in `app/globals.css`.

### Bonus seats B1 / B2

They live in `BONUS_SEAT_SLOTS`, not in `SEAT_BODY_ROWS` (whose `null` cells
draw the aisle strip): **B1** at body row 0 in the aisle column (behind seat 2,
beside 5), facing backward: cushion + backrest rotated 180°, label
counter-rotated so it stays upright. **B2** at body row 2 in the aisle column
(in front of 15, beside 11), facing forward. `MinibusCabin`'s `renderBonus`
draws them over the aisle. Labels: `t.common.seatLabel(id)` gives B1/B2, or
ት 1 / ት 2 (ትርፍ) in Amharic and Tigrinya.

- Hidden until the Redat reveals them (`shift.bonusVisible`,
  `revealBonusSeat`). Hidden = a dashed ghost on `/redat`, nothing on Slide 03.
- Revealed + empty: tapping hides it (`hideBonusSeat`). In use
  (`bonusSeatInUse`: seat not empty, or a `pending_redat` adjustment): taps do
  the normal seat action, and the × hide button is refused with
  `t.bonus.blocked`. `createFareIntent` refuses hidden bonus seats.
- Dashed amber look; otherwise they behave exactly like seats 1–15.

Change the layout only in `SEAT_TOP_ROW` / `SEAT_BODY_ROWS` / `BONUS_SEAT_SLOTS`.
The shift store's storage key is versioned (`addis-fare:shift:v5`); bump it
whenever a stored record's shape changes.

## i18n: six languages

- **Languages:** English `en` (EN), Amharic `am` (አማ), Afaan Oromo `om` (OM),
  Tigrinya `ti` (TI), Somali `so` (SO), Afar `aa` (AA). `LANG_INFO` in
  `lib/i18n.ts` holds the order, chip code, native name and script.
- **All UI copy lives in `lib/i18n.ts`** (entry point) and `lib/locales/*.ts`.
  `en` is the source. `am` is typed as `Dict = typeof en`, so a missing or
  extra Amharic key fails `tsc`/`next build`.
- **Other locales are `PartialDict`s** merged over English with
  `withEnglishFallback()`: a missing key shows English instead of crashing,
  while misspelled keys or wrong value shapes still fail `tsc`.
  `om`, `ti`, `so` carry core strings (drafts, need native review); `aa` is a
  locale entry only and falls back to English until a native Afar translator
  fills it in. Never machine-guess strings for a payment screen.
  No user-facing string literals in components, including `aria-label`,
  `placeholder`, `title`, `<option>` text, `confirm()` prompts and validation
  messages. Strings with values are functions: `t.cta.payVia(m, method)`.
- **Read it with `const t = useT()`** (`lib/useI18n.ts`). `useLang()` gives
  `"en" | "am"`, `setLang()` changes it. The choice persists in localStorage
  (`addis-fare:lang`) and syncs across tabs. The server snapshot is English.
- **Wire values are never translated.** Use display helpers:
  `t.common.stop(name)` (Amharic stop names), `t.method[id].label`,
  `t.payout[id]`, `t.fareStatus[status]`, `t.seatStatus[status]`,
  `t.common.seat(n)`. IDs, taxi codes and phone numbers stay as-is.
- **Don't store translated strings in state.** Store raw values and translate at
  render (see the walk-in "recorded" message in `ChangeDrawer`).
- **`<LangToggle />`** is a compact chip (globe + code) over a native
  `<select>` listing each language in its own name; it sits in the top bar
  (`ModeNav`) on every page and fits 390px.
  `<LangSync />` in the root layout sets `<html lang>` and renders the
  translated `<title>`, so pages export no static `title`.
- **Voice alerts** build their text from `t.voice` for the *voice* language,
  which defaults to the UI language (`VOICE_FOR[lang]`) unless the Redat picks
  one in the selector.
- **Fonts.** `@fontsource-variable/noto-sans-ethiopic` is self-hosted
  (unicode-range scoped) and sits in the `--font-sans` stack in `globals.css`,
  so Ge'ez glyphs (Amharic, Tigrinya) render the same on every device.
  `:lang(am)` / `:lang(ti)` raise line height for body text; form controls
  keep a uniform height. Ethiopic stop display names live in
  `lib/locales/stops.ts`; Latin-script locales show fixture names as-is.
- **Fit on a 390px phone in both languages.** Let text wrap
  (`[overflow-wrap:anywhere]`, `flex-wrap`, `min-w-0`) rather than `truncate`
  for anything a user must read; Amharic strings are often longer.

## Navigation and guidance

- The top bar has **no Passenger / Redat switch** (people changed roles by
  accident). Roles are chosen from the landing cards or by URL (`/passenger`,
  `/redat`; `/weyala` redirects).
- `<ScrollHint />` + `useMoreBelow()` show a calm "Scroll down to see more"
  pill while content is hidden below **and** the person hasn't scrolled yet.
  Used on the landing page, every passenger slide and the Redat page.

## Structure

```
app/
  layout.tsx            LangSync + ModeNav (top) + page + ShiftSummaryBar
  page.tsx              → <HomeModes/> (landing / mode picker)
  passenger/page.tsx    → <PassengerApp/>
  redat/page.tsx        → <RedatApp/>
components/
  ModeNav.tsx           Top bar: brand + <LangToggle/> (no role switch)
  LangToggle.tsx        Compact 6-language picker (native select)
  ScrollHint.tsx        "Scroll down to see more" pill
  useMoreBelow.ts       Hidden-content-below detector (useSyncExternalStore)
  LangSync.tsx          <html lang> + translated <title>
  HomeModes.tsx         Landing content
  ShiftSummaryBar.tsx   Live digital/cash totals, change due, pending fares
  MockNotice.tsx        "No money moves" disclaimer
  MinibusCabin.tsx      Minibus from above; fixed seat positions, renderSeat(id)
  SeatIcon.tsx          Stroke icons used on the seat maps
  SeatLegend.tsx        Miniature-seat legend for both seat maps
  ui.tsx                PAYMENT_METHOD_IDS, SEAT_STYLES, MockQR (styling only)
  passenger/                  Slide flow: one activity per slide
    PassengerApp.tsx          Orchestrator: step state, per-step gates, pay()
    SlideShell.tsx            Phone frame: blue app bar, progress, slider, CTA
    BoardTaxiStep.tsx         01 Simulated QR viewfinder + taxi code input
    RouteStep.tsx             02 Route chip, map, stop timeline, From/To, tariff
    RouteMap.tsx              Schematic SVG map (no tiles, no map API)
    SeatStep.tsx              03 Full-screen multi-select seat map (15 seats)
    PayStep.tsx               04 Review, tariff agreement, methods, cash change
    OfflineBalanceIndicator.tsx  Online/offline toggle, offline balance
    ReceiptPanel.tsx          Live receipt / active ticket (one FareIntent per seat)
    TripChangePanel.tsx       Extend trip / get off early (stop names + ETB)
  redat/
    RedatApp.tsx        Header, voice toggle, manifest, undo, recent fares
    SeatManifest.tsx    15-seat map in MinibusCabin; tap actions
    SoundboxBanner.tsx  Visual "fare landed" banner
    useFareVoice.ts     Web Speech API announcements (am-ET / en-US)
    ChangeDrawer.tsx    Accept/decline cash, walk-in fares, send change (mock)
lib/
  contracts.ts          Shared wire types (SeatId 1–15 | "B1" | "B2", FareAdjustment)
  routes.ts             Fixture helpers (forward trips) + SEAT_IDS + seat layout
  tariff.ts             Provisional brackets + internal stop km → quoteTrip()
  adjustments.ts        Extension / early drop-off math (pure)
  i18n.ts               LANG_INFO, en / am dictionaries (Dict), fallback merge
  locales/              om, ti, so, aa (PartialDict), Ethiopic stop names, seat labels
  useI18n.ts            useLang / useT / setLang (localStorage + cross-tab)
  format.ts             parseWholeBirr, formatTime, taxi-code & phone checks
  shift-store.ts        Client-side mock ledger (see below)
```

## State: `lib/shift-store.ts`

A tiny external store read with `useShift()` (`useSyncExternalStore`). It holds
`seats: SeatState[15]`, `fares: FareIntent[]`, `changes: CashChangeRecord[]`,
plus UI state (`lastLanded`, offline balance/queue). It persists to
`localStorage` and syncs across tabs, so Passenger and Redat can be demoed in
two windows.

Mutate only through the exported actions (`createFareIntent`, `settleFare`,
`createChangeRecord`, `markChangeSent`, `weraj`, `restoreSeat`,
`payFromOfflineBalance`, `setPassengerOnline`, `setBoarding`, `resetShift`).
They enforce the SPEC lifecycle:

| Event | FareIntent | Seat |
| --- | --- | --- |
| Passenger taps Pay | `pending` | `pending` + destination |
| Digital confirms (mock timer) / Redat accepts cash | `paid` | `paid_digital` / `paid_cash` |
| Declined / Redat declines cash | `failed` | `empty` (change record dropped) |
| Drop-off, ወራጅ (`weraj()`) | unchanged | `empty`, `destinationStop: null` |

Change records start `pending`; `markChangeSent` only works once the cash fare
is `paid`. When `feat/ledger-sim` lands API handlers, swap the action bodies for
`fetch` calls; component code should not need to change.

## Shared demo taxis (`lib/demo-rooms.ts`, `app/api/demo-sessions`)

- Ledger rules live in **`lib/shift-core.ts`** (`applyAction`, pure, takes
  `nowMs`). The client store and the API both run it, so add new ledger
  behaviour there, as a `ShiftAction`, never only in the store.
- Solo mode = localStorage as before. After `joinDemoRoom(id)` the store
  applies actions optimistically, queues them in an outbox (sessionStorage),
  POSTs them in order and polls every 2 s while the tab is visible. Offline
  simulation pauses sync; the outbox flushes on reconnect.
- Device-only state (`offlineBalanceETB`, `passengerOnline`, `offlineQueue`)
  never goes to the server. New record IDs are minted on the device
  (random suffix in a room) so optimistic records keep their IDs.
- Two rooms max (`DEMO_ROOMS`); 10-minute TTL from the first change; presenter
  Reset in the picker and the Redat bar. UI: `components/demo/*`.
- Server storage: `lib/server/demo-room-store.ts` (Upstash REST with
  compare-and-set, or in-memory fallback).

## Mid-trip adjustments (`lib/adjustments.ts`)

- A paid `FareIntent` is immutable; changes are appended to
  `FareIntent.adjustments` (`extension` | `early_dropoff_refund`) via
  `addAdjustment()` and settled by the Redat via `settleAdjustment()`.
- Derive everything from the history: `currentDestination`, `paidSoFarETB`,
  `extensionOptions`, `earlyDropOptions`, `canAdjust`. Don't store copies.
- Passenger: `TripChangePanel` on the live receipt (stop names + ETB only).
  Digital extensions settle after the mock timer; cash extensions and non-zero
  refunds are `pending_redat`.
- Redat: pending changes show as seat badges in `SeatManifest` and as rows in
  the drawer's *Trip changes* section. Settling a refund frees the seat.
  Refunds are reported separately from gross fares in `ShiftSummaryBar`.

## Passenger slide flow

- **One activity per slide.** `SlideShell` translates a flex row by
  `step * 100%`; off-screen slides are `inert` + `aria-hidden`. Back arrow,
  swipe, one primary CTA in the footer.
- **Gates, not free navigation.** `PassengerApp` computes `blockers[step]`; the
  CTA shows the (translated) blocker text while disabled.
- **Multi-seat = one `FareIntent` per seat.** For cash, a single
  `CashChangeRecord` is attached to the first seat's intent with
  `cashReceivedETB = fareAmountETB + changeDue`, so the SPEC formula holds.
- **"Mobile Banking" (ሞባይል ባንኪንግ) is the label for `bank_qr`.**
- **Tariff agreement** is bound to the exact total and never calls the fixture
  fares "official".
- The shift summary bar is hidden on `/passenger` (crew view only).

## Next.js 16 conventions in this repo

- `cacheComponents` is on. **Do not call `Date.now()`, `new Date()`,
  `Math.random()` or `crypto.randomUUID()` during render** of a Client
  Component; do it in event handlers or effects (see
  `node_modules/next/dist/docs/messages/blocking-prerender-*-client.md`).
- Browser-only state (language, speech, storage) is read through
  `useSyncExternalStore` with a server snapshot, never `typeof window` in render.
- Don't `setState` synchronously inside effects; derive values during render.
- Pages under `app/` stay Server Components that render one `"use client"`
  component.

## Component conventions

- One component per file, named export, PascalCase file name. Hooks are `useX.ts`.
- Tailwind v4 utility classes only; write class names literally.
- Palette: blue-700/800 = brand and primary actions; in the Redat manifest
  emerald = paid digital, sky = paid cash; amber = pending / offline,
  rose = errors, slate = neutral. Use `SEAT_STYLES` from `components/ui.tsx`.
- Accessibility: real `<button>`s, `role="switch"`/`radio` with `aria-checked`,
  `aria-live` for the soundbox and summary bar, translated `aria-label`s.

## Checks

```bash
npm run lint
npm run build   # also type-checks i18n coverage
```

Both must pass before opening a PR.
