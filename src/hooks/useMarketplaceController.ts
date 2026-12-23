import * as Location from 'expo-location';
import { useCallback, useMemo } from 'react';
import { Alert, Linking } from 'react-native';

import {
  CATEGORY_OPTIONS,
  MOCK_MARKETPLACE_ITEMS,
  MOCK_MERCHANTS,
  type CategoryOption,
  type FilterState,
  type MarketplaceItem,
  type MarketplaceOfferType,
  type MerchantProfile,
  type SegmentType,
} from '@/models/marketplace';
import { ecosaveApi, type RemoteNearbyListing } from '@/services/api/ecosaveApi';
import {
  DEFAULT_AREA_NAME,
  DEFAULT_USER_COORDS,
  useMarketplaceStore,
} from '@/stores/useMarketplaceStore';

const CATEGORY_SET = new Set<string>(CATEGORY_OPTIONS);

function mapShareType(raw: RemoteNearbyListing['shareType']): MarketplaceOfferType {
  if (raw === 'free') return 'community_free';
  if (raw === 'surprise_bag') return 'surprise_bag';
  return 'flash_sale';
}

function mapRemoteToMarketplaceItem(row: RemoteNearbyListing): MarketplaceItem {
  const type = mapShareType(row.shareType);
  const orig = row.originalPrice > 0 ? row.originalPrice : row.rescuePrice || 50000;
  const discounted = type === 'community_free' ? 0 : row.rescuePrice;
  const discountPercent =
    type === 'community_free'
      ? 100
      : Math.max(0, Math.min(95, Math.round(((orig - discounted) / orig) * 100)));
  const category: CategoryOption = CATEGORY_SET.has(row.category)
    ? (row.category as CategoryOption)
    : 'Bánh mì';

  return {
    id: row.id,
    merchantId: row.sellerId || 'mer-1',
    title: row.title,
    merchantName: row.merchantName || 'EcoSave Partner',
    type,
    originalPrice: orig,
    discountedPrice: discounted,
    discountPercent,
    remainingStock: row.remainingQuantity,
    totalStock: Math.max(row.quantity, row.remainingQuantity),
    distanceMeters: row.distanceMeters ?? Math.round((row.distanceKm ?? 0) * 1000),
    imageUrl: row.imageUrl,
    galleryUrls: [row.imageUrl],
    latitude: row.latitude,
    longitude: row.longitude,
    category,
    diets: category === 'Đồ chay' ? ['Chay'] : [],
    pickupSlots: [
      {
        id: `slot-${row.id}`,
        label: row.pickupSlot || '18:00 – 19:30',
        remaining: Math.max(1, row.remainingQuantity),
      },
    ],
    pickupAddress: row.address || row.pickupAddress,
    pickupNotes: row.pickupNotes || 'Xuất trình mã QR tại quầy EcoSave.',
    co2SavedKg: row.co2PerPortionKg || 1.3,
    rating: 4.8,
    reviewCount: 24,
    description: row.description,
    aiReason: type === 'surprise_bag' ? 'Túi mù giải cứu hot quanh khu vực bạn' : undefined,
    postedAgo: 'Vừa cập nhật',
  };
}

function buildFallbackItemsNearDefault(): MarketplaceItem[] {
  const offsets: [number, number][] = [
    [0.004, 0.003],
    [-0.005, 0.004],
    [0.007, -0.006],
    [-0.009, -0.005],
    [0.012, 0.008],
    [-0.013, 0.007],
    [0.006, 0.014],
  ];
  return MOCK_MARKETPLACE_ITEMS.map((item, idx) => {
    const [dLat, dLng] = offsets[idx % offsets.length];
    return {
      ...item,
      latitude: DEFAULT_USER_COORDS.latitude + dLat,
      longitude: DEFAULT_USER_COORDS.longitude + dLng,
      pickupAddress: item.pickupAddress.replace(/Thảo Điền|TP\. Thủ Đức/g, DEFAULT_AREA_NAME),
    };
  });
}

const FALLBACK_DEFAULT_ITEMS = buildFallbackItemsNearDefault();

