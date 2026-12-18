import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ActionSheetHost } from '@/components/ActionSheetHost';
import { useMail } from '@/core/mailStore';
import { useHydrated, useSettings } from '@/core/settingsStore';
import { useMotion } from '@/interaction/motion';
import { ToastHost } from '@/interaction/toast';
import { usePalette, usePreset } from '@/presets/usePreset';

export default function RootLayout() {
  const ready = useHydrated(useSettings, useMail);
  const p = usePalette();
  const preset = usePreset();
  const motion = useMotion();

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: p.bg }}>
      <SafeAreaProvider>
        <StatusBar style={p.dark ? 'light' : 'dark'} />
        {ready ? (
          <>
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: p.bg },
                animation: motion ? 'default' : 'none',
              }}
            >
              <Stack.Screen name="index" options={{ animation: 'none' }} />
              <Stack.Screen name="onboarding" options={{ animation: motion ? 'fade' : 'none', gestureEnabled: false }} />
              <Stack.Screen name="inbox" options={{ animation: motion ? 'fade' : 'none', gestureEnabled: false }} />
              <Stack.Screen
                name="thread/[id]"
                options={
                  preset.id === 'stream'
                    ? { presentation: 'modal', animation: motion ? 'slide_from_bottom' : 'none' }
                    : { animation: motion ? 'slide_from_right' : 'none' }
                }
              />
              <Stack.Screen name="compose" options={{ presentation: 'modal', animation: motion ? 'slide_from_bottom' : 'none' }} />
              <Stack.Screen name="settings" options={{ animation: motion ? 'slide_from_right' : 'none' }} />
            </Stack>
            <ActionSheetHost />
            <ToastHost />
          </>
        ) : (
          <View style={{ flex: 1, backgroundColor: p.bg }} />
        )}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
