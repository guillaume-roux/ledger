import { CreateAccountRequestSchema, ListAccountsQuerySchema } from '@/features/accounts/accounts.domain';
import { createAccount, listAccounts } from '@/features/accounts/accounts.service';
import { handle, parseJson } from '@/server/route';

export const GET = handle((request: Request) => {
  const searchParams = new URL(request.url).searchParams;
  const { ownerId } = ListAccountsQuerySchema.parse(Object.fromEntries(searchParams));
  return Response.json(listAccounts(ownerId));
});

export const POST = handle(async (request: Request) => {
  const body = await parseJson(request, CreateAccountRequestSchema);
  return Response.json(createAccount(body), { status: 201 });
});
