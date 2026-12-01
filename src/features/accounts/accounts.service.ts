import 'server-only';
import { randomUUID } from 'node:crypto';
import { getUser } from '@/features/users/users.service';
import type { UserId } from '@/features/users/users.domain';
import { DomainError } from '@/server/route';
import { getStore } from '@/server/store';
import { byNewestFirst, type Account, type CreateAccountInput, type RenameAccountRequest } from './accounts.domain';

/** Accounts newest first, optionally filtered by owner. Returns copies: callers can't mutate the store. */
export function listAccounts(ownerId?: UserId): Account[] {
  // Reversed insertion order first, so accounts created in the same millisecond still list newest first.
  return [...getStore().accounts.values()]
    .reverse()
    .filter((account) => ownerId === undefined || account.ownerId === ownerId)
    .sort(byNewestFirst)
    .map((account) => ({ ...account }));
}

/** Throws ACCOUNT_NOT_FOUND when the account does not exist. */
export function getAccount(id: string): Account {
  const account = getStore().accounts.get(id);
  if (!account) throw new DomainError('ACCOUNT_NOT_FOUND', `Account ${id} does not exist.`);
  return { ...account };
}

/** Creates an account for an existing user (BR-6). */
export function createAccount({ ownerId, name, currency, initialBalance }: CreateAccountInput): Account {
  getUser(ownerId);

  const account: Account = {
    id: randomUUID(),
    ownerId,
    name,
    currency,
    balance: initialBalance,
    createdAt: new Date().toISOString(),
  };
  getStore().accounts.set(account.id, account);
  return { ...account };
}

/** Renames an account. Its currency, owner and balance are untouched (BR-7). */
export function renameAccount(id: string, { name }: RenameAccountRequest): Account {
  const renamed: Account = { ...getAccount(id), name };
  getStore().accounts.set(id, renamed);
  return { ...renamed };
}
