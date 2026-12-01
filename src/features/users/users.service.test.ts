/**
 * @jest-environment node
 */
import { DomainError } from '@/server/route';
import { resetStore } from '@/server/store';
import { getUser, listUsers, resolveCurrentUserId } from './users.service';

beforeEach(() => {
  resetStore();
});

it('lists the seeded users by id', () => {
  expect(listUsers().map((u) => u.name)).toEqual(['Alice', 'Bob', 'Carol']);
});

it('throws USER_NOT_FOUND for an unknown user', () => {
  expect(() => getUser(99)).toThrow(DomainError);
  expect(() => getUser(99)).toThrow(expect.objectContaining({ code: 'USER_NOT_FOUND' }));
});

it.each([
  ['2', 2],
  ['3', 3],
  [undefined, 1],
  ['99', 1],
  ['not-a-number', 1],
])('resolves cookie %p to user %p', (cookie, expected) => {
  expect(resolveCurrentUserId(cookie)).toBe(expected);
});
