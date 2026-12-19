import { useQuery } from '@tanstack/react-query';

import { ecosaveApi } from '@/services/api/ecosaveApi';
import { useEcoSaveStore } from '@/stores/useEcoSaveStore';

export function useMyListingsQuery() {
  const localListings = useEcoSaveStore((s) => s.listings);

  return useQuery({
    queryKey: ['ecosave', 'listings', 'my'],
    queryFn: async () => {
      const remote = await ecosaveApi.getMyListings();
      return remote && remote.length > 0 ? remote : localListings;
    },
    initialData: localListings,
    staleTime: 30_000,
  });
}

export function useMyOrdersQuery() {
  const localOrders = useEcoSaveStore((s) => s.orders);

  return useQuery({
    queryKey: ['ecosave', 'orders', 'my'],
    queryFn: async () => {
      const remote = await ecosaveApi.getMyOrders();
      return remote && remote.length > 0 ? remote : localOrders;
    },
    initialData: localOrders,
    staleTime: 30_000,
  });
}

export function useImpactSummaryQuery() {
  const localImpact = useEcoSaveStore((s) => s.impact);

  return useQuery({
    queryKey: ['ecosave', 'impact', 'summary'],
    queryFn: async () => {
      const remote = await ecosaveApi.getImpactSummary();
      return remote?.impact ?? localImpact;
    },
    initialData: localImpact,
    staleTime: 30_000,
  });
}
