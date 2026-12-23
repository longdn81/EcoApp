import { create } from 'zustand';

import {
  DEFAULT_FILTERS,
  MOCK_RESCUE_NOTIFICATIONS,
  type FilterState,
  type MarketplaceItem,
  type MarketplaceOfferType,
  type RescueNotification,
} from '@/models/marketplace';

export type LocationPermissionStatus = 'unknown' | 'granted' | 'denied';
export type ExploreViewMode = 'list' | 'map';
export type QuickSegmentFilter = 'all' | MarketplaceOfferType;

export const DEFAULT_USER_COORDS = {
  latitude: 16.0055,
  longitude: 108.2625,
};

export const DEFAULT_AREA_NAME = 'Ngũ Hành Sơn, Đà Nẵng';

interface MarketplaceStore {
  filters: FilterState;
  viewMode: ExploreViewMode;
  selectedSegment: QuickSegmentFilter;
  wishlistIds: string[];
  recentlyViewedIds: string[];
  notifications: RescueNotification[];
  locationStatus: LocationPermissionStatus;
  userCoords: { latitude: number; longitude: number };
  manualAddress: string;
  remoteItems: MarketplaceItem[];
  isSyncingNearby: boolean;
  hasAutoSeeded: boolean;
  nearbyNotice: string;
  recentSearches: string[];
  reservedOfferIds: string[];
  followedMerchantIds: string[];

  setFilters: (next: FilterState) => void;
  resetFilters: () => void;
  setDistanceKm: (km: number) => void;
  setViewMode: (mode: ExploreViewMode) => void;
  setSelectedSegment: (segment: QuickSegmentFilter) => void;
  toggleWishlist: (offerId: string) => void;
  addRecentlyViewed: (offerId: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  setLocationStatus: (status: LocationPermissionStatus) => void;
  setUserCoords: (coords: { latitude: number; longitude: number }) => void;
  setManualAddress: (address: string) => void;
  setRemoteItems: (items: MarketplaceItem[]) => void;
  setIsSyncingNearby: (syncing: boolean) => void;
  setHasAutoSeeded: (seeded: boolean) => void;
  setNearbyNotice: (notice: string) => void;
  addRecentSearch: (keyword: string) => void;
  clearRecentSearches: () => void;
  reserveOffer: (offerId: string) => void;
  toggleFollowMerchant: (merchantId: string) => void;
}

export const useMarketplaceStore = create<MarketplaceStore>((set) => ({
  filters: DEFAULT_FILTERS,
  viewMode: 'list',
  selectedSegment: 'all',
  wishlistIds: [],
  recentlyViewedIds: [],
  notifications: MOCK_RESCUE_NOTIFICATIONS,
  locationStatus: 'unknown',
  userCoords: DEFAULT_USER_COORDS,
  manualAddress: DEFAULT_AREA_NAME,
  remoteItems: [],
  isSyncingNearby: false,
  hasAutoSeeded: false,
  nearbyNotice: '',
  recentSearches: ['Bánh mì', 'Túi mù', 'Rau củ 0đ'],
  reservedOfferIds: [],
  followedMerchantIds: ['mer-1'],

  setFilters: (next) => set({ filters: next }),

  resetFilters: () =>
    set({
      filters: {
        ...DEFAULT_FILTERS,
        categories: [],
        diets: [],
      },
      selectedSegment: 'all',
    }),

  setDistanceKm: (km) =>
    set((state) => ({
      filters: { ...state.filters, distanceKm: km },
    })),

  setViewMode: (viewMode) => set({ viewMode }),

  setSelectedSegment: (selectedSegment) => set({ selectedSegment }),

  toggleWishlist: (offerId) =>
    set((state) => {
      const exists = state.wishlistIds.includes(offerId);
      return {
        wishlistIds: exists
          ? state.wishlistIds.filter((id) => id !== offerId)
          : [offerId, ...state.wishlistIds],
      };
    }),

  addRecentlyViewed: (offerId) =>
    set((state) => {
      const deduped = state.recentlyViewedIds.filter((id) => id !== offerId);
      return { recentlyViewedIds: [offerId, ...deduped].slice(0, 12) };
    }),

  markNotificationRead: (id) =>
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    })),

  markAllNotificationsRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
    })),

  setLocationStatus: (locationStatus) => set({ locationStatus }),

  setUserCoords: (userCoords) => set({ userCoords }),

  setManualAddress: (manualAddress) => set({ manualAddress }),

  setRemoteItems: (remoteItems) => set({ remoteItems }),

  setIsSyncingNearby: (isSyncingNearby) => set({ isSyncingNearby }),

  setHasAutoSeeded: (hasAutoSeeded) => set({ hasAutoSeeded }),

  setNearbyNotice: (nearbyNotice) => set({ nearbyNotice }),

  addRecentSearch: (keyword) =>
    set((state) => {
      const clean = keyword.trim();
      if (!clean) return state;
      const deduped = state.recentSearches.filter(
        (item) => item.toLowerCase() !== clean.toLowerCase()
      );
      return { recentSearches: [clean, ...deduped].slice(0, 8) };
    }),

  clearRecentSearches: () => set({ recentSearches: [] }),

  reserveOffer: (offerId) =>
    set((state) =>
      state.reservedOfferIds.includes(offerId)
        ? state
        : { reservedOfferIds: [...state.reservedOfferIds, offerId] }
    ),

  toggleFollowMerchant: (merchantId) =>
    set((state) => {
      const exists = state.followedMerchantIds.includes(merchantId);
      return {
        followedMerchantIds: exists
          ? state.followedMerchantIds.filter((id) => id !== merchantId)
          : [...state.followedMerchantIds, merchantId],
      };
    }),
}));
