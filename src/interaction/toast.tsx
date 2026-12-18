// Toast with optional Undo. Destructive actions always show one, so a
// mis-swipe never loses mail.
import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, { FadeOutDown, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { haptics } from './haptics';
import { usePalette } from '@/presets/usePreset';
import { useMotion } from './motion';

type Toast = { id: number; message: string; icon?: string; undo?: () => void };

type ToastState = {
  toast: Toast | null;
  show: (t: Omit<Toast, 'id'>) => void;
  hide: () => void;
};

let toastSeq = 0;
export const useToast = create<ToastState>((set) => ({
  toast: null,
  show: (t) => set({ toast: { ...t, id: ++toastSeq } }),
  hide: () => set({ toast: null }),
}));

export const showToast = (t: Omit<Toast, 'id'>) => useToast.getState().show(t);

const UNDO_MS = 6000;
const PLAIN_MS = 2200;

export function ToastHost() {
  const toast = useToast((s) => s.toast);
  const hide = useToast((s) => s.hide);
  const insets = useSafeAreaInsets();
  const p = usePalette();
  const motion = useMotion();

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(hide, toast.undo ? UNDO_MS : PLAIN_MS);
    return () => clearTimeout(timer);
  }, [toast, hide]);

  if (!toast) return null;
  return (
    <Animated.View
      key={toast.id}
      entering={motion ? SlideInDown.springify().damping(18) : undefined}
      exiting={motion ? FadeOutDown.duration(160) : undefined}
      style={[
        styles.wrap,
        { bottom: insets.bottom + 84, backgroundColor: p.dark ? '#F4F1EC' : '#1C1B22' },
      ]}
      pointerEvents="box-none"
      accessibilityLiveRegion="polite"
    >
      {toast.icon ? (
        <Ionicons name={toast.icon as never} size={18} color={p.dark ? '#1C1B22' : '#F4F1EC'} />
      ) : null}
      <Text style={[styles.msg, { color: p.dark ? '#1C1B22' : '#F4F1EC' }]} numberOfLines={1}>
        {toast.message}
      </Text>
      {toast.undo ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Undo"
          hitSlop={12}
          onPress={() => {
            toast.undo?.();
            haptics.impact('light');
            hide();
          }}
        >
          <Text style={[styles.undo, { color: p.accent }]}>Undo</Text>
        </Pressable>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  msg: { flex: 1, fontSize: 15, fontWeight: '500' },
  undo: { fontSize: 15, fontWeight: '700' },
});
