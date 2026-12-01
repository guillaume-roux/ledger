import 'server-only';
import { randomUUID } from 'node:crypto';
import { getAccount } from '@/features/accounts/accounts.service';
import { DomainError } from '@/server/route';
import { getStore } from '@/server/store';
import { checkTransfer, type CreateTransferRequest, type Transfer } from './transfers.domain';

/**
 * Moves `amount` (minor units of the From currency) between two accounts, converting it to the
 * To currency. Throws ACCOUNT_NOT_FOUND, SAME_ACCOUNT, AMOUNT_TOO_SMALL or INSUFFICIENT_FUNDS
 * without changing anything.
 */
export function createTransfer({ fromAccountId, toAccountId, amount }: CreateTransferRequest): Transfer {
  const from = getAccount(fromAccountId);
  const to = getAccount(toAccountId);

  // BR-1, BR-2, BR-4 on the stored balances, at the moment the transfer runs.
  const check = checkTransfer(from, to, amount);
  if (!check.ok) throw new DomainError(check.code, check.message);

  const transfer: Transfer = Object.freeze({
    id: randomUUID(),
    fromAccountId,
    toAccountId,
    debitedAmount: amount,
    debitCurrency: from.currency,
    creditedAmount: check.creditedAmount,
    creditCurrency: to.currency,
    rate: check.rate,
    createdAt: new Date().toISOString(),
  });

  // BR-3: every check is done above, and nothing below can throw or yield. The debit, the credit
  // and the record are applied together, with no await in between, so no request sees a partial transfer.
  const store = getStore();
  store.accounts.set(from.id, { ...from, balance: from.balance - amount });
  store.accounts.set(to.id, { ...to, balance: to.balance + check.creditedAmount });
  // BR-5: records are frozen and only ever appended.
  store.transfers.push(transfer);

  return { ...transfer };
}
