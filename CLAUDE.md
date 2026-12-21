# CLAUDE.md — UI prototype (`feat/ui-prototype`, `feat/ui-slide-v2`)

Read `AGENTS.md` and `SPEC.md` first. This file covers the **UI** layer only.
Backend/API/ledger work belongs on `feat/ledger-sim`.

## Ground rules

- **Contract is frozen.** Import `FareIntent`, `CashChangeRecord`, `SeatState`,
  `SeatId` and the enum types from `@/lib/contracts`. Never redeclare them or add
  fields. UI-only shapes (e.g. `FareLanded`, `MockRoute`) live next to the code
  that uses them and must not be sent over the wire.
- **Routes and tariffs come from `data/mock-routes.json`** via `@/lib/routes`.
  Only listed origin/destination pairs are valid; no reverse fares.
- **Everything is mock.** No payment SDKs, keys, real phone numbers or network
  calls to providers. "paid" / "sent" are simulated; always show `MockNotice`
  (or equivalent copy) near payment or transfer outcomes.
- **ETB amounts are whole-birr integers.** Parse input with `parseWholeBirr`,
  display with `formatETB`. `changeDueETB = cashReceivedETB - fareAmountETB`.

## Structure

```
app/
  layout.tsx            ModeNav (top) + page + ShiftSummaryBar (sticky bottom)
  page.tsx              Landing / mode picker
  passenger/page.tsx    Server wrapper → <PassengerApp/>
  weyala/page.tsx       Server wrapper → <WeyalaApp/>
components/
  ModeNav.tsx           Passenger ⇄ Weyala toggle (usePathname)
  ShiftSummaryBar.tsx   Live digital/cash totals, pending change, pending fares
  MockNotice.tsx        "No money moves" disclaimer
  ui.tsx                Card, PAYMENT_METHODS, SEAT_STYLES, MockQR (shared primitives)
  passenger/                  v2 slide flow: one activity per slide
    PassengerApp.tsx          Orchestrator: step state, per-step gates, pay()
    SlideShell.tsx            Phone frame: blue app bar, progress, slider, CTA
                              (+ PrimaryButton, Panel, STEPS)
    BoardTaxiStep.tsx         01 Simulated QR viewfinder + taxi code input
    RouteStep.tsx             02 Route chip, map, stop timeline, From/To, per-seat tariff
    RouteMap.tsx              Schematic SVG map (no tiles, no map API)
    SeatStep.tsx              03 Full-screen multi-select seat map (14 seats)
    PayStep.tsx               04 Review, tariff agreement, methods, cash change
    OfflineBalanceIndicator.tsx  Online/offline toggle, offline balance, queued fares
    ReceiptPanel.tsx          Live receipt for a booking (one FareIntent per seat)
  weyala/
    WeyalaApp.tsx       Header, voice toggle, manifest, undo, recent fares
    SeatManifest.tsx    14-seat grid (driver + 2, then 4 rows of 3); tap actions
    SoundboxBanner.tsx  Visual "fare landed" banner
    useFareVoice.ts     Web Speech API announcements (am-ET / en-US)
    ChangeDrawer.tsx    Accept/decline cash, walk-in cash fares, send change (mock)
lib/
  contracts.ts          Shared wire types (do not edit on this branch)
  routes.ts             Typed fixture helpers: findFare, originsFor, destinationsFor…
  format.ts             formatETB, parseWholeBirr, taxi-code & mock-phone validation
  shift-store.ts        Client-side mock ledger (see below)
```

## State: `lib/shift-store.ts`

A tiny external store read with `useShift()` (`useSyncExternalStore`). It holds
`seats: SeatState[14]`, `fares: FareIntent[]`, `changes: CashChangeRecord[]`,
plus UI state (`lastLanded`, offline balance/queue). It persists to
`localStorage` and syncs across tabs via the `storage` event, so Passenger and
Weyala can be demoed in two windows.

