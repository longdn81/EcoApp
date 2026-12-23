export type ListingShareType = 'free' | 'discount' | 'surprise_bag';

export type ListingStatus =
  | 'ACTIVE'
  | 'PAUSED'
  | 'PENDING_APPROVAL'
  | 'SOLD_OUT';

export interface FoodListing {
  id: string;
  title: string;
  description: string;
  shareType: ListingShareType;
  imageUrl: string;
  quantity: number;
  remainingQuantity: number;
  originalPrice: number;
  rescuePrice: number;
  pickupSlot: string;
  pickupAddress: string;
  pickupNotes: string;
  status: ListingStatus;
  co2PerPortionKg: number;
  createdAt: string;
  requestsCount: number;
}

export interface PickupRequest {
  id: string;
  listingId: string;
  listingTitle: string;
  buyerName: string;
  buyerRating: number;
  buyerRescuedCount: number;
  quantity: number;
  pickupSlot: string;
  note: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
}

export type PaymentMethod = 'CASH' | 'MOMO' | 'ZALOPAY' | 'ECOPOINTS';

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';

export interface RescueOrder {
  id: string;
  orderCode: string;
  offerId: string;
  title: string;
  merchantName: string;
  pickupAddress: string;
  distanceLabel: string;
  pickupSlot: string;
  quantity: number;
  totalPrice: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  qrCodeToken: string;
  co2SavedKg: number;
  foodSavedKg: number;
  moneySavedVnd: number;
  ecoPointsEarned: number;
  createdAt: string;
  holdExpiresAtMs: number;
  reviewed?: boolean;
  rating?: number;
  reviewComment?: string;
}

export interface ImpactSummary {
  mealsRescued: number;
  foodSavedKg: number;
  co2SavedKg: number;
  moneySavedVnd: number;
  treesEquivalent: number;
  ecoPoints: number;
  level: number;
  levelTitle: string;
  nextLevelPoints: number;
}

export interface BadgeItem {
  id: string;
  title: string;
  subtitle: string;
  tier: string;
  iconName: string;
  unlocked: boolean;
}

export interface RewardVoucher {
  id: string;
  title: string;
  partner: string;
  category: 'Ẩm thực xanh' | 'Quà tặng' | 'Cộng đồng';
  pointsCost: number;
  remainingCount: number;
  description: string;
  voucherCode: string;
  expiryDate: string;
  redeemed: boolean;
}

export interface PointTransaction {
  id: string;
  title: string;
  pointsDelta: number;
  dateLabel: string;
}

export interface MerchantDashboardState {
  storeName: string;
  branchName: string;
  address: string;
  rating: number;
  reviewCount: number;
  tierLabel: string;
  isOpen: boolean;
  surpriseBagEnabled: boolean;
  rescueWindow: string;
  weeklyRevenueVnd: number;
  activeListingsCount: number;
  pendingOrdersCount: number;
}

export interface UserSettingsState {
  fullName: string;
  email: string;
  phone: string;
  areaLabel: string;
  avatarUrl?: string;
  expiryReminderEnabled: boolean;
  expiryReminderTime: '07:30' | '08:00' | '08:30';
  flashSaleAlerts: boolean;
  biometricLock: boolean;
}

export interface CreateListingDraft {
  shareType: ListingShareType;
  imageUrl: string;
  title: string;
  description: string;
  conditionTag: string;
  quantity: number;
  originalPrice: string;
  rescuePrice: string;
  pickupSlot: string;
  pickupAddress: string;
  pickupNotes: string;
  icon?: string;
  category?: string;
  pantryItemId?: string;
  latitude?: number;
  longitude?: number;
}

export const LISTING_PRESET_IMAGES: { label: string; url: string }[] = [
  {
    label: 'Bánh mì & Pastry',
    url: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1100&q=80',
  },
  {
    label: 'Rau củ hữu cơ',
    url: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1100&q=80',
  },
  {
    label: 'Cơm hộp & Bento',
    url: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=1100&q=80',
  },
  {
    label: 'Trái cây tươi',
    url: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1100&q=80',
  },
];

export const DEFAULT_LISTING_DRAFT: CreateListingDraft = {
  shareType: 'free',
  imageUrl: LISTING_PRESET_IMAGES[0].url,
  title: '',
  description: '',
  conditionTag: 'Nướng trong ngày',
  quantity: 2,
  originalPrice: '65000',
  rescuePrice: '25000',
  pickupSlot: '18:00 – 19:30',
  pickupAddress: 'Ngũ Hành Sơn, Đà Nẵng',
  pickupNotes: 'Nhận tại quầy EcoSave. Mang theo túi vải cá nhân.',
  icon: 'other',
  category: 'Bánh mì',
  latitude: 16.0055,
  longitude: 108.2625,
};

