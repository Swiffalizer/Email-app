import { useReducedMotion } from 'react-native-reanimated';
import { useSettings } from '@/core/settingsStore';

/** True when animations should play: respects the OS reduce-motion setting unless overridden. */
export function useMotion(): boolean {
  const osReduced = useReducedMotion();
  const mode = useSettings((s) => s.motion);
  if (mode === 'full') return true;
  if (mode === 'reduced') return false;
  return !osReduced;
}
