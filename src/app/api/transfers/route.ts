import { CreateTransferRequestSchema } from '@/features/transfers/transfers.domain';
import { createTransfer } from '@/features/transfers/transfers.service';
import { handle, parseJson } from '@/server/route';

export const POST = handle(async (request: Request) => {
  const body = await parseJson(request, CreateTransferRequestSchema);
  return Response.json(createTransfer(body), { status: 201 });
});
