import { setupServer } from 'msw/node';

// Feature handlers (features/*/x.mocks.ts) are registered here as they are added.
export const server = setupServer();
