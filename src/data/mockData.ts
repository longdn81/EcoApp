export interface OfferDetail {
  id: string;
  title: string;
  storeName: string;
  storeAddress: string;
  distanceKm: number;
  originalPrice: number;
  rescuePrice: number;
  discountPercent: number;
  category: 'free' | 'discount' | 'mystery';
  pickupSlots: string[];
  rating: number;
  reviewCount: number;
  co2SavedKg: number;
  description: string;
  remainingCount: number;
}

export const MOCK_OFFERS: OfferDetail[] = [
  {
    id: '1',
    title: 'Combo Bánh Mì & Cà Phê Cuối Ngày',
    storeName: 'Tiệm Bánh Xanh Eco',
    storeAddress: '123 Nguyễn Huệ, Quận 1, TP.HCM',
    distanceKm: 0.8,
    originalPrice: 65000,
    rescuePrice: 29000,
    discountPercent: 55,
    category: 'discount',
    pickupSlots: ['17:30 - 18:30', '18:30 - 19:30', '19:30 - 20:30'],
    rating: 4.8,
    reviewCount: 128,
    co2SavedKg: 1.5,
    description: 'Bánh mì nguyên cám nướng trong ngày kèm cà phê sữa đá.',
    remainingCount: 5,
  },
  {
    id: '2',
    title: 'Rau Củ Hữu Cơ Chia Sẻ 0đ',
    storeName: 'Nông Trại Sạch Đà Lạt',
    storeAddress: '45 Lê Lợi, Quận 3, TP.HCM',
    distanceKm: 1.4,
    originalPrice: 40000,
    rescuePrice: 0,
    discountPercent: 100,
    category: 'free',
    pickupSlots: ['16:00 - 17:00', '17:00 - 18:00'],
    rating: 4.9,
    reviewCount: 84,
    co2SavedKg: 1.2,
    description: 'Cải xanh, cà chua bi và xà lách thu hoạch sáng nay.',
    remainingCount: 3,
  },
  {
    id: '3',
    title: 'Túi Mù Ngọt Ngào (3-4 Món Bánh)',
    storeName: 'La Petite Boulangerie',
    storeAddress: '22 Hai Bà Trưng, Quận 1, TP.HCM',
    distanceKm: 2.1,
    originalPrice: 120000,
    rescuePrice: 49000,
    discountPercent: 59,
    category: 'mystery',
    pickupSlots: ['19:00 - 20:00', '20:00 - 21:00'],
    rating: 4.7,
    reviewCount: 215,
    co2SavedKg: 2.3,
    description: 'Túi bất ngờ gồm croissant, tart trái cây và bánh mì bơ tỏi.',
    remainingCount: 4,
  },
  {
    id: '4',
    title: 'Suất Cơm Văn Phòng Thực Dưỡng',
    storeName: 'Bếp Xanh An Lành',
    storeAddress: '77 Võ Văn Tần, Quận 3, TP.HCM',
    distanceKm: 1.9,
    originalPrice: 55000,
    rescuePrice: 25000,
    discountPercent: 55,
    category: 'discount',
    pickupSlots: ['13:30 - 14:30', '18:00 - 19:00'],
    rating: 4.6,
    reviewCount: 96,
    co2SavedKg: 1.1,
    description: 'Cơm gạo lứt, đậu hũ sốt nấm và rau luộc thập cẩm.',
    remainingCount: 6,
  },
];

export interface OrderItem {
  id: string;
  title: string;
  storeName: string;
  storeAddress: string;
  pickupSlot: string;
  status: 'pending' | 'ready' | 'completed';
  totalPrice: number;
  co2SavedKg: number;
  qrCode: string;
  createdAt: string;
  rating?: number;
}

export const MOCK_ORDERS: OrderItem[] = [
  {
    id: 'ord-1',
    title: 'Combo Bánh Mì & Cà Phê Cuối Ngày',
    storeName: 'Tiệm Bánh Xanh Eco',
    storeAddress: '123 Nguyễn Huệ, Quận 1, TP.HCM',
    pickupSlot: '18:30 - 19:30',
    status: 'ready',
    totalPrice: 29000,
    co2SavedKg: 1.5,
    qrCode: 'ECOSAVE-ORD-001',
    createdAt: 'Hôm nay, 15:20',
  },
  {
    id: 'ord-2',
    title: 'Rau Củ Hữu Cơ Chia Sẻ 0đ',
    storeName: 'Nông Trại Sạch Đà Lạt',
    storeAddress: '45 Lê Lợi, Quận 3, TP.HCM',
    pickupSlot: '17:00 - 18:00',
    status: 'pending',
    totalPrice: 0,
    co2SavedKg: 1.2,
    qrCode: 'ECOSAVE-ORD-002',
    createdAt: 'Hôm nay, 14:05',
  },
  {
    id: 'ord-3',
    title: 'Túi Mù Ngọt Ngào (3-4 Món Bánh)',
    storeName: 'La Petite Boulangerie',
    storeAddress: '22 Hai Bà Trưng, Quận 1, TP.HCM',
    pickupSlot: '19:00 - 20:00',
    status: 'completed',
    totalPrice: 49000,
    co2SavedKg: 2.3,
    qrCode: 'ECOSAVE-ORD-003',
    createdAt: 'Hôm qua, 19:15',
    rating: 5,
  },
  {
    id: 'ord-4',
    title: 'Suất Cơm Văn Phòng Thực Dưỡng',
    storeName: 'Bếp Xanh An Lành',
    storeAddress: '77 Võ Văn Tần, Quận 3, TP.HCM',
    pickupSlot: '13:30 - 14:30',
    status: 'completed',
    totalPrice: 25000,
    co2SavedKg: 1.1,
    qrCode: 'ECOSAVE-ORD-004',
    createdAt: '12/12/2026',
    rating: 4,
  },
];