function formatReverseGeoAddress(
  place?: Location.LocationGeocodedAddress
): string {
  if (!place) return DEFAULT_AREA_NAME;
  const parts = [
    place.district || place.subregion || place.street,
    place.city || place.region,
  ].filter((p): p is string => Boolean(p && p.trim().length > 0));
  return parts.length > 0 ? parts.join(', ') : DEFAULT_AREA_NAME;
}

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

  const allItems = useMemo(
    () => (store.remoteItems.length > 0 ? store.remoteItems : FALLBACK_DEFAULT_ITEMS),
    [store.remoteItems]
  );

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
      filterMarketplaceItems(allItems, store.filters, {
        query: searchQuery,
        segment: store.selectedSegment,
      }),
    [allItems, searchQuery, store.filters, store.selectedSegment]
  );

  const getSegmentItems = useCallback(
    (segmentType: SegmentType): MarketplaceItem[] => {
      const base = filterMarketplaceItems(allItems, store.filters);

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
          return allItems.filter((i) => store.wishlistIds.includes(i.id));
        case 'recent':
          return store.recentlyViewedIds
            .map((id) => allItems.find((i) => i.id === id))
            .filter((item): item is MarketplaceItem => item !== undefined);
        case 'nearby':
        default:
          return [...base].sort((a, b) => a.distanceMeters - b.distanceMeters);
      }
    },
    [allItems, store.filters, store.recentlyViewedIds, store.wishlistIds]
  );

  const getOfferById = useCallback(
    (id?: string): MarketplaceItem =>
      allItems.find((i) => i.id === id) ?? allItems[0],
    [allItems]
  );

  const getMerchantById = useCallback(
    (id?: string): MerchantProfile =>
      MOCK_MERCHANTS.find((m) => m.id === id) ?? MOCK_MERCHANTS[0],
    []
  );

  const syncNearbyListings = useCallback(
    async (options?: {
      latitude?: number;
      longitude?: number;
      areaName?: string;
      force?: boolean;
    }) => {
      const state = useMarketplaceStore.getState();
      const latitude = options?.latitude ?? state.userCoords.latitude;
      const longitude = options?.longitude ?? state.userCoords.longitude;
      const areaName = options?.areaName ?? state.manualAddress;
      const force = options?.force ?? false;

      state.setIsSyncingNearby(true);
      state.setNearbyNotice('');
      try {
        const seedRes = await ecosaveApi.seedNearbyListings({
          latitude,
          longitude,
          areaName,
          force,
        });
        const nearby = await ecosaveApi.getNearbyListings(latitude, longitude, 10);
        if (nearby && nearby.length > 0) {
          state.setRemoteItems(nearby.map(mapRemoteToMarketplaceItem));
        } else if (seedRes.items?.length) {
          state.setRemoteItems(seedRes.items.map(mapRemoteToMarketplaceItem));
        }
        state.setHasAutoSeeded(true);
        state.setNearbyNotice(
          seedRes.seeded
            ? `Đã tạo ${seedRes.createdCount} quán mẫu quanh ${areaName}.`
            : `Đã tải ${nearby?.length ?? seedRes.items?.length ?? 0} điểm giải cứu quanh ${areaName}.`
        );
      } catch (error) {
        console.warn('[syncNearbyListings] failed:', error);
        const fallback = await ecosaveApi.getNearbyListings(latitude, longitude, 10);
        if (fallback && fallback.length > 0) {
          state.setRemoteItems(fallback.map(mapRemoteToMarketplaceItem));
        }
        state.setNearbyNotice('Chưa đồng bộ được quán mới từ máy chủ.');
      } finally {
        state.setIsSyncingNearby(false);
      }
    },
    []
  );

  const readCurrentGpsAndSync = useCallback(
    async (forceSeed = false) => {
      const state = useMarketplaceStore.getState();
      try {
        const pos =
          (await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          })) ?? (await Location.getLastKnownPositionAsync());

        if (!pos) return false;

        const coords = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
        state.setUserCoords(coords);

        let areaName = DEFAULT_AREA_NAME;
        try {
          const geocoded = await Location.reverseGeocodeAsync(coords);
          areaName = formatReverseGeoAddress(geocoded[0]);
        } catch {
          areaName = `${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`;
        }
        state.setManualAddress(areaName);
        await syncNearbyListings({ ...coords, areaName, force: forceSeed });
        return true;
      } catch (error) {
        console.warn('[readCurrentGpsAndSync] failed:', error);
        return false;
      }
    },
    [syncNearbyListings]
  );

  const requestLocationAccess = useCallback(async (): Promise<boolean> => {
    const state = useMarketplaceStore.getState();
    try {
      const current = await Location.getForegroundPermissionsAsync();
      if (!current.granted && current.canAskAgain === false) {
        state.setLocationStatus('denied');
        Alert.alert(
          'Quyền vị trí đang bị tắt',
          'iOS không thể hiện lại hộp thoại xin quyền. Hãy mở Cài đặt iPhone và bật quyền Vị trí cho Expo Go / EcoSave.',
          [
            { text: 'Để sau', style: 'cancel' },
            {
              text: 'Mở Cài đặt',
              onPress: () => {
                void Linking.openSettings();
              },
            },
          ]
        );
        return false;
      }

      const res = current.granted
        ? current
        : await Location.requestForegroundPermissionsAsync();
      if (res.granted) {
        state.setLocationStatus('granted');
        await readCurrentGpsAndSync(false);
        return true;
      }

      state.setLocationStatus('denied');
      if (!res.canAskAgain) {
        Alert.alert(
          'Quyền vị trí đang bị tắt',
          'Hãy mở Cài đặt iPhone và bật quyền Vị trí cho Expo Go / EcoSave.',
          [
            { text: 'Để sau', style: 'cancel' },
            {
              text: 'Mở Cài đặt',
              onPress: () => {
                void Linking.openSettings();
              },
            },
          ]
        );
      }
      return false;
    } catch (error) {
      console.warn('[requestLocationAccess] failed:', error);
      state.setLocationStatus('denied');
      return false;
    }
  }, [readCurrentGpsAndSync]);

  const initializeLocationAndNearby = useCallback(async () => {
    const state = useMarketplaceStore.getState();
    if (state.hasAutoSeeded || state.isSyncingNearby) return;
    try {
      const perm = await Location.getForegroundPermissionsAsync();
      if (perm.granted) {
        state.setLocationStatus('granted');
        const ok = await readCurrentGpsAndSync(false);
        if (ok) return;
      }
    } catch {
      // fall through to default coordinates
    }
    await syncNearbyListings({
      latitude: DEFAULT_USER_COORDS.latitude,
      longitude: DEFAULT_USER_COORDS.longitude,
      areaName: DEFAULT_AREA_NAME,
      force: false,
    });
  }, [readCurrentGpsAndSync, syncNearbyListings]);

  const expandRadiusToMax = useCallback(() => {
    store.setDistanceKm(10);
  }, [store]);

  return {
    ...store,
    allItems,
    filteredItems,
    activeFilterCount,
    unreadNotificationCount,
    getSegmentItems,
    getOfferById,
    getMerchantById,
    syncNearbyListings,
    initializeLocationAndNearby,
    requestLocationAccess,
    expandRadiusToMax,
  };
}
