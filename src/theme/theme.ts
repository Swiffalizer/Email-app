// One original palette for the whole app, in light and dark.
import { useColorScheme } from 'react-native';
import { useSettings } from '@/core/settingsStore';
import type { Palette } from './palette';

export const LIGHT: Palette = {
  dark: false,
  bg: '#F7F5F2',
  surface: '#FFFFFF',
  surfaceAlt: '#EFEBE6',
  text: '#1B1A22',
  textMuted: '#62606E',
  border: '#E3DED7',
  accent: '#4F46E5',
  accentText: '#FFFFFF',
  accent2: '#E8664A',
  danger: '#CF3F3F',
  success: '#2A8F63',
  star: '#E9A22F',
  overlay: 'rgba(16,14,24,0.45)',
};

export const DARK: Palette = {
  dark: true,
  bg: '#0E0D12',
  surface: '#1A1920',
  surfaceAlt: '#25232D',
  text: '#F3F1F6',
  textMuted: '#A7A3B3',
  border: '#2D2B36',
  accent: '#8F88FF',
  accentText: '#100E1C',
  accent2: '#FF8C70',
  danger: '#F06A6A',
  success: '#4CC58E',
  star: '#F7BE5C',
  overlay: 'rgba(0,0,0,0.6)',
};

export const SPRING = { damping: 20, stiffness: 240, mass: 0.85 };

export function useIsDark(): boolean {
  const mode = useSettings((s) => s.themeMode);
  const scheme = useColorScheme();
  return mode === 'system' ? scheme === 'dark' : mode === 'dark';
}

export function usePalette(): Palette {
  return useIsDark() ? DARK : LIGHT;
}