export interface MyPostItem {
  id: string;
  title: string;
  shareType: 'free' | 'discount' | 'mystery';
  price: number;
  quantity: number;
  pickupSlot: string;
  status: 'active' | 'paused' | 'completed';
  requestsCount: number;
}

export const MOCK_MY_POSTS: MyPostItem[] = [
  {
    id: 'post-1',
    title: '2kg Táo Fuji dư từ tiệc công ty',
    shareType: 'free',
    price: 0,
    quantity: 2,
    pickupSlot: '17:00 - 19:00',
    status: 'active',
    requestsCount: 4,
  },
  {
    id: 'post-2',
    title: 'Bánh bông lan trứng muối nhà làm',
    shareType: 'discount',
    price: 35000,
    quantity: 3,
    pickupSlot: '18:00 - 20:00',
    status: 'paused',
    requestsCount: 1,
  },
  {
    id: 'post-3',
    title: 'Túi rau củ sạch vườn nhà',
    shareType: 'mystery',
    price: 15000,
    quantity: 1,
    pickupSlot: '16:00 - 17:30',
    status: 'completed',
    requestsCount: 2,
  },
];

export interface EcoStats {
  co2SavedKg: number;
  foodSavedKg: number;
  moneySavedVnd: number;
  ecoPoints: number;
  streakDays: number;
  rankTitle: string;
}

export const MOCK_ECO_STATS: EcoStats = {
  co2SavedKg: 45.2,
  foodSavedKg: 18.6,
  moneySavedVnd: 1250000,
  ecoPoints: 1250,
  streakDays: 14,
  rankTitle: 'Đại Sứ Xanh',
};

export interface EcoBadge {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  iconName: string;
}

export const MOCK_BADGES: EcoBadge[] = [
  {
    id: 'badge-1',
    title: 'Người Khởi Đầu',
    description: 'Giải cứu đơn hàng đầu tiên',
    unlocked: true,
    iconName: 'leaf-outline',
  },
  {
    id: 'badge-2',
    title: 'Chiến Binh 10kg',
    description: 'Tiết kiệm 10kg thực phẩm',
    unlocked: true,
    iconName: 'trophy-outline',
  },
  {
    id: 'badge-3',
    title: 'Hàng Xóm Tốt Bụng',
    description: 'Chia sẻ 5 món ăn 0đ',
    unlocked: true,
    iconName: 'heart-outline',
  },
  {
    id: 'badge-4',
    title: 'Bậc Thầy Zero-Waste',
    description: 'Chuỗi 30 ngày không lãng phí',
    unlocked: false,
    iconName: 'star-outline',
  },
];

export interface RewardItem {
  id: string;
  title: string;
  partner: string;
  pointsCost: number;
  description: string;
}

export const MOCK_REWARDS: RewardItem[] = [
  {
    id: 'rew-1',
    title: 'Voucher giảm 20.000đ',
    partner: 'Tiệm Bánh Xanh Eco',
    pointsCost: 300,
    description: 'Áp dụng cho đơn giải cứu từ 40.000đ.',
  },
  {
    id: 'rew-2',
    title: 'Túi vải Canvas EcoSave',
    partner: 'EcoSave Official',
    pointsCost: 600,
    description: 'Túi vải tái sử dụng khi đi nhận đồ.',
  },
  {
    id: 'rew-3',
    title: '1 Ly Trà Thảo Mộc Miễn Phí',
    partner: 'Bếp Xanh An Lành',
    pointsCost: 450,
    description: 'Đổi trực tiếp tại cửa hàng đối tác.',
  },
  {
    id: 'rew-4',
    title: 'Quyên góp 1 bữa ăn cộng đồng',
    partner: 'Quỹ Bữa Cơm Xanh',
    pointsCost: 500,
    description: 'EcoSave thay bạn gửi 1 suất ăn tới người cần.',
  },
];

export interface PointHistoryItem {
  id: string;
  title: string;
  pointsDelta: number;
  date: string;
}

export const MOCK_POINT_HISTORY: PointHistoryItem[] = [
  {
    id: 'ph-1',
    title: 'Giải cứu Túi Mù Ngọt Ngào',
    pointsDelta: 120,
    date: 'Hôm qua',
  },
  {
    id: 'ph-2',
    title: 'Chia sẻ 2kg Táo Fuji',
    pointsDelta: 150,
    date: '12/12/2026',
  },
  {
    id: 'ph-3',
    title: 'Đổi Voucher giảm 20.000đ',
    pointsDelta: -300,
    date: '10/12/2026',
  },
  {
    id: 'ph-4',
    title: 'Hoàn thành chuỗi 14 ngày xanh',
    pointsDelta: 200,
    date: '09/12/2026',
  },
];
