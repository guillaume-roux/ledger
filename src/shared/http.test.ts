import { http, HttpResponse } from 'msw';
import { server } from '@/test/server';
import { ApiError, apiFetch } from './http';

const URL = 'http://localhost/api/things';

it('sends a JSON body and returns the parsed response', async () => {
  let received: { body: unknown; contentType: string | null } | undefined;
  server.use(
    http.post(URL, async ({ request }) => {
      received = { body: await request.json(), contentType: request.headers.get('content-type') };
      return HttpResponse.json({ id: 1 }, { status: 201 });
    }),
  );

  await expect(apiFetch(URL, { method: 'POST', body: { name: 'Main' } })).resolves.toEqual({ id: 1 });
  expect(received).toEqual({ body: { name: 'Main' }, contentType: 'application/json' });
});

it('throws an ApiError with the code and message of the error body', async () => {
  server.use(
    http.post(URL, () =>
      HttpResponse.json(
        { error: { code: 'INSUFFICIENT_FUNDS', message: 'Not enough money.' } },
        { status: 422 },
      ),
    ),
  );

  const error = await apiFetch(URL, { method: 'POST', body: {} }).catch((e: unknown) => e);

  expect(error).toBeInstanceOf(ApiError);
  expect(error).toMatchObject({ status: 422, code: 'INSUFFICIENT_FUNDS', message: 'Not enough money.' });
});

it('falls back to INTERNAL_ERROR when the error has no readable body', async () => {
  server.use(http.get(URL, () => new HttpResponse('Bad gateway', { status: 502 })));

  await expect(apiFetch(URL)).rejects.toMatchObject({ status: 502, code: 'INTERNAL_ERROR' });
});

it('throws NETWORK_ERROR when the request fails', async () => {
  server.use(http.get(URL, () => HttpResponse.error()));

  await expect(apiFetch(URL)).rejects.toMatchObject({ status: 0, code: 'NETWORK_ERROR' });
});
