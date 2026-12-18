// Haptics service. Every haptic in the app goes through here so the user's
// intensity setting (including "off") is always respected.
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { useSettings, type HapticsLevel } from '@/core/settingsStore';

type Weight = 'light' | 'medium' | 'heavy';

const { ImpactFeedbackStyle: S } = Haptics;
const SCALE: Record<Exclude<HapticsLevel, 'off'>, Record<Weight, Haptics.ImpactFeedbackStyle>> = {
  light: { light: S.Soft, medium: S.Light, heavy: S.Medium },
  medium: { light: S.Light, medium: S.Medium, heavy: S.Heavy },
  strong: { light: S.Medium, medium: S.Heavy, heavy: S.Rigid },
};

function level(): HapticsLevel {
  return useSettings.getState().haptics;
}

const enabled = () => Platform.OS !== 'web' && level() !== 'off';
const ignore = () => {};

export const haptics = {
  /** A gesture crossed its activation threshold, or a picker moved. */
  tick() {
    if (!enabled()) return;
    if (Platform.OS === 'android') {
      Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Segment_Tick).catch(ignore);
    } else {
      Haptics.selectionAsync().catch(ignore);
    }
  },
  impact(weight: Weight = 'medium') {
    const l = level();
    if (!enabled() || l === 'off') return;
    Haptics.impactAsync(SCALE[l][weight]).catch(ignore);
  },
  success() {
    if (!enabled()) return;
    if (Platform.OS === 'android') {
      Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm).catch(ignore);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(ignore);
    }
  },
  warning() {
    if (!enabled()) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(ignore);
  },
  error() {
    if (!enabled()) return;
    if (Platform.OS === 'android') {
      Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Reject).catch(ignore);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(ignore);
    }
  },
};

// Plain functions are easier to hand to scheduleOnRN from gesture worklets.
export const hapticTick = () => haptics.tick();
export const hapticImpact = (w: Weight) => haptics.impact(w);
export const hapticSuccess = () => haptics.success();
