import { create } from 'zustand';
import type { ViewMode } from '../components/ui/ViewToggle';

// ─── State shape ──────────────────────────────────────────────────────────────

interface PublicServiceStore {
  /** Currently selected category id — null means "All Services" */
  selectedCategoryId: number | null;
  setSelectedCategory: (id: number | null) => void;

  /** Active search term sent to the backend */
  searchTerm: string;
  setSearchTerm: (term: string) => void;

  /** Grid or list display mode — persisted across navigation */
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const usePublicServiceStore = create<PublicServiceStore>((set) => ({
  selectedCategoryId: null,
  setSelectedCategory: (id) => set({ selectedCategoryId: id }),

  searchTerm: '',
  setSearchTerm: (term) => set({ searchTerm: term }),

  viewMode: 'grid',
  setViewMode: (mode) => set({ viewMode: mode }),
}));
