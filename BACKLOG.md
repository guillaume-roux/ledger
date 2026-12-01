# BACKLOG.md

Implementation time budget: 2 hours. Ordered task list. Each section ends with lint, typecheck, tests and build passing (AGENTS.md §5).

## 0. Setup
- [x] Scaffold Next.js app, MUI, TanStack Query, Jest + MSW
- [x] App shell: app bar, page container

## 1. Foundations
- [x] `shared/money`: currencies, exponents, decimal ↔ minor units, `formatMoney`
- [x] `shared/http`: fetch wrapper, `ApiError`
- [x] `server/store.ts`: in-memory store, seed data (SPEC §6), reset for tests
- [x] Route handler helper: domain errors → status + error body

## 2. Users
- [x] `GET /api/users`, `users.queries`
- [x] Current user cookie + `users.context.tsx` + header switcher

## 3. Accounts
- [x] Domain + service + `GET/POST /api/accounts`, `PATCH /api/accounts/:id`
- [x] Queries + "My accounts" list (loading, error, empty)
- [x] Create and rename dialogs

## 4. Transfers
- [x] `fx.domain`: rate table + `convert()`, unit tests
- [x] Transfer domain + service + `POST /api/transfers`, unit + service tests
- [x] Transfer dialog with conversion preview and error codes, component test (MSW)

## 5. Delivery
- [x] README: how to run, decisions, trade-offs, what was left out

## Out of scope
- Transfer history, IBAN, auth / server-side ownership checks, end-to-end tests
