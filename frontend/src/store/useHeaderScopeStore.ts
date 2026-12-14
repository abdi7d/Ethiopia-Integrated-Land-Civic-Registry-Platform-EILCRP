import { create } from "zustand";

export interface ScopeDetails {
  name: string;
  type?: string;
  subUnitCount?: number;
  pop?: number | null;
  area?: string | null;
}

interface HeaderScopeState {
  activeScope: ScopeDetails | null;
  setActiveScope: (scope: ScopeDetails | null) => void;
  clearActiveScope: () => void;
}

export const useHeaderScopeStore = create<HeaderScopeState>((set) => ({
  activeScope: null,
  setActiveScope: (scope) => set({ activeScope: scope }),
  clearActiveScope: () => set({ activeScope: null }),
}));
