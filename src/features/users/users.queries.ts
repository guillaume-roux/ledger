import { useQuery } from '@tanstack/react-query';
import { fetchUsers } from './users.api';

export const userKeys = {
  all: ['users'] as const,
  list: () => [...userKeys.all, 'list'] as const,
};

export function useUsers() {
  // Users are seeded and never change at runtime.
  return useQuery({ queryKey: userKeys.list(), queryFn: fetchUsers, staleTime: Infinity });
}
