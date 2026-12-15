"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ThemeMode = "light" | "dark";

interface ThemeState {
  mode: ThemeMode;
  sideNavCollapse: boolean;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
  setSideNavCollapse: (collapsed: boolean) => void;
  toggleSideNavCollapse: () => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      mode: "light",
      sideNavCollapse: false,
      setMode: (mode) => set({ mode }),
      toggleMode: () =>
        set((state) => ({ mode: state.mode === "light" ? "dark" : "light" })),
      setSideNavCollapse: (sideNavCollapse) => set({ sideNavCollapse }),
      toggleSideNavCollapse: () =>
        set((state) => ({ sideNavCollapse: !state.sideNavCollapse })),
    }),
    {
      name: "ecme-theme",
    }
  )
);
