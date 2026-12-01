import { z } from 'zod';
import { AccountIdSchema, type Account } from '@/features/accounts/accounts.domain';
import { convert, type Conversion } from '@/features/fx/fx.domain';
import type { ErrorCode } from '@/shared/errors';
import { CurrencySchema, MinorAmountSchema, toMinor } from '@/shared/money';

export const TransferSchema = z.object({
  id: z.uuid(),
  fromAccountId: AccountIdSchema,
  toAccountId: AccountIdSchema,
  /** Minor units of `debitCurrency`. */
  debitedAmount: MinorAmountSchema,
  debitCurrency: CurrencySchema,
  /** Minor units of `creditCurrency`. */
  creditedAmount: MinorAmountSchema,
  creditCurrency: CurrencySchema,
  /** Units of `creditCurrency` per unit of `debitCurrency`. */
  rate: z.number().positive(),
  createdAt: z.iso.datetime(),
});
export type Transfer = z.infer<typeof TransferSchema>;

/**
 * `POST /api/transfers` body. `amount` is in minor units of the From account's currency.
 * A malformed amount is a VALIDATION_ERROR; 0 passes here and fails BR-4 as AMOUNT_TOO_SMALL.
 */
export const CreateTransferRequestSchema = z.object({
  fromAccountId: AccountIdSchema,
  toAccountId: AccountIdSchema,
  amount: MinorAmountSchema,
});
export type CreateTransferRequest = z.infer<typeof CreateTransferRequestSchema>;

type TransferRuleCode = Extract<ErrorCode, 'SAME_ACCOUNT' | 'INSUFFICIENT_FUNDS' | 'AMOUNT_TOO_SMALL'>;
export type TransferCheck = ({ ok: true } & Conversion) | { ok: false; code: TransferRuleCode; message: string };

type FromAccount = Pick<Account, 'id' | 'currency' | 'balance'>;
type ToAccount = Pick<Account, 'id' | 'currency'>;

/**
 * Applies BR-1, BR-4 and BR-2, in that order, and returns the conversion when they all pass.
 * Pure: the server runs it on the stored balances, the dialog on the balances it has loaded.
 */
export function checkTransfer(from: FromAccount, to: ToAccount, amount: number): TransferCheck {
  if (from.id === to.id) {
    return { ok: false, code: 'SAME_ACCOUNT', message: 'The From and To accounts must be different.' };
  }
  if (amount <= 0) {
    return { ok: false, code: 'AMOUNT_TOO_SMALL', message: 'The amount must be greater than 0.' };
  }
  const conversion = convert(amount, from.currency, to.currency);
  if (conversion.creditedAmount <= 0) {
    return { ok: false, code: 'AMOUNT_TOO_SMALL', message: 'The amount is too small to convert.' };
  }
  if (from.balance < amount) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS', message: 'The From account has insufficient funds.' };
  }
  return { ok: true, ...conversion };
}

const AMOUNT_PATTERN = /^\d+(\.\d*)?$/;

/** Transfer dialog values. The amount is a decimal string in the From account's currency. */
export type TransferFormValues = {
  fromAccountId: string;
  toAccountId: string;
  amount: string;
};

/** Field-level messages for the rules the dialog checks before submitting. */
const FORM_MESSAGES: Record<TransferRuleCode, { path: keyof TransferFormValues; message: string }> = {
  SAME_ACCOUNT: { path: 'toAccountId', message: 'Choose a different account.' },
  AMOUNT_TOO_SMALL: { path: 'amount', message: 'The amount is too small.' },
  INSUFFICIENT_FUNDS: { path: 'amount', message: 'The amount exceeds the available balance.' },
};

/**
 * Transfer form schema. It needs the loaded accounts to check the amount's decimals against the
 * From currency and to run the transfer rules early (the server checks them again).
 */
export function createTransferFormSchema(findAccount: (id: string) => Account | undefined) {
  return z
    .object({
      fromAccountId: z.string().min(1, 'Choose an account to transfer from.'),
      toAccountId: z.string().min(1, 'Choose a recipient.'),
      amount: z.string().trim().min(1, { message: 'Enter an amount.', abort: true }).regex(AMOUNT_PATTERN, 'Enter a positive amount.'),
    })
    .superRefine((values, ctx) => {
      const from = findAccount(values.fromAccountId);
      const to = findAccount(values.toAccountId);
      if (!from || !to || !AMOUNT_PATTERN.test(values.amount.trim())) return;

      const amount = toMinor(values.amount, from.currency);
      if (amount === null) {
        ctx.addIssue({ code: 'custom', path: ['amount'], message: 'Too many decimals for this currency.' });
        return;
      }
      const check = checkTransfer(from, to, amount);
      if (!check.ok) {
        const { path, message } = FORM_MESSAGES[check.code];
        ctx.addIssue({ code: 'custom', path: [path], message });
      }
    });
}

/** Turns valid form values into a `POST /api/transfers` body. */
export function toCreateTransferRequest(values: TransferFormValues, from: Pick<Account, 'currency'>): CreateTransferRequest {
  const amount = toMinor(values.amount, from.currency);
  if (amount === null) throw new Error('toCreateTransferRequest expects validated form values.');
  return { fromAccountId: values.fromAccountId, toAccountId: values.toAccountId, amount };
}
