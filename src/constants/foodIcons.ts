export type FoodIconKey =
  | 'fish'
  | 'chicken'
  | 'meat'
  | 'egg'
  | 'vegetable'
  | 'fruit'
  | 'milk'
  | 'bread'
  | 'drink'
  | 'spice'
  | 'other';

export interface FoodIconOption {
  key: FoodIconKey;
  emoji: string;
  label: string;
  defaultCategory: string;
  ionicon: string;
  keywords: string[];
}

export const FOOD_ICONS: readonly FoodIconOption[] = [
  {
    key: 'fish',
    emoji: '🐟',
    label: 'Cá & Hải sản',
    defaultCategory: 'Thịt & Cá',
    ionicon: 'fish-outline',
    keywords: ['ca', 'salmon', 'tuna', 'tom', 'muc', 'cua', 'ngheu', 'so', 'hai san', 'fish', 'shrimp', 'seafood'],
  },
  {
    key: 'chicken',
    emoji: '🍗',
    label: 'Gà & Gia cầm',
    defaultCategory: 'Thịt & Cá',
    ionicon: 'restaurant-outline',
    keywords: ['ga', 'uc ga', 'dui ga', 'canh ga', 'vit', 'gia cam', 'chicken', 'poultry', 'duck'],
  },
  {
    key: 'meat',
    emoji: '🥩',
    label: 'Thịt',
    defaultCategory: 'Thịt & Cá',
    ionicon: 'restaurant-outline',
    keywords: ['thit', 'bo', 'heo', 'lon', 'xuc xich', 'jambon', 'ba roi', 'suon', 'beef', 'pork', 'meat', 'ham', 'sausage'],
  },
  {
    key: 'egg',
    emoji: '🥚',
    label: 'Trứng',
    defaultCategory: 'Sữa & Trứng',
    ionicon: 'egg-outline',
    keywords: ['trung', 'hot vit', 'trung ga', 'trung cut', 'egg'],
  },
  {
    key: 'vegetable',
    emoji: '🥬',
    label: 'Rau củ',
    defaultCategory: 'Rau củ',
    ionicon: 'leaf-outline',
    keywords: ['rau', 'cai', 'ca chua', 'ca rot', 'hanh', 'toi', 'ot', 'bi', 'khoai', 'nam', 'dua leo', 'bap cai', 'su hao', 'xa lach', 'vegetable', 'salad', 'spinach', 'broccoli', 'carrot', 'tomato'],
  },
  {
    key: 'fruit',
    emoji: '🍎',
    label: 'Trái cây',
    defaultCategory: 'Trái cây',
    ionicon: 'nutrition-outline',
    keywords: ['tao', 'chuoi', 'cam', 'chanh', 'nho', 'dau', 'xoai', 'buoi', 'dua', 'le', 'oi', 'trai cay', 'hoa qua', 'fruit', 'apple', 'banana', 'orange', 'mango', 'berry'],
  },
  {
    key: 'milk',
    emoji: '🥛',
    label: 'Sữa & Bơ',
    defaultCategory: 'Sữa & Trứng',
    ionicon: 'cafe-outline',
    keywords: ['sua', 'sua tuoi', 'sua chua', 'pho mai', 'bo', 'kem', 'yogurt', 'cheese', 'milk', 'butter', 'dairy'],
  },
  {
    key: 'bread',
    emoji: '🍞',
    label: 'Bánh & Tinh bột',
    defaultCategory: 'Đồ khô',
    ionicon: 'fast-food-outline',
    keywords: ['banh mi', 'banh', 'mi', 'bun', 'pho', 'gao', 'com', 'yen mach', 'bot', 'pasta', 'bread', 'rice', 'noodle', 'oat', 'cereal'],
  },
  {
    key: 'drink',
    emoji: '🧃',
    label: 'Đồ uống',
    defaultCategory: 'Đồ uống',
    ionicon: 'wine-outline',
    keywords: ['nuoc', 'tra', 'ca phe', 'soda', 'bia', 'nuoc ep', 'sinh to', 'juice', 'coffee', 'tea', 'drink', 'beverage', 'coca', 'pepsi'],
  },
  {
    key: 'spice',
    emoji: '🧂',
    label: 'Gia vị',
    defaultCategory: 'Gia vị',
    ionicon: 'flask-outline',
    keywords: ['muoi', 'duong', 'tieu', 'tuong', 'nuoc mam', 'dau an', 'giam', 'sot', 'gia vi', 'sauce', 'spice', 'oil', 'salt', 'sugar', 'pepper'],
  },
  {
    key: 'other',
    emoji: '🍱',
    label: 'Khác',
    defaultCategory: 'Khác',
    ionicon: 'nutrition-outline',
    keywords: [],
  },
] as const;

const FOOD_ICON_MAP = new Map<FoodIconKey, FoodIconOption>(
  FOOD_ICONS.map((opt) => [opt.key, opt])
);

const LEGACY_IONICON_MAP: Record<string, FoodIconKey> = {
  'fish-outline': 'fish',
  'egg-outline': 'egg',
  'leaf-outline': 'vegetable',
  'cafe-outline': 'milk',
  'restaurant-outline': 'meat',
  'nutrition-outline': 'other',
  'fast-food-outline': 'bread',
  'wine-outline': 'drink',
  'flask-outline': 'spice',
};

function normalizeVi(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

export function suggestFoodIconKey(name: string): FoodIconKey {
  const norm = normalizeVi(name);
  if (!norm) return 'other';

  const words = norm.split(/\s+/);
  for (const opt of FOOD_ICONS) {
    if (opt.key === 'other') continue;
    for (const kw of opt.keywords) {
      if (kw.includes(' ')) {
        if (norm.includes(kw)) return opt.key;
      } else if (words.includes(kw) || norm === kw) {
        return opt.key;
      }
    }
  }

  for (const opt of FOOD_ICONS) {
    if (opt.key === 'other') continue;
    for (const kw of opt.keywords) {
      if (kw.length >= 3 && norm.includes(kw)) {
        return opt.key;
      }
    }
  }

  return 'other';
}

export function resolveFoodIcon(
  icon?: string | null,
  iconName?: string | null,
  name?: string | null
): FoodIconOption {
  if (icon) {
    const key = icon.trim().toLowerCase() as FoodIconKey;
    const direct = FOOD_ICON_MAP.get(key);
    if (direct) return direct;
  }

  if (name) {
    const suggested = suggestFoodIconKey(name);
    if (suggested !== 'other') {
      const fromName = FOOD_ICON_MAP.get(suggested);
      if (fromName) return fromName;
    }
  }

  if (iconName) {
    const mappedKey = LEGACY_IONICON_MAP[iconName.trim()];
    if (mappedKey) {
      const fromLegacy = FOOD_ICON_MAP.get(mappedKey);
      if (fromLegacy) return fromLegacy;
    }
  }

  return FOOD_ICON_MAP.get('other')!;
}

export function mapStorageZoneFromAi(zone?: string): 'fridge' | 'freezer' | 'pantry' {
  const upper = (zone ?? '').trim().toUpperCase();
  if (upper === 'FREEZER') return 'freezer';
  if (upper === 'PANTRY') return 'pantry';
  return 'fridge';
}
