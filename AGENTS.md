# AGENTS.md

This file defines the architectural rules, technical stack, development conventions, and verification steps for contributors and AI coding agents working on this repository.

Functional scope and business rules live in [SPEC.md](SPEC.md). Planned work lives in [BACKLOG.md](BACKLOG.md). When this file and the code disagree, fix one of them in the same change.

---

## 1. Tech Stack & Runtime

- **Framework & Language:** TypeScript (strict), Next.js 16 (App Router), React 19
- **UI & Styling:** Material UI 9 (MUI)
- **Server / Async State:** TanStack Query 5
- **Forms & Validation:** `react-hook-form` + `zod` 4 (`@hookform/resolvers/zod`)
- **Backend:** Next.js Route Handlers (`src/app/api/**/route.ts`) over an in-memory store. No external database, no auth.
- **Testing & Mocking:** Jest (via `next/jest`), React Testing Library, Mock Service Worker (MSW)
- **Runtime:** Node.js ≥ 24.9 (LTS; `.nvmrc` pins 26). Package manager: npm.

---

## 2. Project Architecture (Feature-Sliced)

```
src/
├── app/                    # Routes only: pages compose feature components
│   ├── layout.tsx          # Root layout: reads the currentUserId cookie, wraps providers, UsersProvider, AppShell
│   ├── providers.tsx       # QueryClient, MUI theme, CssBaseline
│   ├── page.tsx            # Dashboard of the current user (only page)
│   ├── _components/        # Client compositions of several features' components (not routed)
│   └── api/                # Route handlers: parse with zod → call service → respond
├── features/
│   ├── accounts/
│   │   ├── accounts.domain.ts
│   │   ├── accounts.api.ts
│   │   ├── accounts.service.ts
│   │   ├── accounts.queries.ts
│   │   ├── accounts.context.tsx   # only if needed
│   │   ├── accounts.mocks.ts      # MSW handlers for component tests
│   │   └── components/
│   ├── transfers/          # same shape
│   ├── users/              # seeded users + current user (users.context.tsx, cookie-backed)
│   └── fx/                 # fx.domain.ts only: static rates + convert()
├── server/
│   ├── store.ts            # In-memory store + seed data, resetStore() for tests
│   └── route.ts            # handle(), parseJson(), DomainError → { error: { code, message } }
├── shared/                 # money.ts, date.ts (formatDate), errors.ts (error codes), http.ts (apiFetch, ApiError),
│                           # theme.ts (MUI theme), ui/ (generic components, e.g. AppShell)
└── test/                   # Test-only: server.ts (MSW server with every feature's handlers, started in jest.setup.ts),
                            # render.tsx (renderWithProviders: fresh QueryClient without retries + theme)
```

| File | Role |
|---|---|
| `x.domain.ts` | Zod schemas, inferred types and pure business rules. No I/O. Used by both client and server. |
| `x.api.ts` | Client `fetch` calls, one function per endpoint. Typed with domain types (responses are not re-validated). |
| `x.service.ts` | Server-side use cases used by route handlers (`import 'server-only'`). |
| `x.queries.ts` | Query key factory and TanStack Query / mutation hooks. Owns cache invalidation. |
| `x.context.tsx` | Feature UI state shared by several components. Never server data. |
| `x.mocks.ts` | MSW handlers matching the API contract, registered in `src/test/server.ts`. |
| `components/` | React components. Get their data through `x.queries.ts`. |

Only create the files a feature actually needs.

**Rules**
- Imports go `app → features → shared`. `shared/` never imports a feature.
- A screen that combines components from several features (and the UI state linking them) lives in `app/_components/`, since features can't import each other's components.
- A feature may import another feature's `domain`, `service`, `queries` or `context`, and in test code its `mocks` (so handlers share one set of mock data). No cycles: `transfers` may use `accounts` and `fx`; `accounts` may use `users`; never the other way round.
- No business logic in pages or route handlers.
- Server data lives only in the TanStack Query cache. The current user comes from `users.context.tsx`. Form state stays in react-hook-form.

---

## 3. Conventions

- **Types:** derive them from zod schemas (`z.infer`). No `any`. Validate request bodies (route handlers) and forms with zod.
- **Money:** amounts are integers in minor units everywhere. Convert to and from decimals only in forms and display (`Intl.NumberFormat`).
- **Errors:** the API returns `{ error: { code, message } }`. The UI branches on `code`.
- **UI:** use MUI components and theme tokens. Every view handles loading, error and empty states. Form fields have labels and inline errors.
- **Naming:** components in `PascalCase.tsx`. Tests sit next to the code they test (`*.test.ts(x)`).

---

## 4. Testing

Implementation time budget is 2 hours: test what carries risk, not every file. No end-to-end tests.

- **Domain:** unit tests for conversion and transfer rules (priority).
- **Service:** a failed transfer leaves balances unchanged (fresh store per test).
- **Components:** RTL + MSW for the transfer dialog. Render with `renderWithProviders` (`src/test/render.tsx`); the shared MSW server (`src/test/server.ts`) fails on unhandled requests, and tests override handlers with `server.use()`. Query by role or label. Never hit the real network.
- `src/test/` is imported only by tests and `jest.setup.ts`, never by app code.

---

## 5. Verification

Before you consider a change done, all of these must pass:

```bash
npm run lint
npm run typecheck   # tsc --noEmit
npm test
npm run build
```
