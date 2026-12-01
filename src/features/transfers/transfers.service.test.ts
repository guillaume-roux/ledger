/**
 * @jest-environment node
 */
import { getAccount, listAccounts } from '@/features/accounts/accounts.service';
import { getStore, resetStore } from '@/server/store';
import { createTransfer } from './transfers.service';

const MISSING_ID = '00000000-0000-4000-8000-000000000000';

function seededAccounts() {
  const find = (ownerId: number, name: string) => {
    const account = listAccounts(ownerId).find((a) => a.name === name);
    if (!account) throw new Error(`No seeded account ${name}`);
    return account;
  };
  return {
    aliceMain: find(1, 'Main'), // EUR 1,250.00
    aliceTravel: find(1, 'Travel'), // USD 300.00
    aliceSavings: find(1, 'Savings'), // CHF 0.00
    bobMain: find(2, 'Main'), // GBP 980.50
    bobYen: find(2, 'Yen'), // JPY 150,000
  };
}

function snapshot() {
  const store = getStore();
  return { accounts: structuredClone([...store.accounts.values()]), transfers: [...store.transfers] };
}

beforeEach(() => {
  resetStore();
});

describe('createTransfer', () => {
  it('debits, credits with conversion and records the transfer', () => {
    const { aliceMain, aliceTravel } = seededAccounts();

    const transfer = createTransfer({ fromAccountId: aliceMain.id, toAccountId: aliceTravel.id, amount: 10000 });

    expect(transfer).toEqual({
      id: expect.any(String),
      fromAccountId: aliceMain.id,
      toAccountId: aliceTravel.id,
      debitedAmount: 10000,
      debitCurrency: 'EUR',
      creditedAmount: 10800,
      creditCurrency: 'USD',
      rate: expect.closeTo(1.08),
      createdAt: expect.any(String),
    });
    expect(getAccount(aliceMain.id).balance).toBe(115000);
    expect(getAccount(aliceTravel.id).balance).toBe(40800);
    expect(getStore().transfers).toEqual([transfer]);
  });

  it('transfers to another user’s account, down to a zero balance', () => {
    const { aliceTravel, bobYen } = seededAccounts();

    createTransfer({ fromAccountId: aliceTravel.id, toAccountId: bobYen.id, amount: 30000 });

    expect(getAccount(aliceTravel.id).balance).toBe(0);
    // $300.00 → ¥48,611.11… → ¥48,611
    expect(getAccount(bobYen.id).balance).toBe(150000 + 48611);
  });

  it('saves records that cannot be modified (BR-5)', () => {
    const { aliceMain, aliceTravel } = seededAccounts();
    const returned = createTransfer({ fromAccountId: aliceMain.id, toAccountId: aliceTravel.id, amount: 100 });

    returned.debitedAmount = 1;
    const [saved] = getStore().transfers;
    expect(saved!.debitedAmount).toBe(100);
    expect(Object.isFrozen(saved)).toBe(true);
  });

  describe('failures leave balances and transfers unchanged (BR-3)', () => {
    it.each([
      ['SAME_ACCOUNT', (a: ReturnType<typeof seededAccounts>) => ({ fromAccountId: a.aliceMain.id, toAccountId: a.aliceMain.id, amount: 100 })],
      ['INSUFFICIENT_FUNDS', (a: ReturnType<typeof seededAccounts>) => ({ fromAccountId: a.aliceMain.id, toAccountId: a.aliceTravel.id, amount: 125001 })],
      ['INSUFFICIENT_FUNDS', (a: ReturnType<typeof seededAccounts>) => ({ fromAccountId: a.aliceSavings.id, toAccountId: a.aliceMain.id, amount: 1 })],
      ['AMOUNT_TOO_SMALL', (a: ReturnType<typeof seededAccounts>) => ({ fromAccountId: a.aliceMain.id, toAccountId: a.aliceTravel.id, amount: 0 })],
      // ¥1 is worth 0.49 pence, which rounds to 0 (BR-4).
      ['AMOUNT_TOO_SMALL', (a: ReturnType<typeof seededAccounts>) => ({ fromAccountId: a.bobYen.id, toAccountId: a.bobMain.id, amount: 1 })],
      ['ACCOUNT_NOT_FOUND', (a: ReturnType<typeof seededAccounts>) => ({ fromAccountId: MISSING_ID, toAccountId: a.aliceMain.id, amount: 100 })],
      ['ACCOUNT_NOT_FOUND', (a: ReturnType<typeof seededAccounts>) => ({ fromAccountId: a.aliceMain.id, toAccountId: MISSING_ID, amount: 100 })],
    ])('%s', (code, makeRequest) => {
      const request = makeRequest(seededAccounts());
      const before = snapshot();

      expect(() => createTransfer(request)).toThrow(expect.objectContaining({ code }));
      expect(snapshot()).toEqual(before);
    });
  });
});
