import type { UserId } from '@/features/users/users.domain';
import { apiFetch } from '@/shared/http';
import type { Account, AccountId, CreateAccountRequest, RenameAccountRequest } from './accounts.domain';

/** Lists one owner's accounts, or every account when `ownerId` is omitted. */
export function fetchAccounts(ownerId?: UserId): Promise<Account[]> {
  const query = ownerId === undefined ? '' : `?${new URLSearchParams({ ownerId: String(ownerId) })}`;
  return apiFetch<Account[]>(`/api/accounts${query}`);
}

export function createAccount(body: CreateAccountRequest): Promise<Account> {
  return apiFetch<Account>('/api/accounts', { method: 'POST', body });
}

export function renameAccount(id: AccountId, body: RenameAccountRequest): Promise<Account> {
  return apiFetch<Account>(`/api/accounts/${encodeURIComponent(id)}`, { method: 'PATCH', body });
}
