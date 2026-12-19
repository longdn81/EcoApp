export type MarketplaceOfferType =
  | 'surprise_bag'
  | 'flash_sale'
  | 'community_free';

export type DietOption =
  | 'Chay'
  | 'Thuần chay'
  | 'Halal'
  | 'Không Gluten'
  | 'Không Lactose';

export type CategoryOption =
  | 'Bánh mì'
  | 'Bánh ngọt'
  | 'Đồ chay'
  | 'Cơm & Món mặn'
  | 'Rau củ'
  | 'Thực phẩm khô'
  | 'Đồ uống';

export type SegmentType =
  | 'nearby'
  | 'free'
  | 'markdown'
  | 'surprise'
  | 'personalized'
  | 'wishlist'
  | 'recent';

export type SortOption = 'nearest' | 'discount' | 'price_asc' | 'rating';

export interface FilterState {
  distanceKm: number;
  categories: string[];
  diets: string[];
  onlyAvailable: boolean;
  sortBy: SortOption;
}

export interface PickupSlot {
  id: string;
  label: string;
  remaining: number;
}

export interface MerchantReview {
  id: string;
  authorName: string;
  rating: number;
  dateLabel: string;
  comment: string;
  tags: string[];
}

export interface MerchantProfile {
  id: string;
  name: string;
  categoryLabel: string;
  verified: boolean;
  rating: number;
  reviewCount: number;
  rescuedCountLabel: string;
  distanceMeters: number;
  address: string;
  district: string;
  openStatus: string;
  rescueWindow: string;
  philosophy: string;
  co2SavedKgTotal: number;
  coverImageUrl: string;
  pickupNote: string;
  reviews: MerchantReview[];
}

export interface MarketplaceItem {
  id: string;
  merchantId: string;
  title: string;
  merchantName: string;
  type: MarketplaceOfferType;
  originalPrice: number;
  discountedPrice: number;
  discountPercent: number;
  remainingStock: number;
  totalStock: number;
  distanceMeters: number;
  imageUrl: string;
  galleryUrls: string[];
  latitude: number;
  longitude: number;
  category: CategoryOption;
  diets: DietOption[];
  pickupSlots: PickupSlot[];
  pickupAddress: string;
  pickupNotes: string;
  co2SavedKg: number;
  rating: number;
  reviewCount: number;
  description: string;
  estimatedContents?: string;
  aiReason?: string;
  postedAgo?: string;
  giverBadge?: string;
  expiryHint?: string;
  originNote?: string;
}

export interface RescueNotification {
  id: string;
  title: string;
  message: string;
  timeAgo: string;
  type: 'flash_sale' | 'community_free' | 'surprise_bag' | 'wishlist';
  targetOfferId: string;
  read: boolean;
}

export const DEFAULT_FILTERS: FilterState = {
  distanceKm: 5,
  categories: [],
  diets: [],
  onlyAvailable: false,
  sortBy: 'nearest',
};

export const CATEGORY_OPTIONS: CategoryOption[] = [
  'Bánh mì',
  'Bánh ngọt',
  'Đồ chay',
  'Cơm & Món mặn',
  'Rau củ',
  'Thực phẩm khô',
  'Đồ uống',
];

export const DIET_OPTIONS: DietOption[] = [
  'Chay',
  'Thuần chay',
  'Halal',
  'Không Gluten',
  'Không Lactose',
];

export const HOT_KEYWORDS: string[] = [
  'Bánh mì',
  'Túi mù',
  'Suất ăn 0đ',
  'Đồ chay',
  'Rau củ sạch',
  'Bánh ngọt',
  'Giảm 60%',
];

