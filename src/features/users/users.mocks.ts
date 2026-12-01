import { http, HttpResponse } from 'msw';
import type { User } from './users.domain';

export const mockUsers: User[] = [
  { id: 1, name: 'Alice', createdAt: '2026-01-01T10:00:00.000Z' },
  { id: 2, name: 'Bob', createdAt: '2026-01-01T10:01:00.000Z' },
  { id: 3, name: 'Carol', createdAt: '2026-01-01T10:02:00.000Z' },
];

export const usersHandlers = [http.get('*/api/users', () => HttpResponse.json(mockUsers))];
