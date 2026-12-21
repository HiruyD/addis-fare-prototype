# CLAUDE.md — UI prototype (`feat/ui-prototype`)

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
  passenger/
    PassengerApp.tsx          Orchestrates the flow and Pay validation
    BoardingSelector.tsx      Taxi code input, simulated QR scan, recent codes
    RouteStopPicker.tsx       Route, From/To stops, seat grid, ETB tariff preview
    PaymentMethodSelector.tsx Telebirr / CBE Birr / Bank QR / Cash + change receipt preview
    OfflineBalanceIndicator.tsx  Online/offline toggle, offline balance, queued fares
    ReceiptCard.tsx           Live receipt bound to FareIntent + CashChangeRecord status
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
- Palette: emerald = paid digital / primary action, sky = paid cash,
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
