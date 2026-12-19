import { create } from 'zustand';

import {
  DEFAULT_FILTERS,
  MOCK_RESCUE_NOTIFICATIONS,
  type FilterState,
  type MarketplaceOfferType,
  type RescueNotification,
} from '@/models/marketplace';

export type LocationPermissionStatus = 'unknown' | 'granted' | 'denied';
export type ExploreViewMode = 'list' | 'map';
export type QuickSegmentFilter = 'all' | MarketplaceOfferType;

interface MarketplaceStore {
  filters: FilterState;
  viewMode: ExploreViewMode;
  selectedSegment: QuickSegmentFilter;
  wishlistIds: string[];
  recentlyViewedIds: string[];
  notifications: RescueNotification[];
  locationStatus: LocationPermissionStatus;
  manualAddress: string;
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
  setManualAddress: (address: string) => void;
  addRecentSearch: (keyword: string) => void;
  clearRecentSearches: () => void;
  reserveOffer: (offerId: string) => void;
  toggleFollowMerchant: (merchantId: string) => void;
}

export const useMarketplaceStore = create<MarketplaceStore>((set) => ({
  filters: DEFAULT_FILTERS,
  viewMode: 'list',
  selectedSegment: 'all',
  wishlistIds: ['c-item-1'],
  recentlyViewedIds: ['c-item-2'],
  notifications: MOCK_RESCUE_NOTIFICATIONS,
  locationStatus: 'unknown',
  manualAddress: 'Phường Thảo Điền, TP. Thủ Đức',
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

  setManualAddress: (manualAddress) => set({ manualAddress }),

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
