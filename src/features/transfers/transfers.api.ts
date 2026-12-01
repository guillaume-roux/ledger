import { apiFetch } from '@/shared/http';
import type { CreateTransferRequest, Transfer } from './transfers.domain';

export function createTransfer(body: CreateTransferRequest): Promise<Transfer> {
  return apiFetch<Transfer>('/api/transfers', { method: 'POST', body });
}
