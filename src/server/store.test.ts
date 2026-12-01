/**
 * @jest-environment node
 */
import { getStore, resetStore } from './store';

beforeEach(() => {
  resetStore();
});

it('seeds the users and accounts from SPEC §6', () => {
  const store = getStore();

  expect([...store.users.values()].map((u) => [u.id, u.name])).toEqual([
    [1, 'Alice'],
    [2, 'Bob'],
    [3, 'Carol'],
  ]);

  const accounts = [...store.accounts.values()].map((a) => [a.ownerId, a.name, a.currency, a.balance]);
  expect(accounts).toEqual([
    [1, 'Main', 'EUR', 125000],
    [1, 'Travel', 'USD', 30000],
    [1, 'Savings', 'CHF', 0],
    [2, 'Main', 'GBP', 98050],
    [2, 'Yen', 'JPY', 150000],
  ]);
  expect(store.transfers).toEqual([]);
});

it('gives every account a unique id and distinct creation dates', () => {
  const accounts = [...getStore().accounts.values()];

  expect(new Set(accounts.map((a) => a.id)).size).toBe(accounts.length);
  const timestamps = accounts.map((a) => Date.parse(a.createdAt));
  expect(timestamps).toEqual([...timestamps].sort((a, b) => a - b));
  expect(new Set(timestamps).size).toBe(timestamps.length);
});

it('returns the same store until it is reset', () => {
  const store = getStore();
  const [first] = store.accounts.values();
  first!.balance = 1;

  expect(getStore()).toBe(store);

  const fresh = resetStore();
  expect(fresh).not.toBe(store);
  expect(getStore()).toBe(fresh);
  expect([...fresh.accounts.values()][0]!.balance).toBe(125000);
});
