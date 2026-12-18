import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { ActionId, GestureId, GestureMap, Surface } from '@/interaction/gestures';

export type ThemeMode = 'system' | 'light' | 'dark';
export type HapticsLevel = 'off' | 'light' | 'medium' | 'strong';
export type MotionMode = 'system' | 'full' | 'reduced';
export type AutoplayMode = 'wifi' | 'always' | 'never';
export type RemoteImages = 'verified' | 'never' | 'always';
export type NotifyMode = 'all' | 'important' | 'none';

/** A simulated mailbox connection. Real ones will hold an OAuth token reference, never a password. */
export type ConnectedAccount = { provider: string; address: string };

type Data = {
  onboarded: boolean;
  themeMode: ThemeMode;
  haptics: HapticsLevel;
  motion: MotionMode;
  gestureOverrides: Partial<Record<Surface, Partial<GestureMap>>>;
  autoplay: AutoplayMode;
  captions: boolean;
  remoteImages: RemoteImages;
  accounts: ConnectedAccount[];
  notifications: NotifyMode;
  quietHours: boolean;
  appLock: boolean;
  /** Ids of mock social connections. Optional and never required. */
  social: string[];
};

type SettingsState = Data & {
  set: (patch: Partial<Data>) => void;
  setGesture: (surface: Surface, gesture: GestureId, action: ActionId) => void;
  resetGestures: (surface: Surface) => void;
};

export const DEFAULT_SETTINGS: Data = {
  onboarded: false,
  themeMode: 'system',
  haptics: 'medium',
  motion: 'system',
  gestureOverrides: {},
  autoplay: 'wifi',
  captions: true,
  remoteImages: 'verified',
  accounts: [],
  notifications: 'important',
  quietHours: true,
  appLock: false,
  social: [],
};

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      set: (patch) => set(patch),
      setGesture: (surface, gesture, action) =>
        set((s) => ({
          gestureOverrides: {
            ...s.gestureOverrides,
            [surface]: { ...s.gestureOverrides[surface], [gesture]: action },
          },
        })),
      resetGestures: (surface) => set((s) => ({ gestureOverrides: { ...s.gestureOverrides, [surface]: {} } })),
    }),
    {
      name: 'settings-v2',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ set: _s, setGesture: _g, resetGestures: _r, ...rest }) => rest,
    },
  ),
);

/** True once persisted settings and mail have been read from disk. */
export function useHydrated(...stores: { persist: { hasHydrated: () => boolean; onFinishHydration: (fn: () => void) => () => void } }[]) {
  const [ready, setReady] = useState(() => stores.every((s) => s.persist.hasHydrated()));
  useEffect(() => {
    if (ready) return;
    const check = () => setReady(stores.every((s) => s.persist.hasHydrated()));
    const unsubs = stores.map((s) => s.persist.onFinishHydration(check));
    check();
    return () => unsubs.forEach((u) => u());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  return ready;
}
