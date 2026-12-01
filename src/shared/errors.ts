import { z } from 'zod';

/** Error codes returned by the API (SPEC §5), plus client-side fallbacks. */
export const ErrorCodeSchema = z.enum([
  'VALIDATION_ERROR',
  'USER_NOT_FOUND',
  'ACCOUNT_NOT_FOUND',
  'SAME_ACCOUNT',
  'INSUFFICIENT_FUNDS',
  'AMOUNT_TOO_SMALL',
  /** Unexpected server failure, or an error response without a readable body. */
  'INTERNAL_ERROR',
  /** The request never got a response (client only). */
  'NETWORK_ERROR',
]);
export type ErrorCode = z.infer<typeof ErrorCodeSchema>;

export const ErrorBodySchema = z.object({
  error: z.object({ code: ErrorCodeSchema, message: z.string() }),
});
export type ErrorBody = z.infer<typeof ErrorBodySchema>;
