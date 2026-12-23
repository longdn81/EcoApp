import { create } from 'zustand';

import {
  DEFAULT_LISTING_DRAFT,
  INITIAL_BADGES,
  INITIAL_IMPACT,
  INITIAL_LISTINGS,
  INITIAL_MERCHANT,
  INITIAL_ORDERS,
  INITIAL_POINT_HISTORY,
  INITIAL_REQUESTS,
  INITIAL_REWARDS,
  INITIAL_SETTINGS,
  type BadgeItem,
  type CreateListingDraft,
  type FoodListing,
  type ImpactSummary,
  type ListingStatus,
  type MerchantDashboardState,
  type PaymentMethod,
  type PickupRequest,
  type PointTransaction,
  type RescueOrder,
  type RewardVoucher,
  type UserSettingsState,
} from '@/models/ordersAndImpact';
import { ecosaveApi } from '@/services/api/ecosaveApi';
import { queryClient } from '@/services/queryClient';
import { useAppStore } from '@/stores/useAppStore';

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

export interface CreateOrderInput {
  offerId: string;
  title: string;
  merchantName: string;
  pickupAddress: string;
  distanceLabel: string;
  pickupSlot: string;
  quantity: number;
  totalPrice: number;
  paymentMethod: PaymentMethod;
  co2SavedKg: number;
  foodSavedKg: number;
  moneySavedVnd: number;
}

interface EcoSaveStore {
  draft: CreateListingDraft;
  listings: FoodListing[];
  requests: PickupRequest[];
  orders: RescueOrder[];
  impact: ImpactSummary;
  badges: BadgeItem[];
  rewards: RewardVoucher[];
  pointHistory: PointTransaction[];
  merchant: MerchantDashboardState;
  settings: UserSettingsState;

  updateDraft: (patch: Partial<CreateListingDraft>) => void;
  resetDraft: () => void;
  createListing: (draft: CreateListingDraft) => Promise<FoodListing>;
  updateListing: (
    id: string,
    patch: Partial<
      Pick<
        FoodListing,
        'title' | 'quantity' | 'rescuePrice' | 'pickupSlot' | 'imageUrl'
      >
    >
  ) => Promise<void>;
  toggleListingStatus: (id: string) => Promise<void>;
  decideRequest: (id: string, decision: 'APPROVED' | 'REJECTED') => Promise<void>;
  createOrder: (input: CreateOrderInput) => Promise<RescueOrder>;
  verifyQrOrder: (qrCodeToken: string) => Promise<RescueOrder | null>;
  submitOrderReview: (orderId: string, rating: number, comment: string) => Promise<void>;
  redeemReward: (rewardId: string) => Promise<{ ok: boolean; message: string }>;
  toggleMerchantSurpriseBag: () => void;
  toggleMerchantOpen: () => void;
  updateSettings: (patch: Partial<UserSettingsState>) => void;
  syncImpactFromBackend: () => Promise<void>;
  hydrateFromBackend: () => Promise<void>;
}

