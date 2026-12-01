import { z } from 'zod';

export const UserIdSchema = z.int().min(1);
export type UserId = z.infer<typeof UserIdSchema>;

export const UserSchema = z.object({
  id: UserIdSchema,
  name: z.string().min(1),
  createdAt: z.iso.datetime(),
});
export type User = z.infer<typeof UserSchema>;

/** Cookie holding the current user's id. It stands in for a session (SPEC §1). */
export const CURRENT_USER_COOKIE = 'currentUserId';

/** Parses a cookie value into a user id, or `undefined` when it is missing or malformed. */
export function parseUserId(value: string | undefined): UserId | undefined {
  if (value === undefined || !/^\d+$/.test(value)) return undefined;
  const parsed = UserIdSchema.safeParse(Number(value));
  return parsed.success ? parsed.data : undefined;
}
