import { ErrorBodySchema, type ErrorCode } from './errors';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

type ApiFetchInit = Omit<RequestInit, 'body'> & { body?: unknown };

/**
 * Calls the app's API with a JSON body and returns the parsed JSON response.
 * Throws an `ApiError` for any non-2xx response or network failure.
 * Responses are typed by the caller, not re-validated (AGENTS.md §2).
 */
export async function apiFetch<T>(path: string, { body, headers, ...init }: ApiFetchInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Could not reach the server.');
  }

  const data: unknown = await response.json().catch(() => undefined);

  if (!response.ok) {
    const parsed = ErrorBodySchema.safeParse(data);
    if (parsed.success) {
      throw new ApiError(response.status, parsed.data.error.code, parsed.data.error.message);
    }
    throw new ApiError(response.status, 'INTERNAL_ERROR', 'Something went wrong. Please try again.');
  }

  return data as T;
}