export const useEcoSaveStore = create<EcoSaveStore>((set, get) => ({
  draft: DEFAULT_LISTING_DRAFT,
  listings: INITIAL_LISTINGS,
  requests: INITIAL_REQUESTS,
  orders: INITIAL_ORDERS,
  impact: INITIAL_IMPACT,
  badges: INITIAL_BADGES,
  rewards: INITIAL_REWARDS,
  pointHistory: INITIAL_POINT_HISTORY,
  merchant: INITIAL_MERCHANT,
  settings: INITIAL_SETTINGS,

  updateDraft: (patch) =>
    set((state) => ({ draft: { ...state.draft, ...patch } })),

  resetDraft: () => set({ draft: DEFAULT_LISTING_DRAFT }),

  createListing: async (draft) => {
    const orig = Math.round(Number(draft.originalPrice) || 0);
    const rescue =
      draft.shareType === 'free' ? 0 : Math.round(Number(draft.rescuePrice) || 0);
    const quantity = Math.max(1, Math.round(Number(draft.quantity) || 1));
    const title = draft.title.trim() || 'Thực phẩm cứu trợ EcoSave';
    const description =
      draft.description.trim() || 'Thực phẩm tươi sạch, ưu tiên nhận trong ngày.';

    const remote = await ecosaveApi.createListing({
      title,
      description,
      shareType: draft.shareType,
      imageUrl: draft.imageUrl,
      quantity,
      originalPrice: orig,
      rescuePrice: rescue,
      pickupSlot: draft.pickupSlot,
      pickupAddress: draft.pickupAddress,
      address: draft.pickupAddress,
      pickupNotes: draft.pickupNotes,
      latitude: draft.latitude ?? 16.0055,
      longitude: draft.longitude ?? 108.2625,
      merchantName: useAppStore.getState().currentUser?.name || 'Cộng đồng EcoSave',
      category: draft.category || 'Bánh mì',
      icon: draft.icon || 'other',
      ...(draft.pantryItemId ? { pantryItemId: draft.pantryItemId } : {}),
    });

    const savedListing: FoodListing = {
      id: remote.id,
      title: remote.title ?? title,
      description: remote.description ?? description,
      shareType: remote.shareType ?? draft.shareType,
      imageUrl: remote.imageUrl ?? draft.imageUrl,
      quantity: remote.quantity ?? quantity,
      remainingQuantity: remote.remainingQuantity ?? quantity,
      originalPrice: remote.originalPrice ?? orig,
      rescuePrice: remote.rescuePrice ?? rescue,
      pickupSlot: remote.pickupSlot ?? draft.pickupSlot,
      pickupAddress: remote.pickupAddress ?? draft.pickupAddress,
      pickupNotes: remote.pickupNotes ?? draft.pickupNotes,
      status: remote.status ?? 'ACTIVE',
      co2PerPortionKg: remote.co2PerPortionKg ?? 1.3,
      createdAt: 'Vừa đăng',
      requestsCount: 0,
    };

    set((state) => ({
      listings: [savedListing, ...state.listings],
      merchant: {
        ...state.merchant,
        activeListingsCount: state.merchant.activeListingsCount + 1,
      },
    }));

    void get().syncImpactFromBackend();
    return savedListing;
  },

  updateListing: async (id, patch) => {
    set((state) => ({
      listings: state.listings.map((item) =>
        item.id === id
          ? {
              ...item,
              ...patch,
              remainingQuantity:
                patch.quantity !== undefined ? patch.quantity : item.remainingQuantity,
            }
          : item
      ),
    }));
    await ecosaveApi.updateListingStatus(id, patch);
  },

  toggleListingStatus: async (id) => {
    const current = get().listings.find((l) => l.id === id);
    if (!current) return;
    const nextStatus: ListingStatus =
      current.status === 'PAUSED' ? 'ACTIVE' : 'PAUSED';

    set((state) => ({
      listings: state.listings.map((item) =>
        item.id === id ? { ...item, status: nextStatus } : item
      ),
    }));
    await ecosaveApi.updateListingStatus(id, { status: nextStatus });
  },

  decideRequest: async (id, decision) => {
    set((state) => ({
      requests: state.requests.map((req) =>
        req.id === id ? { ...req, status: decision } : req
      ),
      merchant: {
        ...state.merchant,
        pendingOrdersCount: Math.max(0, state.merchant.pendingOrdersCount - 1),
      },
    }));
    await ecosaveApi.approveOrder(id, decision);
  },

  createOrder: async (input) => {
    const suffix = String(Date.now()).slice(-4);
    const newOrder: RescueOrder = {
      id: `ord-${Date.now()}`,
      orderCode: `#ECO-${suffix}-ORD`,
      offerId: input.offerId,
      title: input.title,
      merchantName: input.merchantName,
      pickupAddress: input.pickupAddress,
      distanceLabel: input.distanceLabel,
      pickupSlot: input.pickupSlot,
      quantity: input.quantity,
      totalPrice: input.totalPrice,
      paymentMethod: input.paymentMethod,
      status: 'CONFIRMED',
      qrCodeToken: `ECO-${suffix}-${Math.floor(1000 + Math.random() * 8999)}`,
      co2SavedKg: input.co2SavedKg,
      foodSavedKg: input.foodSavedKg,
      moneySavedVnd: input.moneySavedVnd,
      ecoPointsEarned: input.paymentMethod === 'MOMO' ? 25 : 15,
      createdAt: 'Vừa đặt',
      holdExpiresAtMs: Date.now() + 15 * 60 * 1000,
    };

    set((state) => ({
      orders: [newOrder, ...state.orders],
      impact:
        input.paymentMethod === 'ECOPOINTS'
          ? {
              ...state.impact,
              ecoPoints: Math.max(
                0,
                state.impact.ecoPoints - Math.round(input.totalPrice / 50)
              ),
            }
          : state.impact,
    }));

    const remote = await ecosaveApi.createOrder({
      offerId: input.offerId,
      title: input.title,
      merchantName: input.merchantName,
      pickupAddress: input.pickupAddress,
      pickupSlot: input.pickupSlot,
      quantity: input.quantity,
      totalPrice: input.totalPrice,
      paymentMethod: input.paymentMethod,
      co2SavedKg: input.co2SavedKg,
      foodSavedKg: input.foodSavedKg,
      moneySavedVnd: input.moneySavedVnd,
    });

    if (remote) {
      set((state) => ({
        orders: state.orders.map((o) =>
          o.id === newOrder.id
            ? { ...newOrder, id: remote.id, qrCodeToken: remote.qrCodeToken }
            : o
        ),
      }));
      void get().syncImpactFromBackend();
      return { ...newOrder, id: remote.id, qrCodeToken: remote.qrCodeToken };
    }

    void get().syncImpactFromBackend();
    return newOrder;
  },

  verifyQrOrder: async (qrCodeToken) => {
    const clean = qrCodeToken.trim().toUpperCase();
    const remote = await ecosaveApi.verifyQrOrder(clean);
    const localTarget = get().orders.find(
      (o) => o.qrCodeToken.toUpperCase() === clean
    );
    const target = remote?.order
      ? ({
          ...localTarget,
          ...remote.order,
          distanceLabel: localTarget?.distanceLabel ?? 'Gần bạn',
          offerId: localTarget?.offerId ?? '',
          ecoPointsEarned:
            remote.ecoPointsAwarded || localTarget?.ecoPointsEarned || 25,
          holdExpiresAtMs: localTarget?.holdExpiresAtMs ?? Date.now(),
          status: 'COMPLETED',
        } as RescueOrder)
      : localTarget;

    if (!target) return null;

    if (localTarget?.status === 'COMPLETED' && !remote?.ecoPointsAwarded) {
      return localTarget;
    }

    const updatedOrder: RescueOrder = { ...target, status: 'COMPLETED' };
    const pointsAwarded =
      remote?.ecoPointsAwarded ?? target.ecoPointsEarned ?? 25;

    set((state) => {
      const exists = state.orders.some(
        (o) =>
          o.id === updatedOrder.id ||
          o.qrCodeToken.toUpperCase() === clean
      );
      const nextOrders = exists
        ? state.orders.map((o) =>
            o.id === updatedOrder.id || o.qrCodeToken.toUpperCase() === clean
              ? updatedOrder
              : o
          )
        : [updatedOrder, ...state.orders];

      if (pointsAwarded <= 0) {
        return { orders: nextOrders };
      }

      const nextCo2 = Number(
        (state.impact.co2SavedKg + (target.co2SavedKg || 0)).toFixed(1)
      );
      const nextFood = Number(
        (state.impact.foodSavedKg + (target.foodSavedKg || 0)).toFixed(1)
      );
      const nextPoints = state.impact.ecoPoints + pointsAwarded;
      return {
        orders: nextOrders,
        impact: {
          ...state.impact,
          mealsRescued: state.impact.mealsRescued + (target.quantity || 1),
          foodSavedKg: nextFood,
          co2SavedKg: nextCo2,
          moneySavedVnd:
            state.impact.moneySavedVnd + (target.moneySavedVnd || 0),
          treesEquivalent: Math.max(1, Math.floor(nextCo2 / 14)),
          ecoPoints: nextPoints,
        },
        pointHistory: [
          {
            id: `pt-${Date.now()}`,
            title: `Hoàn tất nhận ${target.title}`,
            pointsDelta: pointsAwarded,
            dateLabel: 'Vừa xong',
          },
          ...state.pointHistory,
        ],
      };
    });

    void get().syncImpactFromBackend();
    return updatedOrder;
  },

  submitOrderReview: async (orderId, rating, comment) => {
    set((state) => ({
      orders: state.orders.map((o) =>
        o.id === orderId
          ? { ...o, reviewed: true, rating, reviewComment: comment }
          : o
      ),
    }));
    await ecosaveApi.submitOrderReview(orderId, rating, comment);
  },

  redeemReward: async (rewardId) => {
    const state = get();
    const reward = state.rewards.find((r) => r.id === rewardId);
    if (!reward) {
      return { ok: false, message: 'Không tìm thấy phần quà.' };
    }
    if (reward.redeemed) {
      return { ok: false, message: 'Bạn đã đổi phần quà này rồi.' };
    }
    if (state.impact.ecoPoints < reward.pointsCost) {
      return { ok: false, message: 'Số dư EcoPoints chưa đủ để đổi quà.' };
    }

    if (OBJECT_ID_REGEX.test(rewardId)) {
      try {
        const res = await ecosaveApi.redeemReward(rewardId);
        set((curr) => ({
          impact: { ...curr.impact, ecoPoints: res.ecoPoints },
          rewards: curr.rewards.map((r) =>
            r.id === rewardId
              ? { ...r, ...res.reward, redeemed: true }
              : r
          ),
        }));
        void get().syncImpactFromBackend();
        return {
          ok: true,
          message: `Đổi thành công! Mã voucher: ${res.reward.voucherCode}`,
        };
      } catch (error) {
        return {
          ok: false,
          message:
            error instanceof Error
              ? error.message
              : 'Không thể đổi thưởng lúc này.',
        };
      }
    }

    set((curr) => ({
      impact: {
        ...curr.impact,
        ecoPoints: curr.impact.ecoPoints - reward.pointsCost,
      },
      rewards: curr.rewards.map((r) =>
        r.id === rewardId
          ? {
              ...r,
              redeemed: true,
              remainingCount: Math.max(0, r.remainingCount - 1),
            }
          : r
      ),
      pointHistory: [
        {
          id: `pt-${Date.now()}`,
          title: `Đổi ${reward.title}`,
          pointsDelta: -reward.pointsCost,
          dateLabel: 'Vừa xong',
        },
        ...curr.pointHistory,
      ],
    }));

    return {
      ok: true,
      message: `Đổi thành công! Mã voucher: ${reward.voucherCode}`,
    };
  },

  toggleMerchantSurpriseBag: () =>
    set((state) => ({
      merchant: {
        ...state.merchant,
        surpriseBagEnabled: !state.merchant.surpriseBagEnabled,
      },
    })),

  toggleMerchantOpen: () =>
    set((state) => ({
      merchant: {
        ...state.merchant,
        isOpen: !state.merchant.isOpen,
      },
    })),

  updateSettings: (patch) =>
    set((state) => ({
      settings: { ...state.settings, ...patch },
    })),

  syncImpactFromBackend: async () => {
    const remoteImpact = await ecosaveApi.getImpactSummary();
    if (!remoteImpact) return;
    set((state) => ({
      impact: remoteImpact.impact ?? state.impact,
      rewards:
        remoteImpact.rewards && remoteImpact.rewards.length > 0
          ? remoteImpact.rewards
          : state.rewards,
      pointHistory:
        remoteImpact.pointHistory && remoteImpact.pointHistory.length > 0
          ? remoteImpact.pointHistory
          : state.pointHistory,
    }));
    void queryClient.invalidateQueries({
      queryKey: ['ecosave', 'impact', 'summary'],
    });
  },

  hydrateFromBackend: async () => {
    const [remoteListings, remoteOrders, remoteImpact] = await Promise.all([
      ecosaveApi.getMyListings(),
      ecosaveApi.getMyOrders(),
      ecosaveApi.getImpactSummary(),
    ]);

    set((state) => ({
      listings:
        remoteListings && remoteListings.length > 0
          ? remoteListings
          : state.listings,
      orders:
        remoteOrders && remoteOrders.length > 0 ? remoteOrders : state.orders,
      impact: remoteImpact?.impact ? remoteImpact.impact : state.impact,
      rewards:
        remoteImpact?.rewards && remoteImpact.rewards.length > 0
          ? remoteImpact.rewards
          : state.rewards,
      pointHistory:
        remoteImpact?.pointHistory && remoteImpact.pointHistory.length > 0
          ? remoteImpact.pointHistory
          : state.pointHistory,
    }));
  },
}));
