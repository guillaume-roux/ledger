import 'server-only';
import { randomUUID } from 'node:crypto';
import type { User } from '@/features/users/users.domain';
import type { Currency } from '@/shared/money';

// Account and transfer records are plain shapes for now. They switch to the feature domains'
// z.infer types (accounts/transfers .domain.ts) once those exist (BACKLOG §3–4).
export type UserRecord = User;

export type AccountRecord = {
  id: string;
  ownerId: number;
  name: string;
  currency: Currency;
  balance: number;
  createdAt: string;
};

export type TransferRecord = {
  id: string;
  fromAccountId: string;
  toAccountId: string;
  debitedAmount: number;
  debitCurrency: Currency;
  creditedAmount: number;
  creditCurrency: Currency;
  rate: number;
  createdAt: string;
};

export type Store = {
  users: Map<number, UserRecord>;
  accounts: Map<string, AccountRecord>;
  transfers: TransferRecord[];
};

// SPEC §6. Balances in minor units.
const SEED: { name: string; accounts: { name: string; currency: Currency; balance: number }[] }[] = [
  {
    name: 'Alice',
    accounts: [
      { name: 'Main', currency: 'EUR', balance: 125000 },
      { name: 'Travel', currency: 'USD', balance: 30000 },
      { name: 'Savings', currency: 'CHF', balance: 0 },
    ],
  },
  {
    name: 'Bob',
    accounts: [
      { name: 'Main', currency: 'GBP', balance: 98050 },
      { name: 'Yen', currency: 'JPY', balance: 150000 },
    ],
  },
  { name: 'Carol', accounts: [] },
];

const MINUTE = 60_000;

/** Builds a freshly seeded store. Seed records get distinct, increasing timestamps in seed order. */
export function createSeededStore(now = Date.now()): Store {
  const store: Store = { users: new Map(), accounts: new Map(), transfers: [] };
  const recordCount = SEED.reduce((count, user) => count + 1 + user.accounts.length, 0);
  let tick = 0;
  const nextTimestamp = () => new Date(now - (recordCount - tick++) * MINUTE).toISOString();

  SEED.forEach((seedUser, index) => {
    const user: UserRecord = { id: index + 1, name: seedUser.name, createdAt: nextTimestamp() };
    store.users.set(user.id, user);

    for (const seedAccount of seedUser.accounts) {
      const account: AccountRecord = {
        id: randomUUID(),
        ownerId: user.id,
        ...seedAccount,
        createdAt: nextTimestamp(),
      };
      store.accounts.set(account.id, account);
    }
  });

  return store;
}

// Kept on globalThis so Next dev hot reloads and separately bundled route handlers share one store.
const globalForStore = globalThis as typeof globalThis & { __ledgerStore?: Store };

export function getStore(): Store {
  globalForStore.__ledgerStore ??= createSeededStore();
  return globalForStore.__ledgerStore;
}

/** Replaces the store with a fresh seed. For tests. */
export function resetStore(): Store {
  globalForStore.__ledgerStore = createSeededStore();
  return globalForStore.__ledgerStore;
}
