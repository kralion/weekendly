import { create } from "zustand";
import type { PlanFilters } from "../api/types";

interface PlansUiState {
  selectedCategory: string | null;
  filters: PlanFilters | null;
  setSelectedCategory: (category: string | null) => void;
  applySearch: (filters: PlanFilters) => void;
  resetFilters: () => void;
}

export const usePlansUi = create<PlansUiState>((set) => ({
  selectedCategory: "1",
  filters: null,
  setSelectedCategory: (selectedCategory) => set({ selectedCategory, filters: null }),
  applySearch: (filters) => set({ filters }),
  resetFilters: () => set({ filters: null }),
}));
