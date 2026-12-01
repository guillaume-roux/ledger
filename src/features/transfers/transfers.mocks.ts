import { http, HttpResponse } from 'msw';
import { mockAccounts } from '@/features/accounts/accounts.mocks';
import type { ErrorBody } from '@/shared/errors';
import { checkTransfer, type CreateTransferRequest, type Transfer } from './transfers.domain';

/** Applies the transfer rules to the mock accounts. Stateless: balances don't change. */
export const transfersHandlers = [
  http.post('*/api/transfers', async ({ request }) => {
    const { fromAccountId, toAccountId, amount } = (await request.json()) as CreateTransferRequest;
    const from = mockAccounts.find((a) => a.id === fromAccountId);
    const to = mockAccounts.find((a) => a.id === toAccountId);
    if (!from || !to) {
      return HttpResponse.json<ErrorBody>(
        { error: { code: 'ACCOUNT_NOT_FOUND', message: 'Account does not exist.' } },
        { status: 404 },
      );
    }

    const check = checkTransfer(from, to, amount);
    if (!check.ok) {
      return HttpResponse.json<ErrorBody>({ error: { code: check.code, message: check.message } }, { status: 422 });
    }

    const transfer: Transfer = {
      id: '00000000-0000-4000-8000-0000000000aa',
      fromAccountId,
      toAccountId,
      debitedAmount: amount,
      debitCurrency: from.currency,
      creditedAmount: check.creditedAmount,
      creditCurrency: to.currency,
      rate: check.rate,
      createdAt: new Date().toISOString(),
    };
    return HttpResponse.json(transfer, { status: 201 });
  }),
];
