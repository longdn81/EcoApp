import { create } from 'zustand';

export type PantryZone = 'fridge' | 'freezer' | 'pantry';

export interface PantryItem {
  id: string;
  name: string;
  category: string;
  zone: PantryZone;
  quantity: number;
  unit: string;
  expiryDays: number;
  freshnessPercent: number;
  iconName: string;
}

const initialItems: PantryItem[] = [
  {
    id: 'p-1',
    name: 'Sữa tươi thanh trùng',
    category: 'Sữa & Trứng',
    zone: 'fridge',
    quantity: 1,
    unit: 'L',
    expiryDays: 2,
    freshnessPercent: 45,
    iconName: 'cafe-outline',
  },
  {
    id: 'p-2',
    name: 'Ức gà phi lê',
    category: 'Thịt & Cá',
    zone: 'freezer',
    quantity: 500,
    unit: 'g',
    expiryDays: 14,
    freshnessPercent: 92,
    iconName: 'restaurant-outline',
  },
  {
    id: 'p-3',
    name: 'Cải bó xôi hữu cơ',
    category: 'Rau củ',
    zone: 'fridge',
    quantity: 300,
    unit: 'g',
    expiryDays: 1,
    freshnessPercent: 30,
    iconName: 'leaf-outline',
  },
  {
    id: 'p-4',
    name: 'Trứng gà ta',
    category: 'Sữa & Trứng',
    zone: 'fridge',
    quantity: 10,
    unit: 'quả',
    expiryDays: 6,
    freshnessPercent: 80,
    iconName: 'egg-outline',
  },
  {
    id: 'p-5',
    name: 'Cá hồi Na Uy',
    category: 'Thịt & Cá',
    zone: 'freezer',
    quantity: 400,
    unit: 'g',
    expiryDays: 20,
    freshnessPercent: 95,
    iconName: 'fish-outline',
  },
  {
    id: 'p-6',
    name: 'Gạo lứt huyết rồng',
    category: 'Đồ khô',
    zone: 'pantry',
    quantity: 2,
    unit: 'kg',
    expiryDays: 90,
    freshnessPercent: 100,
    iconName: 'nutrition-outline',
  },
];

interface PantryStore {
  items: PantryItem[];
  selectedZone: 'all' | PantryZone;
  setSelectedZone: (zone: 'all' | PantryZone) => void;
  addItem: (item: Omit<PantryItem, 'id'>) => void;
  addBatchItems: (items: Omit<PantryItem, 'id'>[]) => void;
  updateUsage: (id: string, usedPercent: number) => void;
  markConsumed: (id: string) => void;
  removeItem: (id: string) => void;
}

export const usePantryStore = create<PantryStore>((set) => ({
  items: initialItems,
  selectedZone: 'all',

  setSelectedZone: (zone) => set({ selectedZone: zone }),

  addItem: (newItem) =>
    set((state) => ({
      items: [...state.items, { ...newItem, id: `p-${Date.now()}` }],
    })),

  addBatchItems: (batch) =>
    set((state) => ({
      items: [
        ...state.items,
        ...batch.map((item, idx) => ({
          ...item,
          id: `p-${Date.now()}-${idx}`,
        })),
      ],
    })),

  updateUsage: (id, usedPercent) =>
    set((state) => ({
      items: state.items.map((item) => {
        if (item.id !== id) return item;
        const nextFreshness = Math.max(0, Math.round(item.freshnessPercent * (1 - usedPercent / 100)));
        const nextQty = Math.max(0, Number((item.quantity * (1 - usedPercent / 100)).toFixed(1)));
        return { ...item, quantity: nextQty, freshnessPercent: nextFreshness };
      }),
    })),

  markConsumed: (id) =>
    set((state) => ({
      items: state.items.filter((item) => item.id !== id),
    })),

  removeItem: (id) =>
    set((state) => ({
      items: state.items.filter((item) => item.id !== id),
    })),
}));
