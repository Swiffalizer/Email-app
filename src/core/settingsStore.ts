import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { ActionId, GestureId, GestureMap } from '@/interaction/gestures';
import type { PresetId } from '@/presets/types';

export type ThemeMode = 'system' | 'light' | 'dark';
export type HapticsLevel = 'off' | 'light' | 'medium' | 'strong';
export type MotionMode = 'system' | 'full' | 'reduced';
export type Density = 'compact' | 'immersive';

type SettingsState = {
  onboarded: boolean;
  presetId: PresetId;
  themeMode: ThemeMode;
  haptics: HapticsLevel;
  motion: MotionMode;
  density: Density;
  gestureOverrides: Partial<Record<PresetId, Partial<GestureMap>>>;
  /** Which app the user said they open most, kept only to show it back to them. */
  favoriteApp?: string;
  set: (patch: Partial<Omit<SettingsState, 'set' | 'setGesture' | 'resetGestures'>>) => void;
  setGesture: (preset: PresetId, gesture: GestureId, action: ActionId) => void;
  resetGestures: (preset: PresetId) => void;
};

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      onboarded: false,
      presetId: 'gallery',
      themeMode: 'system',
      haptics: 'medium',
      motion: 'system',
      density: 'immersive',
      gestureOverrides: {},
      set: (patch) => set(patch),
      setGesture: (preset, gesture, action) =>
        set((s) => ({
          gestureOverrides: {
            ...s.gestureOverrides,
            [preset]: { ...s.gestureOverrides[preset], [gesture]: action },
          },
        })),
      resetGestures: (preset) =>
        set((s) => ({ gestureOverrides: { ...s.gestureOverrides, [preset]: {} } })),
    }),
    {
      name: 'settings-v1',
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
