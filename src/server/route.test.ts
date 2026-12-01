/**
 * @jest-environment node
 */
import { z } from 'zod';
import { DomainError, handle, parseJson } from './route';

const Body = z.object({ name: z.string().min(1) });

const post = (body: string) =>
  new Request('http://localhost/api/things', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  });

const route = handle(async (request: Request) => {
  const { name } = await parseJson(request, Body);
  if (name === 'missing') throw new DomainError('ACCOUNT_NOT_FOUND', 'Account not found.');
  if (name === 'broke') throw new DomainError('INSUFFICIENT_FUNDS', 'Not enough money.');
  if (name === 'crash') throw new Error('boom');
  return Response.json({ name }, { status: 201 });
});

it('returns the handler response on success', async () => {
  const response = await route(post('{"name":"Main"}'));

  expect(response.status).toBe(201);
  await expect(response.json()).resolves.toEqual({ name: 'Main' });
});

it.each([
  ['missing', 404, 'ACCOUNT_NOT_FOUND', 'Account not found.'],
  ['broke', 422, 'INSUFFICIENT_FUNDS', 'Not enough money.'],
])('maps DomainError %p to %p %s', async (name, status, code, message) => {
  const response = await route(post(JSON.stringify({ name })));

  expect(response.status).toBe(status);
  await expect(response.json()).resolves.toEqual({ error: { code, message } });
});

it('maps an invalid body to 400 VALIDATION_ERROR', async () => {
  const response = await route(post('{"name":""}'));

  expect(response.status).toBe(400);
  await expect(response.json()).resolves.toMatchObject({
    error: { code: 'VALIDATION_ERROR', message: expect.stringContaining('name') },
  });
});

it('maps malformed JSON to 400 VALIDATION_ERROR', async () => {
  const response = await route(post('{not json'));

  expect(response.status).toBe(400);
  await expect(response.json()).resolves.toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
});

it('maps unexpected errors to 500 INTERNAL_ERROR without leaking details', async () => {
  const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});

  const response = await route(post('{"name":"crash"}'));

  expect(response.status).toBe(500);
  const body = await response.json();
  expect(body.error.code).toBe('INTERNAL_ERROR');
  expect(body.error.message).not.toContain('boom');
  expect(consoleError).toHaveBeenCalled();
});
