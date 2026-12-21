<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Addis Fare collaboration rules

- Work strictly on feature branches after the initial scaffold lands on `main`. Use `feat/ledger-sim` for backend, App Router API handlers, mock payment behavior, and ledger simulation. Use `feat/ui-prototype` for Passenger and Weyala UI. Do not commit feature work directly to `main`.
- Treat `SPEC.md`, `lib/contracts.ts`, and `data/mock-routes.json` as shared contract material. Import the shared types, honor the exact JSON names and enum values, and agree on any contract change in a shared PR before either feature branch depends on it.
- Keep all Telebirr, CBE/mobile banking, bank QR, and digital change flows mock only. Avoid real payment keys, tokens, customer data, and production provider calls; do not commit secrets or `.env` files.
- Run `npm run build` and ensure it passes before opening a pull request. Use `npm run lint` to catch code quality issues.
