import { setupServer } from 'msw/node';
import { accountsHandlers } from '@/features/accounts/accounts.mocks';
import { transfersHandlers } from '@/features/transfers/transfers.mocks';
import { usersHandlers } from '@/features/users/users.mocks';

// Feature handlers (features/*/x.mocks.ts) are registered here as they are added.
export const server = setupServer(...usersHandlers, ...accountsHandlers, ...transfersHandlers);