export const INITIAL_LISTINGS: FoodListing[] = [
  {
    id: 'lst-1',
    title: 'Hộp Bánh Ngọt Artisan Cứu Trợ (3-4 món)',
    description: 'Croissant, bánh mì nguyên cám nướng mới sáng nay, còn nguyên tem.',
    shareType: 'discount',
    imageUrl: LISTING_PRESET_IMAGES[0].url,
    quantity: 6,
    remainingQuantity: 3,
    originalPrice: 85000,
    rescuePrice: 24000,
    pickupSlot: '18:00 – 19:30',
    pickupAddress: '48 Thảo Điền, P. Thảo Điền, TP. Thủ Đức',
    pickupNotes: 'Xuất trình mã QR tại quầy nhận nhanh EcoSave.',
    status: 'ACTIVE',
    co2PerPortionKg: 1.4,
    createdAt: 'Hôm nay, 15:10',
    requestsCount: 2,
  },
  {
    id: 'lst-2',
    title: 'Giỏ Rau Củ Đà Lạt Chia Sẻ 0đ',
    description: 'Cải bó xôi, cà chua bi nhà trồng gửi xuống dư, còn rất tươi.',
    shareType: 'free',
    imageUrl: LISTING_PRESET_IMAGES[1].url,
    quantity: 3,
    remainingQuantity: 1,
    originalPrice: 50000,
    rescuePrice: 0,
    pickupSlot: '16:30 – 18:30',
    pickupAddress: 'Sảnh B Masteri Thảo Điền, TP. Thủ Đức',
    pickupNotes: 'Nhắn trước 5 phút khi tới sảnh B.',
    status: 'PENDING_APPROVAL',
    co2PerPortionKg: 1.2,
    createdAt: 'Hôm nay, 14:20',
    requestsCount: 1,
  },
  {
    id: 'lst-3',
    title: 'Túi Mù Cuối Ngày Maison Bakery',
    description: 'Gồm 4 món bánh bất ngờ nướng trong ngày, giảm đến 65%.',
    shareType: 'surprise_bag',
    imageUrl: LISTING_PRESET_IMAGES[0].url,
    quantity: 5,
    remainingQuantity: 0,
    originalPrice: 95000,
    rescuePrice: 32000,
    pickupSlot: '19:30 – 20:30',
    pickupAddress: '48 Thảo Điền, P. Thảo Điền, TP. Thủ Đức',
    pickupNotes: 'Đã hết suất hôm nay.',
    status: 'SOLD_OUT',
    co2PerPortionKg: 1.6,
    createdAt: 'Hôm qua',
    requestsCount: 5,
  },
];

export const INITIAL_REQUESTS: PickupRequest[] = [
  {
    id: 'req-1',
    listingId: 'lst-2',
    listingTitle: 'Giỏ Rau Củ Đà Lạt Chia Sẻ 0đ',
    buyerName: 'Nguyễn Minh Quân',
    buyerRating: 4.9,
    buyerRescuedCount: 18,
    quantity: 1,
    pickupSlot: '17:00 – 17:30',
    note: 'Mình là sinh viên ở gần Masteri, có mang hộp cá nhân ạ.',
    status: 'PENDING',
    createdAt: '12 phút trước',
  },
  {
    id: 'req-2',
    listingId: 'lst-1',
    listingTitle: 'Hộp Bánh Ngọt Artisan Cứu Trợ (3-4 món)',
    buyerName: 'Trần Thảo Vy',
    buyerRating: 5.0,
    buyerRescuedCount: 32,
    quantity: 2,
    pickupSlot: '18:00 – 18:30',
    note: 'Mình ghé đúng 18:10 lấy 2 hộp nhé shop.',
    status: 'PENDING',
    createdAt: '28 phút trước',
  },
  {
    id: 'req-3',
    listingId: 'lst-1',
    listingTitle: 'Hộp Bánh Ngọt Artisan Cứu Trợ (3-4 món)',
    buyerName: 'Lê Hoàng Phúc',
    buyerRating: 4.8,
    buyerRescuedCount: 9,
    quantity: 1,
    pickupSlot: '18:30 – 19:00',
    note: 'Cảm ơn shop đã chia sẻ đồ ngon!',
    status: 'APPROVED',
    createdAt: '1 giờ trước',
  },
];

