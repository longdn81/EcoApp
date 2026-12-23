import { create } from 'zustand';

import {
  resolveFoodIcon,
  type FoodIconKey,
} from '@/constants/foodIcons';
import { ecosaveApi, type AiRecipe } from '@/services/api/ecosaveApi';

export type PantryZone = 'fridge' | 'freezer' | 'pantry';

export interface PantryItem {
  id: string;
  name: string;
  category: string;
  icon: FoodIconKey;
  zone: PantryZone;
  quantity: number;
  unit: string;
  expiryDays: number;
  freshnessPercent: number;
  iconName: string;
}

export interface ScannedPantryDraft extends Omit<PantryItem, 'id'> {
  tempId: string;
  selected: boolean;
  sourceLabel?: string;
}

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;
function isObjectId(id: string): boolean {
  return OBJECT_ID_REGEX.test(id);
}

const initialItems: PantryItem[] = [
  {
    id: 'p-1',
    name: 'Sữa tươi thanh trùng',
    category: 'Sữa & Trứng',
    icon: 'milk',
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
    icon: 'chicken',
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
    icon: 'vegetable',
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
    icon: 'egg',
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
    icon: 'fish',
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
    icon: 'bread',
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
  pendingScannedItems: ScannedPantryDraft[];
  aiRecipes: AiRecipe[];
  setSelectedZone: (zone: 'all' | PantryZone) => void;
  setPendingScannedItems: (items: ScannedPantryDraft[]) => void;
  clearPendingScannedItems: () => void;
  setAiRecipes: (recipes: AiRecipe[]) => void;
  hydratePantry: () => Promise<void>;
  addItem: (item: Omit<PantryItem, 'id'>) => Promise<PantryItem>;
  addBatchItems: (items: Omit<PantryItem, 'id'>[]) => Promise<PantryItem[]>;
  updateItem: (
    id: string,
    patch: Partial<Omit<PantryItem, 'id'>>
  ) => Promise<PantryItem | null>;
  updateUsage: (id: string, usedPercent: number) => Promise<void>;
  markConsumed: (id: string) => Promise<void>;
  removeItem: (id: string) => Promise<void>;
  deductIngredients: (
    matched: { itemId: string; quantityUsed: number }[]
  ) => Promise<void>;
}

export const usePantryStore = create<PantryStore>((set, get) => ({
  items: initialItems,
  selectedZone: 'all',
  pendingScannedItems: [],
  aiRecipes: [],

  setSelectedZone: (zone) => set({ selectedZone: zone }),

  setPendingScannedItems: (pendingScannedItems) => set({ pendingScannedItems }),

  clearPendingScannedItems: () => set({ pendingScannedItems: [] }),

  setAiRecipes: (aiRecipes) => set({ aiRecipes }),

  hydratePantry: async () => {
    const remote = await ecosaveApi.getPantryItems();
    if (remote && remote.length > 0) {
      set({
        items: remote.map((r) => {
          const resolved = resolveFoodIcon(r.icon, r.iconName, r.name);
          return {
            ...r,
            icon: resolved.key,
            iconName: r.iconName || resolved.ionicon,
          };
        }),
      });
    }
  },

  addItem: async (newItem) => {
    const created = await ecosaveApi.createPantryItem(newItem);
    const resolved = resolveFoodIcon(created.icon, created.iconName, created.name);
    const normalized: PantryItem = {
      ...created,
      icon: resolved.key,
      iconName: created.iconName || resolved.ionicon,
    };
    set((state) => ({
      items: [normalized, ...state.items],
    }));
    return normalized;
  },

  addBatchItems: async (batch) => {
    const createdList = await Promise.all(
      batch.map(async (item) => {
        const created = await ecosaveApi.createPantryItem(item);
        const resolved = resolveFoodIcon(created.icon, created.iconName, created.name);
        return {
          ...created,
          icon: resolved.key,
          iconName: created.iconName || resolved.ionicon,
        } satisfies PantryItem;
      })
    );
    set((state) => ({
      items: [...createdList, ...state.items],
    }));
    return createdList;
  },

  updateItem: async (id, patch) => {
    const existing = get().items.find((it) => it.id === id);
    if (!existing) return null;

    if (isObjectId(id)) {
      const updated = await ecosaveApi.updatePantryItem(id, patch);
      const resolved = resolveFoodIcon(updated.icon, updated.iconName, updated.name);
      const normalized: PantryItem = {
        ...updated,
        icon: resolved.key,
        iconName: updated.iconName || resolved.ionicon,
      };
      set((state) => ({
        items: state.items.map((it) => (it.id === id ? normalized : it)),
      }));
      return normalized;
    }

    const nextLocal: PantryItem = { ...existing, ...patch };
    set((state) => ({
      items: state.items.map((it) => (it.id === id ? nextLocal : it)),
    }));
    return nextLocal;
  },

  updateUsage: async (id, usedPercent) => {
    const item = get().items.find((it) => it.id === id);
    if (!item) return;
    const nextFreshness = Math.max(
      0,
      Math.round(item.freshnessPercent * (1 - usedPercent / 100))
    );
    const nextQty = Math.max(
      0,
      Number((item.quantity * (1 - usedPercent / 100)).toFixed(1))
    );
    await get().updateItem(id, {
      quantity: nextQty,
      freshnessPercent: nextFreshness,
    });
  },

  markConsumed: async (id) => {
    if (isObjectId(id)) {
      await ecosaveApi.deletePantryItem(id);
    }
    set((state) => ({
      items: state.items.filter((item) => item.id !== id),
    }));
  },

  removeItem: async (id) => {
    await get().markConsumed(id);
  },

  deductIngredients: async (matched) => {
    for (const entry of matched) {
      const item = get().items.find((it) => it.id === entry.itemId);
      if (!item) continue;
      const remaining = Number((item.quantity - entry.quantityUsed).toFixed(2));
      if (remaining <= 0) {
        await get().markConsumed(item.id);
      } else {
        const ratio = item.quantity > 0 ? remaining / item.quantity : 1;
        await get().updateItem(item.id, {
          quantity: remaining,
          freshnessPercent: Math.max(1, Math.round(item.freshnessPercent * ratio)),
        });
      }
    }
  },
}));
