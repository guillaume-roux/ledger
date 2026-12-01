import { http, HttpResponse } from 'msw';
import type { ErrorBody } from '@/shared/errors';
import { byNewestFirst, type Account, type CreateAccountRequest, type RenameAccountRequest } from './accounts.domain';

/** Mirrors the seed (SPEC §6). Stateless: mutations echo their result but don't change the list. */
export const mockAccounts: Account[] = [
  {
    id: '00000000-0000-4000-8000-000000000001',
    ownerId: 1,
    name: 'Main',
    currency: 'EUR',
    balance: 125000,
    createdAt: '2026-01-01T10:01:00.000Z',
  },
  {
    id: '00000000-0000-4000-8000-000000000002',
    ownerId: 1,
    name: 'Travel',
    currency: 'USD',
    balance: 30000,
    createdAt: '2026-01-02T10:02:00.000Z',
  },
  {
    id: '00000000-0000-4000-8000-000000000003',
    ownerId: 1,
    name: 'Savings',
    currency: 'CHF',
    balance: 0,
    createdAt: '2026-01-03T10:03:00.000Z',
  },
  {
    id: '00000000-0000-4000-8000-000000000004',
    ownerId: 2,
    name: 'Main',
    currency: 'GBP',
    balance: 98050,
    createdAt: '2026-01-04T10:05:00.000Z',
  },
  {
    id: '00000000-0000-4000-8000-000000000005',
    ownerId: 2,
    name: 'Yen',
    currency: 'JPY',
    balance: 150000,
    createdAt: '2026-01-05T10:06:00.000Z',
  },
];

const notFound = (id: string) =>
  HttpResponse.json<ErrorBody>(
    { error: { code: 'ACCOUNT_NOT_FOUND', message: `Account ${id} does not exist.` } },
    { status: 404 },
  );

export const accountsHandlers = [
  http.get('*/api/accounts', ({ request }) => {
    const ownerId = new URL(request.url).searchParams.get('ownerId');
    const accounts = mockAccounts.filter((a) => ownerId === null || a.ownerId === Number(ownerId));
    return HttpResponse.json([...accounts].sort(byNewestFirst));
  }),

  http.post('*/api/accounts', async ({ request }) => {
    const { initialBalance = 0, ...body } = (await request.json()) as CreateAccountRequest;
    const account: Account = {
      ...body,
      id: '00000000-0000-4000-8000-0000000000ff',
      name: body.name.trim(),
      balance: initialBalance,
      createdAt: new Date().toISOString(),
    };
    return HttpResponse.json(account, { status: 201 });
  }),

  http.patch('*/api/accounts/:id', async ({ request, params }) => {
    const id = String(params.id);
    const account = mockAccounts.find((a) => a.id === id);
    if (!account) return notFound(id);
    const { name } = (await request.json()) as RenameAccountRequest;
    return HttpResponse.json({ ...account, name: name.trim() });
  }),
];
