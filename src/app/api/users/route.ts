import { listUsers } from '@/features/users/users.service';
import { handle } from '@/server/route';

export const GET = handle(() => Response.json(listUsers()));
