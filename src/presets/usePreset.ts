import { useColorScheme } from 'react-native';
import { useSettings } from '@/core/settingsStore';
import type { GestureMap } from '@/interaction/gestures';
import type { Palette } from '@/theme/palette';
import { PRESETS } from './definitions';
import type { PresetDefinition } from './types';

export function usePreset(): PresetDefinition {
  const id = useSettings((s) => s.presetId);
  return PRESETS[id] ?? PRESETS.gallery;
}

export function useIsDark(): boolean {
  const mode = useSettings((s) => s.themeMode);
  const scheme = useColorScheme();
  return mode === 'system' ? scheme === 'dark' : mode === 'dark';
}

export function usePalette(): Palette {
  const preset = usePreset();
  return useIsDark() ? preset.palette.dark : preset.palette.light;
}

/** Preset defaults merged with the user's own remapping. */
export function useGestureMap(): GestureMap {
  const preset = usePreset();
  const overrides = useSettings((s) => s.gestureOverrides[preset.id]);
  return { ...preset.gestures, ...overrides };
}
