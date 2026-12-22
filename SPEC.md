# Shared contract — prototype v1

This document and [`lib/contracts.ts`](lib/contracts.ts) define the **same JSON contract** for Passenger/Redat UI and API/ledger simulation. Treat the field names and enum strings below as fixed for both feature branches. Changes to this contract should be reviewed in a shared PR before either branch adopts them. All payment responses, balances, tariffs, phone numbers, and transfer confirmations are simulated.

## Terminology

The minibus crew member who collects fares and manages seats is the **Redat (ረዳት)**. Use this term in code, UI and docs.

## Wire conventions

- JSON keys use the exact camelCase spelling below. Each listed field is required; do not omit it.
- IDs (`id`, `fareIntentId`, `taxiCode`, `routeId`) and stop names are strings. Treat IDs as opaque; match route IDs and stop names to `data/mock-routes.json` exactly.
- ETB fields are JSON numbers representing **whole birr** (integers); no currency symbols, decimal strings, or floating point amounts. All ETB fields are nonnegative except `amountDeltaETB`, which is signed. `amountETB` and `fareAmountETB` must be positive; `cashReceivedETB >= fareAmountETB`; `changeDueETB = cashReceivedETB - fareAmountETB`.
- Stops are identified by their **stop name** exactly as in `data/mock-routes.json` (e.g. `"Edna Mall"`, `"Bole (Medhanealem)"`). `originStop`, `destinationStop`, `fromStopId` and `toStopId` all hold stop names.
- **Distances are internal.** Kilometres are never part of a wire record and are never shown in the UI; see *Routes and provisional tariff* below.
- `seatId` is either a JSON integer from **1 through 15** (the fixed seats) or the JSON string **`"B1"`** or **`"B2"`** (optional bonus seats, see *Bonus seats* below). Fixed layout: driver + seats 1–2 in the front row; rows of three (3–5, 6–8, 9–11); a back row of four (12–15). The Passenger seat picker and the Redat (ረዳት) manifest render these same IDs in that layout.
- `createdAt` is a UTC ISO 8601 timestamp string, e.g. `"2026-12-21T12:00:00.000Z"`.
- `destinationStop` on `SeatState` is `null` when the seat is empty; otherwise it is a stop name from the selected route. JSON `null` is explicit, not an omitted key.
- `recipientPhone` is a string (mock Ethiopian E.164 format such as `"+251900000000"`). Never send real change or store actual customer data in this prototype.

## Shared objects

```ts
type BaseSeatId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15;
type BonusSeatId = "B1" | "B2";
type SeatId = BaseSeatId | BonusSeatId;

interface FareIntent {
  id: string;
  taxiCode: string;
  routeId: string;
  originStop: string;
  destinationStop: string;
  amountETB: number;
  seatId: SeatId;
  paymentMethod: "telebirr" | "cbe_birr" | "bank_qr" | "cash";
  status: "pending" | "paid" | "failed";
  createdAt: string;
  adjustments: FareAdjustment[]; // always present; [] when none
}

interface FareAdjustment {
  id: string;
  type: "extension" | "early_dropoff_refund";
  fromStopId: string;     // destination before this change
  toStopId: string;       // new (farther) destination, or the earlier stop actually used
  amountDeltaETB: number; // extension: >= 0 extra paid; early drop-off: <= 0 refund
  method: "telebirr" | "cbe_birr" | "bank_qr" | "cash";
  status: "pending_redat" | "settled";
  createdAt: string;
}

interface CashChangeRecord {
  id: string;
  fareIntentId: string;
  cashReceivedETB: number;
  fareAmountETB: number;
  changeDueETB: number;
  recipientPhone: string;
  payoutMethod: "telebirr" | "wallet";
  status: "sent" | "pending";
}

interface SeatState {
  seatId: SeatId;
  status: "empty" | "paid_digital" | "paid_cash" | "pending";
  destinationStop: string | null;
}
```

`FareIntent` begins as `pending` and may settle to `paid` or `failed` in the mock ledger. For cash, `paid` means the Redat accepted the cash. `CashChangeRecord` tracks the *separate simulated change payout*: `pending` until marked `sent`. A seat is `pending` while payment is unresolved, `paid_digital` after a successful digital method, `paid_cash` after cash acceptance, and `empty` when unoccupied or reset. A failed fare does not mark the seat as paid. A `CashChangeRecord` belongs to a cash `FareIntent` and uses the same amount in `fareAmountETB` as that intent's `amountETB`. The UI must not present mock `sent` as a real transfer.

