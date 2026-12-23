import type { FoodIconKey } from '@/constants/foodIcons';
import type {
  FoodListing,
  ImpactSummary,
  ListingStatus,
  PaymentMethod,
  PointTransaction,
  RescueOrder,
  RewardVoucher,
} from '@/models/ordersAndImpact';
import { API_BASE_URL, apiClient, getAuthHeaders } from './client';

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
  address?: string;
  pickupNotes: string;
  latitude?: number;
  longitude?: number;
  merchantName?: string;
  category?: string;
  icon?: FoodIconKey | string;
  pantryItemId?: string;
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
  pointHistory?: PointTransaction[];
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

export interface ImageUploadInput {
  uri: string;
  base64?: string | null;
  mimeType?: string | null;
}

interface NativeFilePart {
  uri: string;
  name: string;
  type: string;
}

function normalizeImageMime(
  uri: string,
  mimeType?: string | null
): 'image/jpeg' | 'image/png' | 'image/webp' {
  const mime = (mimeType ?? '').toLowerCase();
  const lower = uri.toLowerCase();
  if (mime === 'image/png' || lower.endsWith('.png')) return 'image/png';
  if (mime === 'image/webp' || lower.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

function mimeToExt(mime: 'image/jpeg' | 'image/png' | 'image/webp'): string {
  if (mime === 'image/png') return 'png';
  if (mime === 'image/webp') return 'webp';
  return 'jpg';
}

function normalizeImageInput(input: string | ImageUploadInput): ImageUploadInput {
  return typeof input === 'string' ? { uri: input } : input;
}

function uploadMultipartWithXhr<T>(
  url: string,
  formData: FormData,
  headers: Record<string, string>
): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    for (const [k, v] of Object.entries(headers)) {
      xhr.setRequestHeader(k, v);
    }
    xhr.onload = () => {
      const raw = xhr.responseText ?? '';
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(raw) as T);
        } catch {
          reject(new Error('Phản hồi JSON từ máy chủ không hợp lệ'));
        }
        return;
      }
      let msg = `Tải ảnh thất bại (HTTP ${xhr.status})`;
      try {
        const parsed = JSON.parse(raw) as { error?: string };
        if (typeof parsed.error === 'string') msg = parsed.error;
      } catch {
        if (raw) msg = raw;
      }
      reject(new Error(msg));
    };
    xhr.onerror = () => reject(new Error('Lỗi kết nối mạng khi tải ảnh lên máy chủ'));
    xhr.ontimeout = () => reject(new Error('Quá thời gian chờ khi tải ảnh lên máy chủ'));
    xhr.send(formData);
  });
}

export interface PantryItemPayload {
  name: string;
  category: string;
  icon?: FoodIconKey;
  zone: 'fridge' | 'freezer' | 'pantry';
  quantity: number;
  unit: string;
  expiryDays: number;
  freshnessPercent: number;
  iconName: string;
}

export interface RemotePantryItem extends PantryItemPayload {
  id: string;
}

export interface AiScannedFoodItem {
  name: string;
  category: string;
  icon: FoodIconKey;
  quantity: number;
  unit: string;
  storageZone: 'FRIDGE' | 'FREEZER' | 'PANTRY';
  estimatedDaysLeft: number;
}

export interface AiBarcodeResponse {
  barcode: string;
  source: string;
  enrichedByGemini?: boolean;
  item: AiScannedFoodItem;
}

export interface AiScanFoodResponse {
  mode: 'food' | 'receipt';
  items: AiScannedFoodItem[];
}

export interface AiRecipeIngredient {
  name: string;
  itemId: string;
  quantityUsed: number;
}

export interface AiRecipeStep {
  stepNumber: number;
  instruction: string;
  timerSeconds: number;
}

export interface AiRecipe {
  id: string;
  title: string;
  cookTimeMinutes: number;
  difficulty: 'Dễ' | 'Trung bình' | 'Khó';
  calories: number;
  usesUrgentItems?: boolean;
  matchedIngredients: AiRecipeIngredient[];
  missingIngredients: string[];
  steps: AiRecipeStep[];
}

export interface RemoteNearbyListing {
  id: string;
  sellerId?: string;
  merchantName: string;
  title: string;
  description: string;
  category: string;
  shareType: 'free' | 'discount' | 'surprise_bag';
  imageUrl: string;
  quantity: number;
  remainingQuantity: number;
  originalPrice: number;
  rescuePrice: number;
  pickupSlot: string;
  pickupAddress: string;
  address: string;
  pickupNotes: string;
  latitude: number;
  longitude: number;
  status: ListingStatus;
  co2PerPortionKg: number;
  distanceKm: number;
  distanceMeters: number;
}

