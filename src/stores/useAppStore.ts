import { create } from 'zustand';

export type ThemePreference = 'system' | 'light' | 'dark';

export interface AuthUserState {
  id: string;
  email: string;
  name: string;
  phone?: string;
  address?: string;
  avatar?: string;
  ecoPoints?: number;
}

export interface AppState {
  // Auth session
  authToken: string | null;
  currentUser: AuthUserState | null;
  setAuthSession: (token: string, user: AuthUserState) => void;
  updateCurrentUser: (patch: Partial<AuthUserState>) => void;
  clearAuthSession: () => void;

  // Demo counter state
  counter: number;
  increment: () => void;
  decrement: () => void;
  resetCounter: () => void;

  // Theme preference
  themePreference: ThemePreference;
  setThemePreference: (theme: ThemePreference) => void;

  // Favorites collection (e.g. for posts / items)
  favoriteIds: number[];
  toggleFavorite: (id: number) => void;
  isFavorite: (id: number) => boolean;

  // Notification state
  notificationsEnabled: boolean;
  toggleNotifications: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  authToken: null,
  currentUser: null,
  setAuthSession: (authToken, currentUser) => set({ authToken, currentUser }),
  updateCurrentUser: (patch) =>
    set((state) => ({
      currentUser: state.currentUser
        ? { ...state.currentUser, ...patch }
        : state.currentUser,
    })),
  clearAuthSession: () => set({ authToken: null, currentUser: null }),

  counter: 0,
  increment: () => set((state) => ({ counter: state.counter + 1 })),
  decrement: () => set((state) => ({ counter: Math.max(0, state.counter - 1) })),
  resetCounter: () => set({ counter: 0 }),

  themePreference: 'system',
  setThemePreference: (themePreference) => set({ themePreference }),

  favoriteIds: [],
  toggleFavorite: (id) =>
    set((state) => {
      const exists = state.favoriteIds.includes(id);
      return {
        favoriteIds: exists
          ? state.favoriteIds.filter((favId) => favId !== id)
          : [...state.favoriteIds, id],
      };
    }),
  isFavorite: (id) => get().favoriteIds.includes(id),

  notificationsEnabled: true,
  toggleNotifications: () =>
    set((state) => ({ notificationsEnabled: !state.notificationsEnabled })),
}));