export const MOCK_MERCHANTS: MerchantProfile[] = [
  {
    id: 'mer-1',
    name: 'Maison Artisan Bakery',
    categoryLabel: 'Tiệm bánh mì & Bánh ngọt thủ công',
    verified: true,
    rating: 4.9,
    reviewCount: 142,
    rescuedCountLabel: '1.2k+',
    distanceMeters: 680,
    address: '42 Quốc Hương, P. Thảo Điền, TP. Thủ Đức',
    district: 'Thảo Điền, TP. Thủ Đức',
    openStatus: 'Đang mở cửa',
    rescueWindow: '18:30 – 20:30',
    philosophy:
      'Mỗi ổ bánh nướng trong ngày đều xứng đáng được thưởng thức trọn vẹn thay vì bị bỏ phí vào cuối buổi.',
    co2SavedKgTotal: 1680,
    coverImageUrl:
      'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1100&q=80',
    pickupNote:
      'Nhận tại quầy nhanh EcoSave gần cửa chính. Vui lòng mang theo túi vải cá nhân để nhận thêm +10 EcoPoints.',
    reviews: [
      {
        id: 'rev-1',
        authorName: 'Minh Anh',
        rating: 5,
        dateLabel: '2 ngày trước',
        comment:
          'Bánh croissant và sourdough còn rất thơm giòn, nhân viên giao nhận cực kỳ thân thiện.',
        tags: ['Bánh tươi ngon', 'Nhận nhanh'],
      },
      {
        id: 'rev-2',
        authorName: 'Quốc Bảo',
        rating: 5,
        dateLabel: '5 ngày trước',
        comment:
          'Túi mù 32k mà được hẳn 4 món bánh lớn, đóng gói giấy sạch sẽ, rất đáng trải nghiệm.',
        tags: ['Đáng tiền', 'Thân thiện môi trường'],
      },
      {
        id: 'rev-3',
        authorName: 'Thu Hà',
        rating: 4,
        dateLabel: '1 tuần trước',
        comment:
          'Ngon và rẻ, cuối tuần hơi đông khách nên chờ khoảng 3 phút ở quầy.',
        tags: ['Chất lượng tốt'],
      },
    ],
  },
  {
    id: 'mer-2',
    name: 'Tokyo Deli Thảo Điền',
    categoryLabel: 'Cơm hộp & Sushi tươi trong ngày',
    verified: true,
    rating: 4.8,
    reviewCount: 98,
    rescuedCountLabel: '840+',
    distanceMeters: 1150,
    address: '18 Xuân Thủy, P. Thảo Điền, TP. Thủ Đức',
    district: 'Thảo Điền, TP. Thủ Đức',
    openStatus: 'Đang mở cửa',
    rescueWindow: '13:30 – 14:30 & 20:30 – 21:30',
    philosophy:
      'Cam kết thực phẩm chuẩn tươi mới trong ngày, giảm thiểu tối đa lượng cơm và sushi dư sau khung giờ cao điểm.',
    co2SavedKgTotal: 1120,
    coverImageUrl:
      'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=1100&q=80',
    pickupNote:
      'Báo mã đơn EcoSave cho lễ tân tầng trệt. Hộp đã đóng sẵn kèm đũa tre.',
    reviews: [
      {
        id: 'rev-4',
        authorName: 'Hoàng Nam',
        rating: 5,
        dateLabel: 'Hôm qua',
        comment: 'Set cơm cá hồi giảm 60% nhưng chất lượng y hệt ăn tại quán.',
        tags: ['Tươi ngon', 'Đóng gói kỹ'],
      },
      {
        id: 'rev-5',
        authorName: 'Lan Phương',
        rating: 4,
        dateLabel: '4 ngày trước',
        comment: 'Khung giờ trưa rất tiện cho dân văn phòng quanh Thảo Điền.',
        tags: ['Tiện lợi'],
      },
    ],
  },
  {
    id: 'mer-3',
    name: 'Chị Mai Lan — Cộng Đồng Xanh',
    categoryLabel: 'Thành viên chia sẻ 0đ xác thực',
    verified: true,
    rating: 5.0,
    reviewCount: 24,
    rescuedCountLabel: '24 lượt',
    distanceMeters: 650,
    address: 'Sảnh B Chung cư Masteri, P. Thảo Điền, TP. Thủ Đức',
    district: 'Thảo Điền, TP. Thủ Đức',
    openStatus: 'Nhận trong hôm nay',
    rescueWindow: '16:30 – 19:00',
    philosophy:
      'Chia sẻ thực phẩm dư sạch sẽ từ gia đình đến hàng xóm cần, cùng nhau sống xanh không lãng phí.',
    co2SavedKgTotal: 42,
    coverImageUrl:
      'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1100&q=80',
    pickupNote:
      'Gọi trước 5 phút khi tới sảnh B. Mình gửi sẵn ở quầy lễ tân có ghi tên người nhận.',
    reviews: [
      {
        id: 'rev-6',
        authorName: 'Ngọc Trâm',
        rating: 5,
        dateLabel: '3 ngày trước',
        comment: 'Rau củ vườn nhà rất tươi và sạch, chị Mai Lan cực kỳ nhiệt tình!',
        tags: ['Nhiệt tình', 'Thực phẩm sạch'],
      },
    ],
  },
  {
    id: 'mer-4',
    name: 'Nông Trại Xanh Organic Mart',
    categoryLabel: 'Rau củ hữu cơ & Thực phẩm thuần chay',
    verified: true,
    rating: 4.7,
    reviewCount: 76,
    rescuedCountLabel: '530+',
    distanceMeters: 2400,
    address: '89 Ngô Quang Huy, P. Thảo Điền, TP. Thủ Đức',
    district: 'Thảo Điền, TP. Thủ Đức',
    openStatus: 'Đang mở cửa',
    rescueWindow: '17:00 – 20:00',
    philosophy:
      'Giải cứu nông sản hữu cơ ngoại hình chưa hoàn hảo nhưng giữ trọn 100% dinh dưỡng.',
    co2SavedKgTotal: 890,
    coverImageUrl:
      'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1100&q=80',
    pickupNote:
      'Lấy trực tiếp tại kệ Xanh EcoSave ngay bên phải cửa ra vào.',
    reviews: [
      {
        id: 'rev-7',
        authorName: 'Đức Thịnh',
        rating: 5,
        dateLabel: '1 tuần trước',
        comment: 'Giỏ rau củ 2kg giá giảm 65% siêu hời, nấu được cả tuần.',
        tags: ['Rau tươi', 'Giá hời'],
      },
    ],
  },
];

