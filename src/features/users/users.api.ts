import { apiFetch } from '@/shared/http';
import type { User } from './users.domain';

export function fetchUsers(): Promise<User[]> {
  return apiFetch<User[]>('/api/users');
}
