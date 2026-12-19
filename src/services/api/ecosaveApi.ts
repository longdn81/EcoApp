import type {
  FoodListing,
  ImpactSummary,
  ListingStatus,
  PaymentMethod,
  RescueOrder,
  RewardVoucher,
} from '@/models/ordersAndImpact';
import { API_BASE_URL, apiClient } from './client';

export interface CreateListingPayload {
  title: string;
  description: string;
  shareType: FoodListing['shareType'];
  imageUrl: string;
  quantity: number;
  originalPrice: number;
  rescuePrice: number;
  pickupSlot: string;
  pickupAddress: string;
  pickupNotes: string;
}

export interface CreateOrderPayload {
  listingId?: string;
  offerId: string;
  title: string;
  merchantName: string;
  pickupAddress: string;
  pickupSlot: string;
  quantity: number;
  totalPrice: number;
  paymentMethod: PaymentMethod;
  co2SavedKg: number;
  foodSavedKg: number;
  moneySavedVnd: number;
}

export interface VerifyQrResponse {
  order: RescueOrder;
  ecoPointsAwarded: number;
  impact: ImpactSummary;
}

export interface ImpactSummaryResponse {
  impact: ImpactSummary;
  rewards: RewardVoucher[];
}

async function safeRequest<T>(fn: () => Promise<T>): Promise<T | null> {
  try {
    return await fn();
  } catch {
    return null;
  }
}

export interface UploadImageResponse {
  url: string;
  publicId: string;
}

interface NativeFilePart {
  uri: string;
  name: string;
  type: string;
}

export const ecosaveApi = {
  uploadImageToCloudinary: async (
    uri: string,
    folder: 'listings' | 'avatars' = 'listings'
  ): Promise<UploadImageResponse | null> => {
    try {
      const lower = uri.toLowerCase();
      const isPng = lower.endsWith('.png');
      const isWebp = lower.endsWith('.webp');
      const mimeType = isPng
        ? 'image/png'
        : isWebp
          ? 'image/webp'
          : 'image/jpeg';
      const ext = isPng ? 'png' : isWebp ? 'webp' : 'jpg';

      const formData = new FormData();
      const filePart: NativeFilePart = {
        uri,
        name: `ecosave-${Date.now()}.${ext}`,
        type: mimeType,
      };
      formData.append('image', filePart as unknown as Blob);

      const response = await fetch(
        `${API_BASE_URL}/upload/image?folder=${folder}`,
        {
          method: 'POST',
          body: formData,
        }
      );

      if (!response.ok) {
        return null;
      }

      return (await response.json()) as UploadImageResponse;
    } catch {
      return null;
    }
  },

  createListing: (payload: CreateListingPayload) =>
    safeRequest(() => apiClient.post<FoodListing>('/listings', { ...payload })),

  getMyListings: () =>
    safeRequest(() => apiClient.get<FoodListing[]>('/listings/my')),

  updateListingStatus: (
    id: string,
    payload: {
      status?: ListingStatus;
      title?: string;
      imageUrl?: string;
      quantity?: number;
      rescuePrice?: number;
      pickupSlot?: string;
    }
  ) =>
    safeRequest(() =>
      apiClient.patch<FoodListing>(`/listings/${id}/status`, payload)
    ),

  createOrder: (payload: CreateOrderPayload) =>
    safeRequest(() => apiClient.post<RescueOrder>('/orders', { ...payload })),

  getMyOrders: () =>
    safeRequest(() => apiClient.get<RescueOrder[]>('/orders/my')),

  approveOrder: (id: string, decision: 'APPROVED' | 'REJECTED') =>
    safeRequest(() =>
      apiClient.patch<RescueOrder>(`/orders/${id}/approve`, { decision })
    ),

  verifyQrOrder: (qrCodeToken: string) =>
    safeRequest(() =>
      apiClient.post<VerifyQrResponse>('/orders/verify-qr', { qrCodeToken })
    ),

  submitOrderReview: (id: string, rating: number, comment: string) =>
    safeRequest(() =>
      apiClient.post<{ id: string; rating: number; comment: string }>(
        `/orders/${id}/review`,
        { rating, comment }
      )
    ),

  getImpactSummary: () =>
    safeRequest(() => apiClient.get<ImpactSummaryResponse>('/impact/summary')),

  redeemReward: (rewardId: string) =>
    safeRequest(() =>
      apiClient.post<{ reward: RewardVoucher; ecoPoints: number }>(
        '/rewards/redeem',
        { rewardId }
      )
    ),
};
