import type { Account } from '@/features/accounts/accounts.domain';
import { checkTransfer, createTransferFormSchema, toCreateTransferRequest, type TransferFormValues } from './transfers.domain';

const account = (id: string, currency: Account['currency'], balance: number): Account => ({
  id,
  ownerId: 1,
  name: id,
  currency,
  balance,
  createdAt: '2026-01-01T00:00:00.000Z',
});

const eur = account('eur', 'EUR', 10000);
const usd = account('usd', 'USD', 0);
const jpy = account('jpy', 'JPY', 500);
const gbp = account('gbp', 'GBP', 0);

describe('checkTransfer', () => {
  it('passes and returns the conversion', () => {
    expect(checkTransfer(eur, usd, 10000)).toEqual({ ok: true, creditedAmount: 10800, rate: expect.closeTo(1.08) });
  });

  it('allows the whole balance', () => {
    expect(checkTransfer(jpy, eur, 500).ok).toBe(true);
  });

  it.each([
    ['the same account (BR-1)', eur, eur, 100, 'SAME_ACCOUNT'],
    ['a zero amount (BR-4)', eur, usd, 0, 'AMOUNT_TOO_SMALL'],
    ['a negative amount (BR-4)', eur, usd, -1, 'AMOUNT_TOO_SMALL'],
    ['an amount that converts to 0 (BR-4)', jpy, gbp, 1, 'AMOUNT_TOO_SMALL'],
    ['more than the balance (BR-2)', eur, usd, 10001, 'INSUFFICIENT_FUNDS'],
    ['an empty From account (BR-2)', usd, eur, 1, 'INSUFFICIENT_FUNDS'],
  ])('rejects %s', (_, from, to, amount, code) => {
    expect(checkTransfer(from, to, amount)).toMatchObject({ ok: false, code });
  });

  it('checks the same account before anything else', () => {
    expect(checkTransfer(usd, usd, 0)).toMatchObject({ code: 'SAME_ACCOUNT' });
  });
});

describe('createTransferFormSchema', () => {
  const accounts = [eur, usd, jpy, gbp];
  const schema = createTransferFormSchema((id) => accounts.find((a) => a.id === id));

  const errors = (values: TransferFormValues) => {
    const result = schema.safeParse(values);
    return result.success ? {} : Object.fromEntries(result.error.issues.map((i) => [i.path.join('.'), i.message]));
  };

  it('accepts a valid transfer', () => {
    expect(errors({ fromAccountId: 'eur', toAccountId: 'usd', amount: '100.00' })).toEqual({});
  });

  it.each([
    [{ fromAccountId: '', toAccountId: '', amount: '' }, { fromAccountId: expect.any(String), toAccountId: expect.any(String), amount: 'Enter an amount.' }],
    [{ fromAccountId: 'eur', toAccountId: 'eur', amount: '1' }, { toAccountId: 'Choose a different account.' }],
    [{ fromAccountId: 'eur', toAccountId: 'usd', amount: '-5' }, { amount: 'Enter a positive amount.' }],
    [{ fromAccountId: 'eur', toAccountId: 'usd', amount: '0' }, { amount: 'The amount is too small.' }],
    [{ fromAccountId: 'jpy', toAccountId: 'gbp', amount: '1' }, { amount: 'The amount is too small.' }],
    [{ fromAccountId: 'eur', toAccountId: 'usd', amount: '1.234' }, { amount: 'Too many decimals for this currency.' }],
    [{ fromAccountId: 'jpy', toAccountId: 'usd', amount: '1.5' }, { amount: 'Too many decimals for this currency.' }],
    [{ fromAccountId: 'eur', toAccountId: 'usd', amount: '100.01' }, { amount: 'The amount exceeds the available balance.' }],
  ])('rejects %o', (values, expected) => {
    expect(errors(values)).toEqual(expected);
  });
});

describe('toCreateTransferRequest', () => {
  it('converts the amount to minor units of the From currency', () => {
    expect(toCreateTransferRequest({ fromAccountId: 'eur', toAccountId: 'usd', amount: '12.5' }, eur)).toEqual({
      fromAccountId: 'eur',
      toAccountId: 'usd',
      amount: 1250,
    });
  });
});
