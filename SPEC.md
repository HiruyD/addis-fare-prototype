# Shared contract — prototype v1

This document and [`lib/contracts.ts`](lib/contracts.ts) define the **same JSON contract** for Passenger/Redat UI and API/ledger simulation. Treat the field names and enum strings below as fixed for both feature branches. Changes to this contract should be reviewed in a shared PR before either branch adopts them. All payment responses, balances, tariffs, phone numbers, and transfer confirmations are simulated.

## Terminology

The minibus crew member who collects fares and manages seats is the **Redat (ረዳት)**. Use this term in code, UI and docs.

## Wire conventions

- JSON keys use the exact camelCase spelling below. Each listed field is required; do not omit it.
- IDs (`id`, `fareIntentId`, `taxiCode`, `routeId`) and stop names are strings. Treat IDs as opaque; match route IDs and stop names to `data/mock-routes.json` exactly.
- ETB fields are JSON numbers representing **whole birr** (nonnegative integers); no currency symbols, decimal strings, or floating point amounts. `amountETB` and `fareAmountETB` must be positive; `cashReceivedETB >= fareAmountETB`; `changeDueETB = cashReceivedETB - fareAmountETB`.
- `seatId` is a JSON integer from **1 through 15**, inclusive. A taxi has 15 passenger seats, laid out as: driver + seats 1–2 in the front row; rows of three (3–5, 6–8, 9–11); and a back row of four (12–15). The Passenger seat picker and the Redat (ረዳት) manifest render these same IDs in that layout.
- `createdAt` is a UTC ISO 8601 timestamp string, e.g. `"2026-12-21T12:00:00.000Z"`.
- `destinationStop` on `SeatState` is `null` when the seat is empty; otherwise it is a stop name from the selected route. JSON `null` is explicit, not an omitted key.
- `recipientPhone` is a string (mock Ethiopian E.164 format such as `"+251900000000"`). Never send real change or store actual customer data in this prototype.

## Shared objects

```ts
type SeatId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15;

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

## Mock Addis routes and tariffs

The machine-readable fixture is [`data/mock-routes.json`](data/mock-routes.json). Its records have `routeId`, ordered `stops`, and `fares` entries with `originStop`, `destinationStop`, and `amountETB`. These are **illustrative prototype tariffs**, not official fares. Only the listed origin/destination pairs are supported; no automatic reverse fares.

| `routeId` | `originStop` | `destinationStop` | `amountETB` |
| --- | --- | --- | ---: |
| `bole-medhanialem-megenagna` | Bole Medhanialem | Megenagna | 20 |
| `piassa-mexico-saris` | Piassa | Mexico | 18 |
| `piassa-mexico-saris` | Mexico | Saris | 22 |
| `piassa-mexico-saris` | Piassa | Saris | 40 |

## Example JSON

```json
{
  "fareIntent": {
    "id": "fare_demo_001",
    "taxiCode": "ADD-1042",
    "routeId": "bole-medhanialem-megenagna",
    "originStop": "Bole Medhanialem",
    "destinationStop": "Megenagna",
    "amountETB": 20,
    "seatId": 4,
    "paymentMethod": "cash",
    "status": "paid",
    "createdAt": "2026-12-21T12:00:00.000Z"
  },
  "cashChangeRecord": {
    "id": "change_demo_001",
    "fareIntentId": "fare_demo_001",
    "cashReceivedETB": 50,
    "fareAmountETB": 20,
    "changeDueETB": 30,
    "recipientPhone": "+251900000000",
    "payoutMethod": "telebirr",
    "status": "pending"
  },
  "seatState": {
    "seatId": 4,
    "status": "paid_cash",
    "destinationStop": "Megenagna"
  }
}
```

The JSON object above groups **three separate records** for illustration. API implementers can choose response envelopes and endpoint paths on the backend feature branch, but must keep these records and their fields unchanged. Any payment provider integration is outside the prototype's scope.