export const MOCK_MARKETPLACE_ITEMS: MarketplaceItem[] = [
  {
    id: 'c-item-1',
    merchantId: 'mer-1',
    title: 'Túi Mù Bánh Mì & Pastry Thủ Công',
    merchantName: 'Maison Artisan Bakery',
    type: 'surprise_bag',
    originalPrice: 85000,
    discountedPrice: 32000,
    discountPercent: 62,
    remainingStock: 3,
    totalStock: 10,
    distanceMeters: 680,
    imageUrl:
      'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1100&q=80',
    galleryUrls: [
      'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1100&q=80',
      'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=1100&q=80',
      'https://images.unsplash.com/photo-1530610476181-d83430b64dcd?auto=format&fit=crop&w=1100&q=80',
    ],
    latitude: 10.8038,
    longitude: 106.7314,
    category: 'Bánh mì',
    diets: ['Chay'],
    pickupSlots: [
      { id: 'slot-1a', label: '18:30 – 19:30', remaining: 2 },
      { id: 'slot-1b', label: '19:30 – 20:30', remaining: 1 },
    ],
    pickupAddress: '42 Quốc Hương, P. Thảo Điền, TP. Thủ Đức',
    pickupNotes:
      'Nhận trực tiếp tại quầy EcoSave. Mang theo túi vải để giảm túi giấy.',
    co2SavedKg: 1.4,
    rating: 4.9,
    reviewCount: 142,
    description:
      'Túi bất ngờ gồm 3–5 món bánh nướng tươi trong ngày: croissant bơ Pháp, bánh mì nguyên cám hoặc tart trái cây.',
    estimatedContents: '3–5 món bánh tươi (Croissant, Sourdough, Tart)',
    aiReason: 'Phù hợp khẩu vị bánh mì & cách bạn chỉ 680m',
  },
  {
    id: 'c-item-2',
    merchantId: 'mer-2',
    title: 'Combo Bento & Sushi Giải Cứu Cuối Ngày',
    merchantName: 'Tokyo Deli Thảo Điền',
    type: 'flash_sale',
    originalPrice: 120000,
    discountedPrice: 42000,
    discountPercent: 65,
    remainingStock: 6,
    totalStock: 12,
    distanceMeters: 1150,
    imageUrl:
      'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=1100&q=80',
    galleryUrls: [
      'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=1100&q=80',
      'https://images.unsplash.com/photo-1553621042-f6e147245754?auto=format&fit=crop&w=1100&q=80',
    ],
    latitude: 10.8049,
    longitude: 106.7348,
    category: 'Cơm & Món mặn',
    diets: ['Không Lactose'],
    pickupSlots: [
      { id: 'slot-2a', label: '13:30 – 14:30', remaining: 3 },
      { id: 'slot-2b', label: '20:30 – 21:30', remaining: 3 },
    ],
    pickupAddress: '18 Xuân Thủy, P. Thảo Điền, TP. Thủ Đức',
    pickupNotes:
      'Nhận mang về (Takeaway) tại quầy lễ tân. Vui lòng xuất trình mã QR EcoSave.',
    co2SavedKg: 1.9,
    rating: 4.8,
    reviewCount: 98,
    description:
      'Suất cơm bento gà teriyaki kèm cuộn sushi rau củ chuẩn vị Nhật, chế biến trong ngày.',
    aiReason: 'Giảm sâu 65% đúng khung giờ ăn tối của bạn',
  },
  {
    id: 'c-item-3',
    merchantId: 'mer-3',
    title: 'Giỏ Rau Củ Hữu Cơ Vườn Nhà Chia Sẻ 0đ',
    merchantName: 'Chị Mai Lan',
    type: 'community_free',
    originalPrice: 60000,
    discountedPrice: 0,
    discountPercent: 100,
    remainingStock: 2,
    totalStock: 4,
    distanceMeters: 650,
    imageUrl:
      'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1100&q=80',
    galleryUrls: [
      'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1100&q=80',
      'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=1100&q=80',
    ],
    latitude: 10.8021,
    longitude: 106.7405,
    category: 'Rau củ',
    diets: ['Thuần chay', 'Chay', 'Không Gluten', 'Halal'],
    pickupSlots: [
      { id: 'slot-3a', label: '16:30 – 17:30', remaining: 1 },
      { id: 'slot-3b', label: '17:30 – 19:00', remaining: 1 },
    ],
    pickupAddress: 'Sảnh B Chung cư Masteri, P. Thảo Điền, TP. Thủ Đức',
    pickupNotes:
      'Liên hệ trước 5 phút khi đến sảnh B. Đã rửa sơ và bọc lá chuối sạch sẽ.',
    co2SavedKg: 1.2,
    rating: 5.0,
    reviewCount: 24,
    description:
      'Cải xanh, cà chua bi, dưa leo baby nhà trồng ở Đà Lạt gửi xuống nhiều quá ăn không hết nên tặng hàng xóm.',
    postedAgo: 'Đăng 35 phút trước',
    giverBadge: 'Thành viên Vàng xanh',
    expiryHint: 'Khuyên dùng trong 2 ngày',
    originNote:
      'Gia đình mình mới nhận thùng rau từ quê gửi lên, dư khoảng 2kg nên chia sẻ lại cho các bạn sinh viên hoặc gia đình gần đây.',
    aiReason: 'Rau củ 0đ chỉ cách bạn 650m',
  },
  {
    id: 'c-item-4',
    merchantId: 'mer-4',
    title: 'Túi Mù Rau Củ & Trái Cây Organic 2kg',
    merchantName: 'Nông Trại Xanh Organic Mart',
    type: 'surprise_bag',
    originalPrice: 110000,
    discountedPrice: 38000,
    discountPercent: 65,
    remainingStock: 7,
    totalStock: 10,
    distanceMeters: 2400,
    imageUrl:
      'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1100&q=80',
    galleryUrls: [
      'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1100&q=80',
      'https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=1100&q=80',
    ],
    latitude: 10.8065,
    longitude: 106.7362,
    category: 'Rau củ',
    diets: ['Thuần chay', 'Chay', 'Không Gluten', 'Không Lactose', 'Halal'],
    pickupSlots: [
      { id: 'slot-4a', label: '17:00 – 18:30', remaining: 4 },
      { id: 'slot-4b', label: '18:30 – 20:00', remaining: 3 },
    ],
    pickupAddress: '89 Ngô Quang Huy, P. Thảo Điền, TP. Thủ Đức',
    pickupNotes:
      'Nhận tại kệ Xanh EcoSave gần cửa ra vào. Nhân viên hỗ trợ kiểm tra túi tại chỗ.',
    co2SavedKg: 2.3,
    rating: 4.7,
    reviewCount: 76,
    description:
      'Gồm 4–5 loại rau củ hữu cơ thu hoạch trong ngày, chuẩn VietGAP, tiết kiệm đến 65%.',
    estimatedContents: '2kg rau ăn lá, củ quả & 1 loại trái cây theo mùa',
    aiReason: 'Gợi ý theo chế độ ăn lành mạnh & Zero-Waste',
  },
  {
    id: 'c-item-5',
    merchantId: 'mer-1',
    title: 'Hộp Bánh Ngọt Cuối Ngày Giảm 55%',
    merchantName: 'Maison Artisan Bakery',
    type: 'flash_sale',
    originalPrice: 90000,
    discountedPrice: 39000,
    discountPercent: 57,
    remainingStock: 2,
    totalStock: 8,
    distanceMeters: 680,
    imageUrl:
      'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=1100&q=80',
    galleryUrls: [
      'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=1100&q=80',
      'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1100&q=80',
    ],
    latitude: 10.8038,
    longitude: 106.7314,
    category: 'Bánh ngọt',
    diets: ['Chay'],
    pickupSlots: [{ id: 'slot-5a', label: '19:00 – 20:30', remaining: 2 }],
    pickupAddress: '42 Quốc Hương, P. Thảo Điền, TP. Thủ Đức',
    pickupNotes: 'Bảo quản mát ngay khi mang về để giữ lớp kem mềm mịn.',
    co2SavedKg: 1.1,
    rating: 4.9,
    reviewCount: 142,
    description:
      'Hộp 2 lát bánh tiramisu và mousse chanh dây nướng mới sáng nay, giảm mạnh khung giờ đóng cửa.',
    aiReason: 'Sắp hết suất — chỉ còn 2 hộp cuối cùng',
  },
  {
    id: 'c-item-6',
    merchantId: 'mer-3',
    title: 'Suất Cơm Chay Dinh Dưỡng Tặng Cộng Đồng',
    merchantName: 'Bếp Chay Thiện Nguyện',
    type: 'community_free',
    originalPrice: 45000,
    discountedPrice: 0,
    discountPercent: 100,
    remainingStock: 8,
    totalStock: 15,
    distanceMeters: 1450,
    imageUrl:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1100&q=80',
    galleryUrls: [
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1100&q=80',
    ],
    latitude: 10.8012,
    longitude: 106.7335,
    category: 'Đồ chay',
    diets: ['Thuần chay', 'Chay', 'Halal', 'Không Lactose'],
    pickupSlots: [
      { id: 'slot-6a', label: '12:30 – 13:30', remaining: 4 },
      { id: 'slot-6b', label: '17:30 – 18:30', remaining: 4 },
    ],
    pickupAddress: '120 Trần Não, P. An Khánh, TP. Thủ Đức',
    pickupNotes: 'Khuyến khích mang theo hộp đựng cá nhân khi tới nhận suất ăn.',
    co2SavedKg: 1.6,
    rating: 4.9,
    reviewCount: 61,
    description:
      'Cơm gạo lứt, đậu hũ kho nấm đông cô và canh rau củ nóng hổi nấu sạch trong ngày.',
    postedAgo: 'Đăng 1 giờ trước',
    giverBadge: 'Bếp Cộng Đồng Xác Thực',
    expiryHint: 'Dùng ngon nhất trong 4 giờ',
    originNote:
      'Bếp nấu dư 15 suất chay sau chương trình thiện nguyện trưa nay, tặng miễn phí cho mọi người.',
    aiReason: 'Thuần chay 0đ, phù hợp lọc chế độ ăn sạch',
  },
  {
    id: 'c-item-7',
    merchantId: 'mer-2',
    title: 'Set Trà Matcha & Bánh Dorayaki (Đã Hết Suất)',
    merchantName: 'Tokyo Deli Thảo Điền',
    type: 'flash_sale',
    originalPrice: 75000,
    discountedPrice: 22000,
    discountPercent: 70,
    remainingStock: 0,
    totalStock: 6,
    distanceMeters: 1150,
    imageUrl:
      'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=1100&q=80',
    galleryUrls: [
      'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=1100&q=80',
    ],
    latitude: 10.8049,
    longitude: 106.7348,
    category: 'Đồ uống',
    diets: ['Chay'],
    pickupSlots: [{ id: 'slot-7a', label: '19:30 – 20:30', remaining: 0 }],
    pickupAddress: '18 Xuân Thủy, P. Thảo Điền, TP. Thủ Đức',
    pickupNotes: 'Đã hết suất hôm nay. Theo dõi quán để nhận thông báo ngày mai.',
    co2SavedKg: 0.9,
    rating: 4.8,
    reviewCount: 98,
    description:
      'Combo trà xanh Uji nguyên chất kèm 2 bánh dorayaki nhân đậu đỏ giảm 70% cuối ngày.',
  },
];

