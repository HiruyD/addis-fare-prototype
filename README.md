# Addis Fare Prototype

A clickable prototype for an Apple Pay-like Addis Ababa minibus taxi fare experience. Passengers will be able to select a route and seat, see a fare, and simulate payment with Telebirr, CBE/mobile banking, a bank QR code, or cash with digital change. A Weyala view will show seat and payment states. **All fares and payments are mock data; this project does not move money.**

## Run locally

Requires Node.js 20.9 or newer.

```bash
npm ci
npm run dev
```

Open http://localhost:3000. Check a production build with `npm run build`; run `npm run lint` for ESLint.

## Project layout

- `app/`: Next.js App Router pages, layouts, styling, and future route handlers.
- `lib/contracts.ts`: TypeScript definitions of the JSON wire contract.
- `data/mock-routes.json`: illustrative Addis Ababa routes and ETB tariffs.
- `SPEC.md`: frozen field names, states, examples, and route conventions for parallel work.
- `AGENTS.md`: feature branch ownership and build rules.

`main` holds the shared scaffold. Backend/API/ledger simulation belongs on `feat/ledger-sim`; Passenger and Weyala UI belongs on `feat/ui-prototype`. Make changes through pull requests and keep the shared contract synchronized before changing either implementation.

## Vercel

The repository is intended to be linked to Vercel with `main` as its production branch. The Git integration deploys `main` and gives feature branches and pull requests preview deployments. No payment credentials are needed.
