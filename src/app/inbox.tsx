import Animated, { FadeIn } from 'react-native-reanimated';
import { useMotion } from '@/interaction/motion';
import { SCREENS } from '@/presets/screens';
import { usePreset } from '@/presets/usePreset';

/** Renders the active preset's inbox. Switching presets swaps this instantly. */
export default function InboxRoute() {
  const preset = usePreset();
  const motion = useMotion();
  const { Inbox } = SCREENS[preset.id];
  return (
    <Animated.View key={preset.id} style={{ flex: 1 }} entering={motion ? FadeIn.duration(220) : undefined}>
      <Inbox />
    </Animated.View>
  );
}