Mutate only through the exported actions (`createFareIntent`, `settleFare`,
`createChangeRecord`, `markChangeSent`, `weraj`, `restoreSeat`,
`payFromOfflineBalance`, `setPassengerOnline`, `setBoarding`, `resetShift`).
They enforce the SPEC lifecycle:

| Event | FareIntent | Seat |
| --- | --- | --- |
| Passenger taps Pay | `pending` | `pending` + destination |
| Digital confirms (mock timer) / Weyala accepts cash | `paid` | `paid_digital` / `paid_cash` |
| Declined / Weyala declines cash | `failed` | `empty` (change record dropped) |
| Weraj (passenger alights) | unchanged | `empty`, `destinationStop: null` |

Change records start `pending`; `markChangeSent` only works once the cash fare
is `paid`. When `feat/ledger-sim` lands API handlers, swap the action bodies for
`fetch` calls; component code should not need to change.

## Passenger slide flow (v2)

Visual target: the blue-and-white 4-step mockup. Rules:

- **One activity per slide.** `SlideShell` translates a flex row by
  `step * 100%`; off-screen slides are `inert` + `aria-hidden`. Back arrow in
  the app bar, swipe left/right on touch, one primary CTA in the footer.
- **Gates, not free navigation.** `PassengerApp` computes `blockers[step]`; the
  CTA shows the blocker text while disabled (e.g. "Select at least one seat").
- **Seats follow SPEC, not the mockup:** 14 seats (`SeatId` 1–14). Rows are
  Driver + 1–2, 3–5, 6–8, 9–11, 12–14, with column 4 as the aisle.
- **Multi-seat = one `FareIntent` per seat** (same trip, method and amount).
  For cash, a single `CashChangeRecord` is attached to the first seat's intent
  with `cashReceivedETB = fareAmountETB + changeDue`, so the SPEC formula holds.
- **"Mobile Banking" is the label for `bank_qr`.** No new payment enum values.
- **Tariff agreement** is bound to the exact total (`agreedTotal === totalETB`)
  and never calls the fixture fares "official".
- The shift summary bar is hidden on `/passenger` (crew view only).

## Next.js 16 conventions in this repo

- `cacheComponents` is on. **Do not call `Date.now()`, `new Date()`,
  `Math.random()` or `crypto.randomUUID()` during render** of a Client
  Component; do it in event handlers or effects (see
  `node_modules/next/dist/docs/messages/blocking-prerender-*-client.md`). IDs
  are sequence-based (`fare_0001`) for the same reason.
- Browser-only capabilities (speech, voices, storage) are read through
  `useSyncExternalStore` with a server snapshot, never `typeof window` in render.
- Don't `setState` synchronously inside effects (`react-hooks/set-state-in-effect`);
  derive values during render instead (see how `PassengerApp` derives valid stops/seat).
- Pages under `app/` stay Server Components that render one `"use client"` app
  component.

## Component conventions

- One component per file, named export, PascalCase file name. Hooks are `useX.ts`.
- Tailwind v4 utility classes only; write class names literally (no string
  building like `text-${color}-500`, Tailwind won't see them).
- Palette: blue-700/800 = brand and primary actions (app bar, CTAs, selected
  seats); in the Weyala manifest emerald = paid digital, sky = paid cash;
  amber = pending / offline, rose = errors, slate = neutral. Use `SEAT_STYLES`
  and `PAYMENT_METHODS` from `components/ui.tsx` instead of re-picking colors.
- Show Amharic labels alongside English where a Weyala would see them
  (ወያላ, ወራጅ, ባዶ…). Keep strings short; they must fit a 390px phone.
- Accessibility: use real `<button>`s, `role="switch"`/`radio` with `aria-checked`,
  `aria-live` for the soundbox and summary bar, and `aria-label` on seat tiles.
- Validate before enabling primary buttons; the button label shows the blocker
  (e.g. "Pick a free seat").

## Checks

```bash
npm run lint
npm run build
```

Both must pass before opening a PR.
