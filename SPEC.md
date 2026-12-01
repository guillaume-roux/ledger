# SPEC.md: Ledger

A web app to view and manage bank accounts and to transfer funds between them.

## 1. Decisions

- The backend is Next.js Route Handlers over an in-memory store, seeded on boot. Data resets on restart.
- There is no auth or authorization. The current user is picked from a switcher in the header and stored in a cookie (`currentUserId`), which stands in for a session. The first seeded user is the default, also when the cookie points to an unknown user.
- Users exist only to own accounts. They are seeded and can't be created or edited from the app.
- Currencies are limited to `EUR`, `USD`, `GBP`, `CHF` and `JPY` (JPY has 0 decimals).
- Amounts are integers in minor units (cents).
- Exchange rates are a static table in `fx.domain.ts`, used by both server and client. There is no rates endpoint.
- Money and dates are formatted with a single locale (`en-GB`).
- The server enforces every rule. The client checks the same rules early, for UX.

## 2. Model

**User:** `id` (int ≥ 1), `name`, `createdAt`.

**Account:** `id` (UUID), `ownerId` (references `User.id`), `name` (1–50 chars, not unique), `currency`, `balance` (minor units, ≥ 0), `createdAt`.

**Transfer:** `id`, `fromAccountId`, `toAccountId`, `debitedAmount`, `debitCurrency`, `creditedAmount`, `creditCurrency`, `rate`, `createdAt`.

**Rates** (vs EUR, illustrative): `EUR 1`, `USD 1.08`, `GBP 0.85`, `CHF 0.95`, `JPY 175`.

## 3. Features

### Header
- A user switcher lists the seeded users. Changing it updates the cookie and reloads the dashboard data.

### Dashboard (`/`)
The dashboard of the current user. It is the only page.

**My accounts**
- A list of the current user's accounts shows name, currency, formatted balance and creation date, newest first.
- An empty state invites the user to create a first account.

**Create an account**
- A "New account" dialog has these fields:
  - name (required)
  - currency (select)
  - initial balance (≥ 0, default 0, at most as many decimals as the currency allows)
- The owner is always the current user.

**Rename an account**
- Each account has a "Rename" action that opens a dialog with the name prefilled.
- Only the name can change.

**Transfer**
- Each account has a "Transfer" action. The dashboard also has a global "Transfer" button. Both open a transfer dialog.
- The dialog has three fields:
  - From: one of the current user's accounts, preselected when opened from an account
  - To: any other account, including other users' accounts. Each option shows owner name, account name and currency. Other users' balances aren't shown.
  - Amount, in the From account's currency
- The dialog shows the From account's available balance.
- When the currencies differ, it previews the rate and the amount the recipient will receive.
- On success, the dialog closes, a confirmation appears and the balances refresh.

## 4. Business Rules

| ID | Rule |
|---|---|
| BR-1 | The From and To accounts must be different. |
| BR-2 | The From balance must be ≥ the amount, checked on the server when the transfer runs. |
| BR-3 | The debit, the credit and the transfer record are applied together, or none of them is. |
| BR-4 | The amount must be > 0, and the converted amount must be > 0 (e.g. ¥1 to a GBP account fails). |
| BR-5 | Every successful transfer is saved in the store and never modified. |
| BR-6 | An account's `ownerId` must reference an existing user. |
| BR-7 | An account's currency and owner never change. Only its name can change. |

Ownership (transferring only from your own accounts, renaming only your own accounts) is enforced in the UI only. Without auth, the server can't verify who is calling.

**Conversion** (multiply first, divide once, to avoid float drift):

```
credited = round( amount × rates[to] × 10^exp(to) / (rates[from] × 10^exp(from)) )
```

Example: 10000 EUR (€100.00) becomes 10800 USD ($108.00).

## 5. API

| Method | Path | Body / Query | Success | Errors |
|---|---|---|---|---|
| GET | `/api/users` | | 200 `User[]` | |
| GET | `/api/accounts` | `?ownerId` (optional) | 200 `Account[]` | 400 |
| POST | `/api/accounts` | `{ ownerId, name, currency, initialBalance? }` | 201 `Account` | 400, 404 |
| PATCH | `/api/accounts/:id` | `{ name }` | 200 `Account` | 400, 404 |
| POST | `/api/transfers` | `{ fromAccountId, toAccountId, amount }` | 201 `Transfer` | 400, 404, 422 |

Without `ownerId`, `GET /api/accounts` returns every account. The transfer dialog uses this to list recipients.

Error body: `{ error: { code, message } }`. The codes are:

| Code | Status |
|---|---|
| `VALIDATION_ERROR` | 400 |
| `USER_NOT_FOUND` | 404 |
| `ACCOUNT_NOT_FOUND` | 404 |
| `SAME_ACCOUNT` | 422 |
| `INSUFFICIENT_FUNDS` | 422 |
| `AMOUNT_TOO_SMALL` | 422 |

## 6. Seed Data

| User | Accounts |
|---|---|
| 1 Alice | Main (EUR 1,250.00), Travel (USD 300.00), Savings (CHF 0.00) |
| 2 Bob | Main (GBP 980.50), Yen (JPY 150,000) |
| 3 Carol | none (empty state) |

## 7. Out of Scope

- Transfer history. Transfers are already saved (BR-5), so it only needs `GET /api/transfers?accountId=` and a "Recent transfers" section.
- IBAN or other bank identifiers. These are not in the brief, and proper validation (country formats, mod-97 checksum) doesn't fit the time budget.
- Auth and server-side ownership checks.
- End-to-end tests.