export interface SeedNearbyResponse {
  seeded: boolean;
  isFallback: boolean;
  modelUsed?: string;
  createdCount: number;
  existingCount?: number;
  items: RemoteNearbyListing[];
}

export interface AiRecipesResponse {
  recipes: AiRecipe[];
  urgentItemIds: string[];
  isFallback?: boolean;
  fallbackReason?: string;
  modelUsed?: string;
}

export const ecosaveApi = {
  uploadImageToCloudinary: async (
    input: string | ImageUploadInput,
    folder: 'listings' | 'avatars' = 'listings'
  ): Promise<UploadImageResponse | null> => {
    try {
      const { uri, base64, mimeType } = normalizeImageInput(input);
      const safeMime = normalizeImageMime(uri, mimeType);

      if (base64) {
        return await apiClient.post<UploadImageResponse>(
          `/upload/image?folder=${folder}`,
          {
            imageBase64: base64,
            mimeType: safeMime,
            folder,
          }
        );
      }

      const formData = new FormData();
      const filePart: NativeFilePart = {
        uri,
        name: `ecosave-${Date.now()}.${mimeToExt(safeMime)}`,
        type: safeMime,
      };
      formData.append('image', filePart as unknown as Blob);

      return await uploadMultipartWithXhr<UploadImageResponse>(
        `${API_BASE_URL}/upload/image?folder=${folder}`,
        formData,
        getAuthHeaders()
      );
    } catch (error) {
      console.error('[uploadImageToCloudinary] failed:', error);
      return null;
    }
  },

  getPantryItems: () =>
    safeRequest(() => apiClient.get<RemotePantryItem[]>('/pantry')),

  createPantryItem: async (payload: PantryItemPayload) => {
    try {
      return await apiClient.post<RemotePantryItem>('/pantry', { ...payload });
    } catch (error) {
      console.error('[ecosaveApi.createPantryItem] failed:', error);
      throw error;
    }
  },

  updatePantryItem: async (id: string, patch: Partial<PantryItemPayload>) => {
    try {
      return await apiClient.patch<RemotePantryItem>(`/pantry/${id}`, { ...patch });
    } catch (error) {
      console.error('[ecosaveApi.updatePantryItem] failed:', error);
      throw error;
    }
  },

  deletePantryItem: async (id: string) => {
    try {
      return await apiClient.delete<{ deleted: boolean; id: string }>(`/pantry/${id}`);
    } catch (error) {
      console.error('[ecosaveApi.deletePantryItem] failed:', error);
      throw error;
    }
  },

  scanFoodWithAi: async (
    input: string | ImageUploadInput,
    mode: 'food' | 'receipt'
  ): Promise<AiScanFoodResponse> => {
    const { uri, base64, mimeType } = normalizeImageInput(input);
    const safeMime = normalizeImageMime(uri, mimeType);

    if (base64) {
      return await apiClient.post<AiScanFoodResponse>('/ai/scan-food', {
        imageBase64: base64,
        mimeType: safeMime,
        mode,
      });
    }

    const formData = new FormData();
    const filePart: NativeFilePart = {
      uri,
      name: `scan-${Date.now()}.${mimeToExt(safeMime)}`,
      type: safeMime,
    };
    formData.append('image', filePart as unknown as Blob);
    formData.append('mode', mode);

    return await uploadMultipartWithXhr<AiScanFoodResponse>(
      `${API_BASE_URL}/ai/scan-food`,
      formData,
      getAuthHeaders()
    );
  },

  lookupBarcode: (code: string) =>
    apiClient.get<AiBarcodeResponse>(`/ai/barcode/${encodeURIComponent(code.trim())}`),

  generateAiRecipes: () => apiClient.post<AiRecipesResponse>('/ai/recipes'),

  createListing: async (payload: CreateListingPayload) => {
    try {
      return await apiClient.post<FoodListing>('/listings', { ...payload });
    } catch (error) {
      console.error('[ecosaveApi.createListing] failed:', error);
      throw error;
    }
  },

  getNearbyListings: (lat: number, lng: number, radiusKm = 10) =>
    safeRequest(() =>
      apiClient.get<RemoteNearbyListing[]>('/listings', {
        lat,
        lng,
        radiusKm,
      })
    ),

  seedNearbyListings: (payload: {
    latitude: number;
    longitude: number;
    areaName: string;
    force?: boolean;
  }) =>
    apiClient.post<SeedNearbyResponse>('/ai/seed-nearby', payload),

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
    apiClient.post<{ reward: RewardVoucher; ecoPoints: number }>(
      '/rewards/redeem',
      { rewardId }
    ),
};
