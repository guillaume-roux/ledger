import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { UserId } from '@/features/users/users.domain';
import { createAccount, fetchAccounts, renameAccount } from './accounts.api';
import type { AccountId, RenameAccountRequest } from './accounts.domain';

export const accountKeys = {
  all: ['accounts'] as const,
  lists: () => [...accountKeys.all, 'list'] as const,
  /** `ownerId: null` is the list of every account (transfer recipients). */
  list: (ownerId?: UserId) => [...accountKeys.lists(), { ownerId: ownerId ?? null }] as const,
};

/** One owner's accounts, newest first. Without `ownerId`, every account. */
export function useAccounts(ownerId?: UserId) {
  return useQuery({ queryKey: accountKeys.list(ownerId), queryFn: () => fetchAccounts(ownerId) });
}

export function useCreateAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createAccount,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: accountKeys.all }),
  });
}

export function useRenameAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: RenameAccountRequest & { id: AccountId }) => renameAccount(id, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: accountKeys.all }),
  });
}
