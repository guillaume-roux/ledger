import 'server-only';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import type { ErrorBody, ErrorCode } from '@/shared/errors';

type ApiErrorCode = Exclude<ErrorCode, 'NETWORK_ERROR'>;

/** HTTP status for each API error code (SPEC §5). */
export const ERROR_STATUS: Record<ApiErrorCode, number> = {
  VALIDATION_ERROR: 400,
  USER_NOT_FOUND: 404,
  ACCOUNT_NOT_FOUND: 404,
  SAME_ACCOUNT: 422,
  INSUFFICIENT_FUNDS: 422,
  AMOUNT_TOO_SMALL: 422,
  INTERNAL_ERROR: 500,
};

/** A business-rule failure thrown by services and turned into an error response by `handle`. */
export class DomainError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'DomainError';
  }
}

export function errorResponse(code: ApiErrorCode, message: string) {
  return NextResponse.json<ErrorBody>({ error: { code, message } }, { status: ERROR_STATUS[code] });
}

/**
 * Wraps a route handler so thrown errors become `{ error: { code, message } }` responses:
 * DomainError → its code, ZodError → VALIDATION_ERROR, anything else → INTERNAL_ERROR.
 */
export function handle<Args extends unknown[]>(fn: (...args: Args) => Promise<Response> | Response) {
  return async (...args: Args): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (error) {
      if (error instanceof DomainError) return errorResponse(error.code, error.message);
      if (error instanceof z.ZodError) return errorResponse('VALIDATION_ERROR', z.prettifyError(error));
      console.error(error);
      return errorResponse('INTERNAL_ERROR', 'Something went wrong. Please try again.');
    }
  };
}

/** Reads and validates a JSON request body. Throws a ZodError or a VALIDATION_ERROR DomainError. */
export async function parseJson<S extends z.ZodType>(request: Request, schema: S): Promise<z.infer<S>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new DomainError('VALIDATION_ERROR', 'Request body must be valid JSON.');
  }
  return schema.parse(body);
}
