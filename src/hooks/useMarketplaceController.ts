import * as Location from 'expo-location';
import { useCallback, useMemo } from 'react';

import {
  MOCK_MARKETPLACE_ITEMS,
  MOCK_MERCHANTS,
  type FilterState,
  type MarketplaceItem,
  type MerchantProfile,
  type SegmentType,
} from '@/models/marketplace';
import { useMarketplaceStore } from '@/stores/useMarketplaceStore';

export function filterMarketplaceItems(
  items: MarketplaceItem[],
  filters: FilterState,
  options?: {
    query?: string;
    segment?: 'all' | 'surprise_bag' | 'flash_sale' | 'community_free';
  }
): MarketplaceItem[] {
  const normalizedQuery = (options?.query ?? '').trim().toLowerCase();
  const segment = options?.segment ?? 'all';

  const matched = items.filter((item) => {
    const matchesSegment = segment === 'all' || item.type === segment;

    const matchesQuery =
      normalizedQuery.length === 0 ||
      [
        item.title,
        item.merchantName,
        item.category,
        item.description,
        ...item.diets,
      ]
        .join(' ')
        .toLowerCase()
        .includes(normalizedQuery);

    const matchesDistance = item.distanceMeters <= filters.distanceKm * 1000;

    const matchesCategory =
      filters.categories.length === 0 ||
      filters.categories.includes(item.category);

    const matchesDiet =
      filters.diets.length === 0 ||
      item.diets.some((diet) => filters.diets.includes(diet));

    const matchesAvailability =
      !filters.onlyAvailable || item.remainingStock > 0;

    return (
      matchesSegment &&
      matchesQuery &&
      matchesDistance &&
      matchesCategory &&
      matchesDiet &&
      matchesAvailability
    );
  });

  return [...matched].sort((a, b) => {
    if (filters.sortBy === 'discount') return b.discountPercent - a.discountPercent;
    if (filters.sortBy === 'price_asc') return a.discountedPrice - b.discountedPrice;
    if (filters.sortBy === 'rating') return b.rating - a.rating;
    return a.distanceMeters - b.distanceMeters;
  });
}

export function useMarketplaceController(searchQuery = '') {
  const store = useMarketplaceStore();

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (store.filters.distanceKm !== 5) count += 1;
    count += store.filters.categories.length;
    count += store.filters.diets.length;
    if (store.filters.onlyAvailable) count += 1;
    return count;
  }, [store.filters]);

  const unreadNotificationCount = useMemo(
    () => store.notifications.filter((n) => !n.read).length,
    [store.notifications]
  );

  const filteredItems = useMemo(
    () =>
      filterMarketplaceItems(MOCK_MARKETPLACE_ITEMS, store.filters, {
        query: searchQuery,
        segment: store.selectedSegment,
      }),
    [searchQuery, store.filters, store.selectedSegment]
  );

  const getSegmentItems = useCallback(
    (segmentType: SegmentType): MarketplaceItem[] => {
      const base = filterMarketplaceItems(MOCK_MARKETPLACE_ITEMS, store.filters);

      switch (segmentType) {
        case 'free':
          return base.filter((i) => i.type === 'community_free');
        case 'markdown':
          return base.filter((i) => i.type === 'flash_sale');
        case 'surprise':
          return base.filter((i) => i.type === 'surprise_bag');
        case 'personalized':
          return base.filter((i) => Boolean(i.aiReason));
        case 'wishlist':
          return MOCK_MARKETPLACE_ITEMS.filter((i) =>
            store.wishlistIds.includes(i.id)
          );
        case 'recent':
          return store.recentlyViewedIds
            .map((id) => MOCK_MARKETPLACE_ITEMS.find((i) => i.id === id))
            .filter((item): item is MarketplaceItem => item !== undefined);
        case 'nearby':
        default:
          return [...base].sort((a, b) => a.distanceMeters - b.distanceMeters);
      }
    },
    [store.filters, store.recentlyViewedIds, store.wishlistIds]
  );

  const getOfferById = useCallback(
    (id?: string): MarketplaceItem =>
      MOCK_MARKETPLACE_ITEMS.find((i) => i.id === id) ??
      MOCK_MARKETPLACE_ITEMS[0],
    []
  );

  const getMerchantById = useCallback(
    (id?: string): MerchantProfile =>
      MOCK_MERCHANTS.find((m) => m.id === id) ?? MOCK_MERCHANTS[0],
    []
  );

  const requestLocationAccess = useCallback(async (): Promise<boolean> => {
    try {
      const res = await Location.requestForegroundPermissionsAsync();
      if (res.granted) {
        store.setLocationStatus('granted');
        store.setManualAddress('Vị trí hiện tại • P. Thảo Điền, TP. Thủ Đức');
        return true;
      }
      store.setLocationStatus('denied');
      return false;
    } catch {
      store.setLocationStatus('denied');
      return false;
    }
  }, [store]);

  const expandRadiusToMax = useCallback(() => {
    store.setDistanceKm(10);
  }, [store]);

  return {
    ...store,
    allItems: MOCK_MARKETPLACE_ITEMS,
    filteredItems,
    activeFilterCount,
    unreadNotificationCount,
    getSegmentItems,
    getOfferById,
    getMerchantById,
    requestLocationAccess,
    expandRadiusToMax,
  };
}
