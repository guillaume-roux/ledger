/**
 * @jest-environment node
 */
import { DomainError } from '@/server/route';
import { getStore, resetStore } from '@/server/store';
import { createAccount, getAccount, listAccounts, renameAccount } from './accounts.service';

beforeEach(() => {
  resetStore();
});

describe('listAccounts', () => {
  it('lists every account newest first', () => {
    expect(listAccounts().map((a) => [a.ownerId, a.name])).toEqual([
      [2, 'Yen'],
      [2, 'Main'],
      [1, 'Savings'],
      [1, 'Travel'],
      [1, 'Main'],
    ]);
  });

  it('filters by owner', () => {
    expect(listAccounts(1).map((a) => a.name)).toEqual(['Savings', 'Travel', 'Main']);
    expect(listAccounts(3)).toEqual([]);
    expect(listAccounts(99)).toEqual([]);
  });

  it('returns copies that do not change the store', () => {
    const [first] = listAccounts();
    first!.balance = 1;
    expect(getAccount(first!.id).balance).not.toBe(1);
  });
});

describe('createAccount', () => {
  it('creates an account for an existing user, listed first', () => {
    const account = createAccount({ ownerId: 3, name: 'Wallet', currency: 'JPY', initialBalance: 500 });

    expect(account).toEqual({
      id: expect.any(String),
      ownerId: 3,
      name: 'Wallet',
      currency: 'JPY',
      balance: 500,
      createdAt: expect.any(String),
    });
    expect(getStore().accounts.get(account.id)).toEqual(account);
    expect(listAccounts(3)).toEqual([account]);

    const second = createAccount({ ownerId: 3, name: 'Second', currency: 'EUR', initialBalance: 0 });
    expect(listAccounts(3).map((a) => a.id)).toEqual([second.id, account.id]);
  });

  it('throws USER_NOT_FOUND for an unknown owner and creates nothing (BR-6)', () => {
    const before = getStore().accounts.size;

    expect(() => createAccount({ ownerId: 99, name: 'Ghost', currency: 'EUR', initialBalance: 0 })).toThrow(
      expect.objectContaining({ code: 'USER_NOT_FOUND' }),
    );
    expect(getStore().accounts.size).toBe(before);
  });
});

describe('renameAccount', () => {
  it('changes only the name (BR-7)', () => {
    const [original] = listAccounts(1);

    const renamed = renameAccount(original!.id, { name: 'Rainy day' });

    expect(renamed).toEqual({ ...original, name: 'Rainy day' });
    expect(getAccount(original!.id)).toEqual(renamed);
  });

  it('throws ACCOUNT_NOT_FOUND for an unknown account', () => {
    expect(() => renameAccount('missing', { name: 'x' })).toThrow(DomainError);
    expect(() => renameAccount('missing', { name: 'x' })).toThrow(
      expect.objectContaining({ code: 'ACCOUNT_NOT_FOUND' }),
    );
  });
});
