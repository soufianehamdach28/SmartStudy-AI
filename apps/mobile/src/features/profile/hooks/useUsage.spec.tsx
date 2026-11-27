import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { UsageQuotaResponse } from '@smartstudy/shared';
import { fetchUsageQuota } from '../api/usage.api';
import { useUsage } from './useUsage';

jest.mock('../api/usage.api', () => ({
  fetchUsageQuota: jest.fn(),
}));

describe('useUsage', () => {
  let queryClient: QueryClient;

  const mockQuota: UsageQuotaResponse = {
    dailyLimit: 20,
    dailyUsed: 4,
    dailyRemaining: 16,
    monthlyLimit: 300,
    monthlyUsed: 18,
    monthlyRemaining: 282,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: 0 },
      },
    });
  });

  it('fetches usage quota data from GET /api/usage', async () => {
    (fetchUsageQuota as jest.Mock).mockResolvedValueOnce(mockQuota);

    let hookValue: ReturnType<typeof useUsage> | undefined;
    function TestComponent() {
      hookValue = useUsage();
      return null;
    }

    await act(async () => {
      ReactTestRenderer.create(
        <QueryClientProvider client={queryClient}>
          <TestComponent />
        </QueryClientProvider>,
      );
    });

    await act(async () => {
      await new Promise<void>((resolve) => setTimeout(resolve, 50));
    });

    expect(fetchUsageQuota).toHaveBeenCalledTimes(1);
    expect(hookValue?.isSuccess).toBe(true);
    expect(hookValue?.data).toEqual(mockQuota);
  });

  it('does not fetch when enabled is false', async () => {
    let hookValue: ReturnType<typeof useUsage> | undefined;
    function TestComponent() {
      hookValue = useUsage(false);
      return null;
    }

    await act(async () => {
      ReactTestRenderer.create(
        <QueryClientProvider client={queryClient}>
          <TestComponent />
        </QueryClientProvider>,
      );
    });

    await act(async () => {
      await new Promise<void>((resolve) => setTimeout(resolve, 50));
    });

    expect(fetchUsageQuota).not.toHaveBeenCalled();
    expect(hookValue?.fetchStatus).toBe('idle');
  });
});
