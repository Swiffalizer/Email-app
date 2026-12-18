import { useLocalSearchParams } from 'expo-router';
import { SCREENS } from '@/presets/screens';
import { usePreset } from '@/presets/usePreset';

export default function ThreadRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const preset = usePreset();
  const { Reader } = SCREENS[preset.id];
  return <Reader threadId={String(id)} />;
}
