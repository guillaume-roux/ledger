/**
 * @jest-environment node
 */
import { resetStore } from '@/server/store';
import { GET } from './route';

beforeEach(() => {
  resetStore();
});

it('returns the seeded users', async () => {
  const response = await GET();

  expect(response.status).toBe(200);
  const users = await response.json();
  expect(users.map((u: { id: number; name: string }) => [u.id, u.name])).toEqual([
    [1, 'Alice'],
    [2, 'Bob'],
    [3, 'Carol'],
  ]);
});