### Mid-trip adjustments

A paid `FareIntent` is **immutable**: `originStop`, `destinationStop`, `amountETB` and `paymentMethod` never change. Mid-trip changes are appended to its `adjustments` array, oldest first. The passenger's current destination is the last adjustment's `toStopId` (or `destinationStop` if there are none), and "paid so far" is `amountETB` plus every settled extension's `amountDeltaETB`.

- **Extension:** the passenger picks a farther stop. `amountDeltaETB = fare(originStop → toStopId) − paidSoFar` (never negative). A digital payment (Telebirr, CBE Birr, `bank_qr` / Mobile Banking) is `settled` once the simulated provider confirms. Cash is `pending_redat` until the Redat accepts it. A delta of `0` is recorded as `settled`.
- **Early drop-off:** the passenger picks the earlier stop they get off at. `amountDeltaETB = fare(originStop → toStopId) − paidSoFar` (`≤ 0`). `0` (same tariff band) is `settled` immediately. A refund is `pending_redat` until the Redat pays it as cash from the drawer (`method: "cash"`) or approves a simulated digital reversal to the original method. Settling a refund frees the seat.
- Only one adjustment may be `pending_redat` at a time, and none may be added after an early drop-off.
- If the new trip has no provisional rate (see the gap below), the change is blocked.
- Gross takings = paid fares + settled extensions. Settled refunds are reported **separately**, never netted into gross fares.
- `SeatState.destinationStop` follows the current destination.

### Bonus seats (B1 / B2)

Two optional overflow seats sit in the aisle strip beside the sliding door, between seat 2 and seat 15:

| Seat | Position | Facing | Label (EN, OM, SO, AA) | Label (አማ, TI) |
| --- | --- | --- | --- | --- |
| `"B1"` | behind seat 2, beside seat 5 | **backward** (seat drawn rotated 180°; label stays upright) | B1 | ት 1 |
| `"B2"` | in front of seat 15, beside seat 11 | forward | B2 | ት 2 |

ት stands for ትርፍ ("extra"). Labels are display-only; the wire value is always `"B1"` / `"B2"`.

- **Hidden by default.** The Redat reveals a bonus seat by tapping its empty aisle zone on `/redat`, and hides an empty one by tapping it again. Which bonus seats are revealed is taxi/shift state (`bonusVisible: ("B1" | "B2")[]` in the prototype store), not a field of any wire record.
- **Once revealed, a bonus seat is an ordinary seat.** It is booked with the same `FareIntent` (one per seat), appears in `SeatState`, and supports cash change, extensions, early-drop-off refunds and shift totals exactly like seats 1–15. Walk-in cash fares for bonus seats use the Redat drawer.
- **Hidden bonus seats can't be booked.** Creating a `FareIntent` for a hidden bonus seat is refused, and Passenger Slide 03 only draws revealed bonus seats.
- **Hiding is guarded.** A bonus seat cannot be hidden while it is in use: its `SeatState.status` is not `empty` (a rider, or a pending or offline-queued booking), or one of its fares has an adjustment in `pending_redat`. The UI keeps it visible and shows a notice to clear or settle it first.

## Routes and provisional tariff

The fixture [`data/mock-routes.json`](data/mock-routes.json) lists routes as `routeId` + ordered `stops` (stop names only). Any **forward** trip, from a stop to a later stop on the same route, can be booked. There are no reverse trips.

| `routeId` | `stops` (in order) |
| --- | --- |
| `tor-hailoch-megenagna` | Tor Hailoch · Mexico · Meskel Square · Kazanchis · Megenagna (east–west core) |
| `bole-michael-mexico` | Bole Michael · Bole (Medhanealem) · Edna Mall · Atlas · Urael · Meskel Square · Stadium · Mexico (Bole / airport strip) |
| `merkato-kality` | Merkato · Mexico · Gotera · Kera · Saris · Kality (north–south market / industrial) |
| `piassa-ayat` | Piassa · Arat Kilo · Ambassador · Megenagna · CMC · Ayat (historic & eastern hub) |