export const INITIAL_ORDERS: RescueOrder[] = [
  {
    id: 'ord-1',
    orderCode: '#ECO-8892-ORD',
    offerId: 'c-item-1',
    title: 'Hộp Bánh Ngọt Artisan Cứu Trợ',
    merchantName: 'Maison Artisan Bakery',
    pickupAddress: '48 Thảo Điền, P. Thảo Điền, TP. Thủ Đức',
    distanceLabel: '680m',
    pickupSlot: '18:00 – 18:30 Hôm nay',
    quantity: 1,
    totalPrice: 24000,
    paymentMethod: 'MOMO',
    status: 'CONFIRMED',
    qrCodeToken: 'ECO-8892-9472',
    co2SavedKg: 1.4,
    foodSavedKg: 0.8,
    moneySavedVnd: 61000,
    ecoPointsEarned: 25,
    createdAt: 'Hôm nay, 16:45',
    holdExpiresAtMs: Date.now() + 15 * 60 * 1000,
  },
  {
    id: 'ord-2',
    orderCode: '#ECO-8893-ORD',
    offerId: 'c-item-3',
    title: 'Giỏ Rau Củ Hữu Cơ Vườn Nhà 0đ',
    merchantName: 'Chị Mai Lan',
    pickupAddress: 'Sảnh B Masteri, P. Thảo Điền, TP. Thủ Đức',
    distanceLabel: '650m',
    pickupSlot: '17:00 – 17:30 Hôm nay',
    quantity: 1,
    totalPrice: 0,
    paymentMethod: 'CASH',
    status: 'PENDING',
    qrCodeToken: 'ECO-8893-1024',
    co2SavedKg: 1.2,
    foodSavedKg: 1.0,
    moneySavedVnd: 60000,
    ecoPointsEarned: 20,
    createdAt: 'Hôm nay, 15:20',
    holdExpiresAtMs: Date.now() + 20 * 60 * 1000,
  },
  {
    id: 'ord-3',
    orderCode: '#ECO-8871-ORD',
    offerId: 'c-item-2',
    title: 'Combo Bento & Sushi Giải Cứu',
    merchantName: 'Tokyo Deli Thảo Điền',
    pickupAddress: '18 Xuân Thủy, P. Thảo Điền, TP. Thủ Đức',
    distanceLabel: '1.1km',
    pickupSlot: '20:30 – 21:30 Hôm qua',
    quantity: 1,
    totalPrice: 42000,
    paymentMethod: 'ZALOPAY',
    status: 'COMPLETED',
    qrCodeToken: 'ECO-8871-5521',
    co2SavedKg: 1.9,
    foodSavedKg: 0.9,
    moneySavedVnd: 78000,
    ecoPointsEarned: 30,
    createdAt: 'Hôm qua, 20:42',
    holdExpiresAtMs: Date.now() - 3600 * 1000,
    reviewed: false,
  },
];

export const INITIAL_IMPACT: ImpactSummary = {
  mealsRescued: 38,
  foodSavedKg: 24.5,
  co2SavedKg: 42.8,
  moneySavedVnd: 850000,
  treesEquivalent: 3,
  ecoPoints: 1250,
  level: 3,
  levelTitle: 'Hiệp Sĩ Xanh Cấp 3',
  nextLevelPoints: 2000,
};

export const INITIAL_BADGES: BadgeItem[] = [
  {
    id: 'bdg-1',
    title: 'Cứu Tinh Bánh Mì',
    subtitle: 'Giải cứu 10 túi bánh thủ công',
    tier: 'Vàng hổ phách',
    iconName: 'cafe-outline',
    unlocked: true,
  },
  {
    id: 'bdg-2',
    title: 'Chiến Binh 20kg',
    subtitle: 'Cứu hơn 20kg thực phẩm sạch',
    tier: 'Ngọc lục bảo',
    iconName: 'trophy-outline',
    unlocked: true,
  },
  {
    id: 'bdg-3',
    title: 'Hàng Xóm Tốt Bụng',
    subtitle: 'Chia sẻ 5 phần quà 0đ',
    tier: 'Xanh dương',
    iconName: 'heart-outline',
    unlocked: true,
  },
  {
    id: 'bdg-4',
    title: 'Bậc Thầy Zero-Waste',
    subtitle: 'Đạt 2,000 EcoPoints tích lũy',
    tier: 'Kim cương',
    iconName: 'diamond-outline',
    unlocked: false,
  },
];

