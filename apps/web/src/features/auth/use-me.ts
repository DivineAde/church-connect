'use client';

import { ApiError } from '@churchconnect/api-client';
import type { AuthUser } from '@churchconnect/types';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export const authKeys = { me: ['auth', 'me'] as const, sessions: ['auth', 'sessions'] as const };

export function useMe() {
  return useQuery({
    queryKey: authKeys.me,
    queryFn: async ({ signal }) => {
      try {
        return (await api.request<AuthUser>('/auth/me', { signal })).data;
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
  });
}