Some stops appear on more than one corridor (Mexico, Meskel Square, Megenagna); a trip is always priced along the corridor it is booked on. "Arat Kilo" is a place name, not a distance.

Fares come from [`lib/tariff.ts`](lib/tariff.ts) (`quoteTrip(routeId, originStop, destinationStop)`). It resolves the stop pair to an **internal, illustrative** distance (not surveyed) and verifies it against the **provisional** brackets below. These are illustrative prototype tariffs pending a live tariff service, not official fares. Kilometres stay inside `lib/tariff.ts`: they are not in the fixture, not in any wire record, and never shown to passengers or the Redat.

| Internal distance | `amountETB` |
| --- | ---: |
| ≤ 2.5 km | 10 |
| ≤ 5 km | 20 |
| ≤ 10 km | 35 |
| 10.1–15.0 km | **no rate: checkout and trip changes are blocked** with a notice until an API rate exists |
| 15.1–17.5 km | 50 |
| 17.6–20 km | 55 |
| > 20 km | out of range (blocked) |

The prototype data puts exactly **one** trip in the unquoted gap, **Merkato → Kality**, so the blocked-checkout notice can be demoed. Every other forward trip on every corridor gets a provisional quote (10, 20 or 35 ETB), so short hops, extensions and early drop-offs all price cleanly.

## Example JSON

```json
{
  "fareIntent": {
    "id": "fare_demo_001",
    "taxiCode": "ADD-1042",
    "routeId": "bole-michael-mexico",
    "originStop": "Bole Michael",
    "destinationStop": "Mexico",
    "amountETB": 35,
    "seatId": 4,
    "paymentMethod": "cash",
    "status": "paid",
    "createdAt": "2026-12-21T12:00:00.000Z",
    "adjustments": [
      {
        "id": "adj_demo_001",
        "type": "early_dropoff_refund",
        "fromStopId": "Mexico",
        "toStopId": "Atlas",
        "amountDeltaETB": -15,
        "method": "cash",
        "status": "pending_redat",
        "createdAt": "2026-12-21T12:20:00.000Z"
      }
    ]
  },
  "cashChangeRecord": {
    "id": "change_demo_001",
    "fareIntentId": "fare_demo_001",
    "cashReceivedETB": 50,
    "fareAmountETB": 35,
    "changeDueETB": 15,
    "recipientPhone": "+251900000000",
    "payoutMethod": "telebirr",
    "status": "pending"
  },
  "seatState": {
    "seatId": 4,
    "status": "paid_cash",
    "destinationStop": "Atlas"
  }
}
```

The JSON object above groups **three separate records** for illustration. API implementers can choose response envelopes and endpoint paths on the backend feature branch, but must keep these records and their fields unchanged. Any payment provider integration is outside the prototype's scope.

## Shared demo taxis (UI prototype only)

For group demos, phones can join one of two shared taxis. This layer is **not**
part of the wire contract above: it carries the same `FareIntent`,
`CashChangeRecord` and `SeatState` records unchanged, and every "paid" / "sent"
is still simulated.

| Room | Label | Plate |
| --- | --- | --- |
| `demo-taxi-1` | Taxi 1 | `AA-4182` |
| `demo-taxi-2` | Taxi 2 | `AA-7304` |

- A room's 10-minute TTL (600 s) starts with its first change (a booking, a
  route change, revealing a bonus seat). When it ends, the room is empty again:
  15 seats open, bonus seats hidden, no fares or adjustments, totals zero.
  Joining never starts the clock; the presenter can reset a room at any time.
- `GET /api/demo-sessions`: both rooms with seat counts and `remainingMs`.
  `POST /api/demo-sessions` `{ action: "join" | "create" | "reset", roomId }`.
- `GET /api/demo-sessions/[roomId]`: `{ state, version, sessionId, updatedAt,
  remainingMs, serverNow, backend }`. `POST`/`PUT` `{ action }` applies one
  ledger action (see `ShiftAction` in `lib/shift-core.ts`) with the same rules
  as the client and returns the snapshot plus `applied`.
- Storage: Upstash Redis / Vercel KV (`KV_REST_API_URL` + `KV_REST_API_TOKEN`,
  or `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`), one key per room
  with the room's TTL, version-checked writes. Without them: process memory
  (local dev only; not shared between serverless instances).
