import { create } from "zustand";
import type { UserProfile } from "../types";
import { useDemoStore } from "./demoStore";

interface AuthState {
  user: UserProfile | null;
  isInitialized: boolean;
  sessionExpired: boolean;
  isDemo: boolean;
  profileRegistrationPending: boolean;
  setUser: (user: UserProfile | null) => void;
  setDemoUser: (user: UserProfile) => void;
  setInitialized: (initialized: boolean) => void;
  setProfileRegistrationPending: (pending: boolean) => void;
  setSessionExpired: (expired: boolean) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isInitialized: false,
  sessionExpired: false,
  isDemo: false,
  profileRegistrationPending: false,
  setUser: (user) => {
    if (get().isDemo) useDemoStore.getState().reset();
    set({
      user,
      sessionExpired: false,
      isDemo: false,
      profileRegistrationPending: false,
    });
  },
  setDemoUser: (user) => {
    if (!import.meta.env.DEV) return;
    set({
      user,
      isInitialized: true,
      sessionExpired: false,
      isDemo: true,
      profileRegistrationPending: false,
    });
  },
  setInitialized: (isInitialized) => set({ isInitialized }),
  setProfileRegistrationPending: (profileRegistrationPending) =>
    set({ profileRegistrationPending }),
  setSessionExpired: (sessionExpired) =>
    set({
      sessionExpired,
      user: null,
      profileRegistrationPending: false,
    }),
  clearAuth: () => {
    if (get().isDemo) useDemoStore.getState().reset();
    set({
      user: null,
      sessionExpired: false,
      isDemo: false,
      profileRegistrationPending: false,
    });
  },
}));
