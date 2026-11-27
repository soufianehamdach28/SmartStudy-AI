import type { UsageQuotaResponse } from '@smartstudy/shared';
import { apiClient } from '../../../shared/api/client';

/**
 * Fetch current daily and monthly AI request usage and remaining quotas.
 */
export async function fetchUsageQuota(): Promise<UsageQuotaResponse> {
  const response = await apiClient.get<UsageQuotaResponse>('/usage');
  return response.data;
}
