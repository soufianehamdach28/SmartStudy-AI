import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import type { UsageQuotaResponse } from '@smartstudy/shared';
import { fetchUsageQuota } from '../api/usage.api';

export const usageKeys = {
  all: ['usage'] as const,
  quota: () => [...usageKeys.all, 'quota'] as const,
};

/**
 * Hook to fetch user daily and monthly AI usage and remaining quota.
 */
export function useUsage(
  enabled = true,
): UseQueryResult<UsageQuotaResponse, Error> {
  return useQuery({
    queryKey: usageKeys.quota(),
    queryFn: () => fetchUsageQuota(),
    enabled,
  });
}