export const MOCK_RESCUE_NOTIFICATIONS: RescueNotification[] = [
  {
    id: 'noti-1',
    title: 'Flash Sale -65% vừa mở gần bạn!',
    message:
      'Tokyo Deli Thảo Điền vừa đăng 6 suất Bento & Sushi giảm 65% (chỉ 42.000đ).',
    timeAgo: '5 phút trước',
    type: 'flash_sale',
    targetOfferId: 'c-item-2',
    read: false,
  },
  {
    id: 'noti-2',
    title: 'Rau củ hữu cơ 0đ cách bạn 650m',
    message:
      'Chị Mai Lan vừa chia sẻ 2 giỏ rau củ Đà Lạt sạch tại Masteri Thảo Điền.',
    timeAgo: '35 phút trước',
    type: 'community_free',
    targetOfferId: 'c-item-3',
    read: false,
  },
  {
    id: 'noti-3',
    title: 'Túi Mù yêu thích sắp hết suất',
    message:
      'Túi Mù Bánh Mì & Pastry tại Maison Artisan Bakery chỉ còn 3 túi cuối!',
    timeAgo: '1 giờ trước',
    type: 'wishlist',
    targetOfferId: 'c-item-1',
    read: true,
  },
  {
    id: 'noti-4',
    title: 'Gợi ý Túi Mù Organic mới',
    message:
      'Nông Trại Xanh Organic Mart vừa lên kệ 7 túi rau củ 2kg giá chỉ 38.000đ.',
    timeAgo: '2 giờ trước',
    type: 'surprise_bag',
    targetOfferId: 'c-item-4',
    read: true,
  },
];

export const formatVnd = (value: number): string => {
  if (value === 0) return '0đ';
  return `${value.toLocaleString('vi-VN')}đ`;
};

export const formatDistance = (meters: number): string => {
  if (meters < 1000) return `${meters}m`;
  return `${(meters / 1000).toFixed(1)}km`;
};
