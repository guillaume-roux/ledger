/**
 * @jest-environment node
 */
import { listAccounts } from '@/features/accounts/accounts.service';
import { resetStore } from '@/server/store';
import { POST } from './route';

function post(body: unknown) {
  return POST(
    new Request('http://localhost/api/transfers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );
}

beforeEach(() => {
  resetStore();
});

function aliceAccounts() {
  const [savings, travel, main] = listAccounts(1);
  return { main: main!, travel: travel!, savings: savings! };
}

describe('POST /api/transfers', () => {
  it('creates a transfer and returns 201', async () => {
    const { main, travel } = aliceAccounts();

    const response = await post({ fromAccountId: main.id, toAccountId: travel.id, amount: 10000 });

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ debitedAmount: 10000, debitCurrency: 'EUR', creditedAmount: 10800, creditCurrency: 'USD' });
  });

  it.each([
    ['malformed JSON', () => '{', 400, 'VALIDATION_ERROR'],
    ['a decimal amount', ({ main, travel }) => ({ fromAccountId: main.id, toAccountId: travel.id, amount: 1.5 }), 400, 'VALIDATION_ERROR'],
    ['a missing account', ({ main }) => ({ fromAccountId: main.id, toAccountId: '00000000-0000-4000-8000-000000000000', amount: 1 }), 404, 'ACCOUNT_NOT_FOUND'],
    ['the same account', ({ main }) => ({ fromAccountId: main.id, toAccountId: main.id, amount: 1 }), 422, 'SAME_ACCOUNT'],
    ['insufficient funds', ({ savings, main }) => ({ fromAccountId: savings.id, toAccountId: main.id, amount: 1 }), 422, 'INSUFFICIENT_FUNDS'],
    ['a zero amount', ({ main, travel }) => ({ fromAccountId: main.id, toAccountId: travel.id, amount: 0 }), 422, 'AMOUNT_TOO_SMALL'],
    ['an amount that converts to 0', () => {
      const [yen, bobMain] = listAccounts(2);
      return { fromAccountId: yen!.id, toAccountId: bobMain!.id, amount: 1 };
    }, 422, 'AMOUNT_TOO_SMALL'],
  ] satisfies [string, (a: ReturnType<typeof aliceAccounts>) => unknown, number, string][])(
    'rejects %s',
    async (_, makeBody, status, code) => {
      const response = await post(makeBody(aliceAccounts()));
      expect(response.status).toBe(status);
      expect((await response.json()).error.code).toBe(code);
    },
  );
});
