import { useMutation, useQueryClient } from '@tanstack/react-query';
import { accountKeys } from '@/features/accounts/accounts.queries';
import { isApiError } from '@/shared/http';
import { createTransfer } from './transfers.api';

export function useCreateTransfer() {
  const queryClient = useQueryClient();
  const refreshAccounts = () => queryClient.invalidateQueries({ queryKey: accountKeys.all });
  return useMutation({
    mutationFn: createTransfer,
    // Balances changed: the mutation settles once the account lists have refetched.
    onSuccess: refreshAccounts,
    // The dialog's view of the accounts is stale: reload it so the user can correct the transfer.
    onError: (error) => {
      if (isApiError(error) && ['INSUFFICIENT_FUNDS', 'ACCOUNT_NOT_FOUND'].includes(error.code)) {
        void refreshAccounts();
      }
    },
  });
}
