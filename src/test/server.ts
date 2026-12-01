import { setupServer } from 'msw/node';
import { usersHandlers } from '@/features/users/users.mocks';

// Feature handlers (features/*/x.mocks.ts) are registered here as they are added.
export const server = setupServer(...usersHandlers);
