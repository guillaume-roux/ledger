# Ledger

A small web app to view and manage bank accounts and transfer funds between them, including across currencies. Built in about 4 hours: 2 on the spec, plan and agent rules, then 2 on implementation. I aimed for 3; the upfront design took longer than planned, and I kept the implementation to its 2 hours. The functional scope and business rules (BR-1 to BR-7) are in [SPEC.md](SPEC.md). Architecture rules and conventions are in [AGENTS.md](AGENTS.md).

## Getting started

Requirements: Node.js ≥ 24.9 (`.nvmrc` pins 26) and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Data lives in memory and resets when the server restarts.

Use the user switcher in the header to change user:

| User | Accounts |
|---|---|
| Alice | Main (EUR 1,250.00), Travel (USD 300.00), Savings (CHF 0.00) |
| Bob | Main (GBP 980.50), Yen (JPY 150,000) |
| Carol | none (shows the empty state) |

Things worth trying:
- EUR → USD transfer: the dialog previews the rate and the received amount.
- More than the balance: `INSUFFICIENT_FUNDS`.
- As Bob, ¥1 from Yen to Main (GBP): the converted amount rounds to 0, so `AMOUNT_TOO_SMALL` (BR-4).

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Jest: unit, service, route and component tests |

A change is done when `lint`, `typecheck`, `test` and `build` all pass.

## Stack

TypeScript (strict), Next.js 16 (App Router), React 19, MUI 9, TanStack Query 5, react-hook-form + zod 4. Jest, React Testing Library and MSW for tests.

## Architecture

The code is organised by feature (`accounts`, `transfers`, `users`, `fx`), each split by role:

- `x.domain.ts`: zod schemas, types and pure rules. Shared by client and server.
- `x.service.ts`: server-side use cases (`server-only`).
- `x.api.ts` / `x.queries.ts`: client fetch calls and TanStack Query hooks.
- `components/`: the feature's React components.

Route handlers in `src/app/api` only parse the request with zod, call a service and map `DomainError`s to `{ error: { code, message } }`. Imports go `app → features → shared`, and feature dependencies run one way (`transfers → accounts → users`, `transfers → fx`). See [AGENTS.md §2](AGENTS.md#2-project-architecture-feature-sliced).

## Decisions

- **The backend is mocked with Next.js Route Handlers over an in-memory store.** One `npm run dev` runs frontend and backend together, with no containers or external services. The store is kept on `globalThis` so hot reloads and route bundles share it.
- **Cookie-based "current user" instead of auth.** The `currentUserId` cookie stands in for a session. The server reads it in the root layout so the first render already shows the right user.
- **Money as integers in minor units.** Decimals appear only in form inputs and in `Intl.NumberFormat` display (locale `en-GB`). Each currency has its exponent (JPY has 0).
- **Static exchange rates shared by client and server.** `fx.domain.ts` holds the table and `convert()`. The dialog previews exactly what the server will credit. Conversion uses BigInt with rates scaled to integers: multiply first, divide once, round half up. That way no float drift appears. The rates are illustrative, and JPY is set to 175 so a ¥1 → GBP transfer really rounds to 0 and exercises BR-4.
- **Rules checked twice.** The same `checkTransfer()` from `transfers.domain.ts` runs in the dialog's form schema for early feedback and on the server against stored balances when the transfer runs (BR-2).
- **Stable error codes.** The UI branches on `code` (`SAME_ACCOUNT`, `INSUFFICIENT_FUNDS`, `AMOUNT_TOO_SMALL`, …), never on messages. After `INSUFFICIENT_FUNDS` or `ACCOUNT_NOT_FOUND`, the accounts are refetched because the dialog's view was stale.
- **Server data only in the TanStack Query cache.** A successful transfer invalidates the account queries, so balances refresh without manual cache edits.

## Trade-offs

With about 2 hours of implementation time, I spent it on the correctness of money movement and kept the rest simple.

- **Atomicity from the runtime, not a transaction.** Every check runs before any write, and the debit, credit and record are written with no `await` in between, so BR-3 holds in a single Node process. *In production:* a database transaction, plus an idempotency key against double submits.
- **Ownership enforced only in the UI.** Auth is out of scope, and a server-side check is meaningless without knowing who is calling. *In production:* a real session, and the transfer and rename services check that the caller owns the account.
- **The client trusts response types.** Every request is validated with zod on the server. Re-parsing the responses of an API I own would double the validation work for little gain. *I'd add it* for a third-party API.
- **Tests where the risk is.** Conversion and transfer rules, "a failed transfer leaves balances unchanged", route handlers, and the transfer dialog against MSW. No end-to-end tests, and no tests for the create and rename dialogs.

## Left out / next steps

**Not done in the time budget**

1. Transfer history: `GET /api/transfers?accountId=` and a "Recent transfers" section. Transfers are already stored and immutable (BR-5).
2. Tests for the create and rename dialogs.
3. E2E tests for the transfer flow.

**Beyond scope, for production:**

- Auth and server-side ownership checks.
- A real database with transactional transfers.
- Live exchange rates, with the rate locked at confirmation.
- IBAN and other bank identifiers.

## How it was built

I wrote the three project docs first, before any code (the first 2 hours), then used an AI coding agent with them as its working context:

- [SPEC.md](SPEC.md): my assumptions and business rules.
- [BACKLOG.md](BACKLOG.md): the ordered plan, one small step at a time.
- [AGENTS.md](AGENTS.md): the architecture rules and conventions the agent had to follow.

Each step ended with lint, typecheck, tests and build passing, and I reviewed every change before committing it.

Things I corrected along the way:
- Dashboard placement (the most important change). I had not planned for it, and it was the only choice I found that went against the architecture I had set. I added the `_components/` folder and its rule to AGENTS.md.
- JPY rate. I changed it to be able to verify the "converted amount must be > 0" rule (BR-4).
- UX. Some light changes like changing the select focus css.