export const INITIAL_REWARDS: RewardVoucher[] = [
  {
    id: 'rw-1',
    title: 'Giảm 20.000đ Hóa Đơn F&B Xanh',
    partner: 'Maison Artisan Bakery',
    category: 'Ẩm thực xanh',
    pointsCost: 200,
    remainingCount: 42,
    description: 'Áp dụng cho mọi hóa đơn mang ly/túi cá nhân tại chi nhánh Thảo Điền.',
    voucherCode: 'ECO-MAISON-20K',
    expiryDate: '31/12/2026',
    redeemed: false,
  },
  {
    id: 'rw-2',
    title: 'Túi Vải Canvas EcoSave Limited',
    partner: 'EcoSave Official',
    category: 'Quà tặng',
    pointsCost: 450,
    remainingCount: 18,
    description: 'Túi vải cotton tái chế chịu lực 10kg dùng khi đi nhận đồ giải cứu.',
    voucherCode: 'ECO-TOTE-2026',
    expiryDate: '31/12/2026',
    redeemed: false,
  },
  {
    id: 'rw-3',
    title: 'Quyên Góp 1 Bữa Ăn Cộng Đồng',
    partner: 'Quỹ Bữa Cơm Xanh',
    category: 'Cộng đồng',
    pointsCost: 300,
    remainingCount: 99,
    description: 'EcoSave thay bạn trao gửi 1 suất cơm dinh dưỡng tới người cần.',
    voucherCode: 'ECO-SHARE-MEAL',
    expiryDate: '31/12/2026',
    redeemed: false,
  },
  {
    id: 'rw-4',
    title: 'Miễn Phí 1 Ly Trà Thảo Mộc',
    partner: 'Tokyo Deli Thảo Điền',
    category: 'Ẩm thực xanh',
    pointsCost: 250,
    remainingCount: 25,
    description: 'Đổi trực tiếp khi đến nhận đơn giải cứu tại cửa hàng.',
    voucherCode: 'ECO-TEA-FREE',
    expiryDate: '31/12/2026',
    redeemed: false,
  },
];

export const INITIAL_POINT_HISTORY: PointTransaction[] = [
  {
    id: 'pt-1',
    title: 'Hoàn tất nhận Combo Bento & Sushi',
    pointsDelta: 30,
    dateLabel: 'Hôm qua',
  },
  {
    id: 'pt-2',
    title: 'Hoàn 5% EcoPoints thanh toán MoMo',
    pointsDelta: 15,
    dateLabel: '2 ngày trước',
  },
  {
    id: 'pt-3',
    title: 'Chia sẻ Giỏ Rau Củ 0đ cộng đồng',
    pointsDelta: 50,
    dateLabel: '4 ngày trước',
  },
  {
    id: 'pt-4',
    title: 'Đổi Voucher F&B đối tác xanh',
    pointsDelta: -200,
    dateLabel: '1 tuần trước',
  },
];

export const INITIAL_MERCHANT: MerchantDashboardState = {
  storeName: 'Maison Artisan Bakery',
  branchName: 'Chi nhánh Thảo Điền (Chính)',
  address: '48 Thảo Điền, P. Thảo Điền, TP. Thủ Đức',
  rating: 4.9,
  reviewCount: 428,
  tierLabel: 'Đối tác Kim Cương',
  isOpen: true,
  surpriseBagEnabled: true,
  rescueWindow: '17:30 – 21:00',
  weeklyRevenueVnd: 2450000,
  activeListingsCount: 4,
  pendingOrdersCount: 2,
};

export const INITIAL_SETTINGS: UserSettingsState = {
  fullName: 'Nguyễn Minh Anh',
  email: 'demo@ecosave.vn',
  phone: '0909 123 456',
  areaLabel: 'P. Thảo Điền, TP. Thủ Đức',
  expiryReminderEnabled: true,
  expiryReminderTime: '08:00',
  flashSaleAlerts: true,
  biometricLock: false,
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  MOMO: 'Ví MoMo',
  CASH: 'Tiền mặt khi nhận hàng',
  ZALOPAY: 'Ví điện tử ZaloPay',
  ECOPOINTS: 'Điểm xanh EcoPoints',
};

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: 'Chờ duyệt',
  CONFIRMED: 'Sẵn sàng nhận',
  COMPLETED: 'Hoàn tất',
  CANCELLED: 'Đã hủy',
};
