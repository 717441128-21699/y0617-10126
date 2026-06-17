import { create } from 'zustand'

interface AppState {
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  currentDepartment: string;
  setCurrentDepartment: (dept: string) => void;
}

export const useAppStore = create<AppState>((set) => ({
  sidebarCollapsed: false,
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  currentDepartment: '全部',
  setCurrentDepartment: (dept) => set({ currentDepartment: dept }),
}))
