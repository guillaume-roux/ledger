import 'server-only';
import { DomainError } from '@/server/route';
import { getStore } from '@/server/store';
import { parseUserId, type User, type UserId } from './users.domain';

/** All users, ordered by id. */
export function listUsers(): User[] {
  return [...getStore().users.values()].sort((a, b) => a.id - b.id);
}

/** Throws USER_NOT_FOUND when the user does not exist. */
export function getUser(id: UserId): User {
  const user = getStore().users.get(id);
  if (!user) throw new DomainError('USER_NOT_FOUND', `User ${id} does not exist.`);
  return user;
}

/**
 * Resolves the current user from the cookie value. Falls back to the first user when the
 * cookie is missing, malformed or points to an unknown user (SPEC §1).
 */
export function resolveCurrentUserId(cookieValue: string | undefined): UserId {
  const id = parseUserId(cookieValue);
  if (id !== undefined && getStore().users.has(id)) return id;
  const [first] = listUsers();
  if (!first) throw new Error('The store has no users.');
  return first.id;
}
