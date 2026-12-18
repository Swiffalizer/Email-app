import { Redirect } from 'expo-router';
import { useSettings } from '@/core/settingsStore';

export default function Index() {
  const onboarded = useSettings((s) => s.onboarded);
  return <Redirect href={onboarded ? '/inbox' : '/onboarding'} />;
}
