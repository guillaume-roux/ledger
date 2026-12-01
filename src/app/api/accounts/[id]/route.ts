import { RenameAccountRequestSchema } from '@/features/accounts/accounts.domain';
import { renameAccount } from '@/features/accounts/accounts.service';
import { handle, parseJson } from '@/server/route';

type Context = { params: Promise<{ id: string }> };

export const PATCH = handle(async (request: Request, { params }: Context) => {
  const { id } = await params;
  const body = await parseJson(request, RenameAccountRequestSchema);
  return Response.json(renameAccount(id, body));
});
