/**
 * @jest-environment node
 */
import { resetStore } from '@/server/store';
import { PATCH } from './[id]/route';
import { GET, POST } from './route';

const BASE = 'http://localhost/api/accounts';

function jsonRequest(url: string, method: string, body: unknown) {
  return new Request(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

function patch(id: string, body: unknown) {
  return PATCH(jsonRequest(`${BASE}/${id}`, 'PATCH', body), { params: Promise.resolve({ id }) });
}

beforeEach(() => {
  resetStore();
});

describe('GET /api/accounts', () => {
  it('returns every account, or one owner’s accounts', async () => {
    const all = await GET(new Request(BASE));
    expect(all.status).toBe(200);
    expect(await all.json()).toHaveLength(5);

    const bobs = await GET(new Request(`${BASE}?ownerId=2`));
    expect((await bobs.json()).map((a: { name: string }) => a.name)).toEqual(['Yen', 'Main']);
  });

  it('returns 400 for an invalid ownerId', async () => {
    const response = await GET(new Request(`${BASE}?ownerId=abc`));
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe('VALIDATION_ERROR');
  });
});

describe('POST /api/accounts', () => {
  it('creates an account and returns 201', async () => {
    const response = await POST(jsonRequest(BASE, 'POST', { ownerId: 3, name: ' Pocket ', currency: 'GBP' }));

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ ownerId: 3, name: 'Pocket', currency: 'GBP', balance: 0 });
  });

  it.each([
    ['an invalid body', { ownerId: 1, name: '', currency: 'EUR' }, 400, 'VALIDATION_ERROR'],
    ['malformed JSON', '{', 400, 'VALIDATION_ERROR'],
    ['an unknown owner', { ownerId: 99, name: 'x', currency: 'EUR' }, 404, 'USER_NOT_FOUND'],
  ])('rejects %s', async (_, body, status, code) => {
    const response = await POST(jsonRequest(BASE, 'POST', body));
    expect(response.status).toBe(status);
    expect((await response.json()).error.code).toBe(code);
  });
});

describe('PATCH /api/accounts/:id', () => {
  it('renames the account', async () => {
    const [account] = await (await GET(new Request(`${BASE}?ownerId=1`))).json();

    const response = await patch(account.id, { name: 'Renamed' });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ...account, name: 'Renamed' });
  });

  it('returns 404 for an unknown account and 400 for an invalid name', async () => {
    const missing = await patch('missing', { name: 'x' });
    expect(missing.status).toBe(404);
    expect((await missing.json()).error.code).toBe('ACCOUNT_NOT_FOUND');

    const [account] = await (await GET(new Request(BASE))).json();
    const invalid = await patch(account.id, { name: '   ' });
    expect(invalid.status).toBe(400);
  });
});
