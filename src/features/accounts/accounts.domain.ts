import { z } from 'zod';
import { UserIdSchema, type UserId } from '@/features/users/users.domain';
import { CurrencySchema, MinorAmountSchema, toMinor } from '@/shared/money';

export const ACCOUNT_NAME_MAX_LENGTH = 50;

/** Account name: trimmed, 1–50 chars, not unique (SPEC §2). Shared by the API and the forms. */
export const AccountNameSchema = z
  .string()
  .trim()
  .min(1, 'Name is required.')
  .max(ACCOUNT_NAME_MAX_LENGTH, `Name must be at most ${ACCOUNT_NAME_MAX_LENGTH} characters.`);

export const AccountIdSchema = z.uuid();
export type AccountId = z.infer<typeof AccountIdSchema>;

export const AccountSchema = z.object({
  id: AccountIdSchema,
  ownerId: UserIdSchema,
  name: AccountNameSchema,
  currency: CurrencySchema,
  /** Minor units, never negative. */
  balance: MinorAmountSchema,
  createdAt: z.iso.datetime(),
});
export type Account = z.infer<typeof AccountSchema>;

/** `POST /api/accounts` body. `initialBalance` is in minor units of `currency`. */
export const CreateAccountRequestSchema = z.object({
  ownerId: UserIdSchema,
  name: AccountNameSchema,
  currency: CurrencySchema,
  initialBalance: MinorAmountSchema.default(0),
});
export type CreateAccountRequest = z.input<typeof CreateAccountRequestSchema>;
export type CreateAccountInput = z.output<typeof CreateAccountRequestSchema>;

/** `PATCH /api/accounts/:id` body. Only the name can change (BR-7). */
export const RenameAccountRequestSchema = z.object({ name: AccountNameSchema });
export type RenameAccountRequest = z.infer<typeof RenameAccountRequestSchema>;

/** `GET /api/accounts` query string. Without `ownerId`, every account is listed. */
export const ListAccountsQuerySchema = z.object({
  ownerId: z
    .string()
    .regex(/^\d+$/, 'ownerId must be a positive integer.')
    .transform(Number)
    .pipe(UserIdSchema)
    .optional(),
});

/**
 * "New account" form. The initial balance is typed as a decimal string and must have at most as
 * many decimals as the chosen currency allows (SPEC §3).
 */
export const CreateAccountFormSchema = z
  .object({
    name: AccountNameSchema,
    currency: CurrencySchema,
    initialBalance: z.string().trim().regex(/^\d+(\.\d*)?$/, 'Enter an amount of 0 or more.'),
  })
  .refine(({ initialBalance, currency }) => toMinor(initialBalance, currency) !== null, {
    path: ['initialBalance'],
    message: 'Too many decimals for this currency.',
    // Run even when the name is invalid, so every field error shows at once.
    when: ({ issues }) => issues.every((issue) => !['initialBalance', 'currency'].includes(String(issue.path?.[0]))),
  });
export type CreateAccountFormValues = z.input<typeof CreateAccountFormSchema>;

/** Turns valid form values into a `POST /api/accounts` body. */
export function toCreateAccountRequest(values: CreateAccountFormValues, ownerId: UserId): CreateAccountRequest {
  const initialBalance = toMinor(values.initialBalance, values.currency);
  if (initialBalance === null) throw new Error('toCreateAccountRequest expects validated form values.');
  return { ownerId, name: values.name.trim(), currency: values.currency, initialBalance };
}

/** Orders accounts newest first. */
export function byNewestFirst(a: Account, b: Account): number {
  return b.createdAt.localeCompare(a.createdAt);
}
