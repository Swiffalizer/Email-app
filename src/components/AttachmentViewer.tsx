// Full-screen attachment gallery: swipe sideways between images, pinch or
// double-tap to zoom, swipe down to close.
import { useState } from 'react';
import { FlatList, Modal, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
  useCompetingGestures,
} from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import type { Attachment } from '@/core/types';
import { haptics, hapticTick } from '@/interaction/haptics';
import { AttachmentImage, IconButton, formatSize } from './bits';

function ZoomPage({ att, dark, onDismiss }: { att: Attachment; dark: boolean; onDismiss: () => void }) {
  const { width, height } = useWindowDimensions();
  const scale = useSharedValue(1);
  const base = useSharedValue(1);
  const dy = useSharedValue(0);

  const pinch = usePinchGesture({
    onUpdate: (e) => {
      'worklet';
      scale.set(Math.max(0.8, Math.min(4, base.value * e.scale)));
    },
    onDeactivate: () => {
      'worklet';
      if (scale.value < 1) scale.set(withSpring(1));
      base.set(Math.max(1, scale.value));
      scheduleOnRN(hapticTick);
    },
  });

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onActivate: () => {
      'worklet';
      const next = scale.value > 1.2 ? 1 : 2.5;
      scale.set(withSpring(next, { damping: 18 }));
      base.set(next);
      scheduleOnRN(hapticTick);
    },
  });

  const dismissPan = usePanGesture({
    activeOffsetY: [-20, 20],
    failOffsetX: [-20, 20],
    onUpdate: (e) => {
      'worklet';
      if (scale.value <= 1.01) dy.set(e.translationY);
    },
    onDeactivate: (e) => {
      'worklet';
      if (Math.abs(dy.value) > 140 || Math.abs(e.velocityY) > 1200) {
        dy.set(withTiming(Math.sign(dy.value || 1) * height, { duration: 180 }, () => scheduleOnRN(onDismiss)));
      } else {
        dy.set(withSpring(0));
      }
    },
  });

  const gesture = useCompetingGestures(useSimultaneousGestures(pinch, dismissPan), doubleTap);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: dy.value }, { scale: scale.value * interpolate(Math.abs(dy.value), [0, 300], [1, 0.85], 'clamp') }],
  }));
  const aspect = att.kind === 'image' && att.aspect ? att.aspect : 1;
  const w = Math.min(width, height * 0.8 * aspect);
  return (
    <View style={{ width, height, alignItems: 'center', justifyContent: 'center' }}>
      <GestureDetector gesture={gesture}>
        <Animated.View
          style={style}
          accessible
          accessibilityLabel={`${att.kind === 'image' && att.alt ? att.alt : att.name}. Pinch or double-tap to zoom.`}
        >
          <AttachmentImage att={att} dark={dark} fit="contain" style={{ width: w, height: w / aspect }} />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

export function AttachmentViewer({
  items,
  startIndex,
  onClose,
  dark,
}: {
  items: Attachment[];
  startIndex: number;
  onClose: () => void;
  dark: boolean;
}) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(startIndex);
  const current = items[index];
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <GestureHandlerRootView style={{ flex: 1, backgroundColor: 'rgba(6,6,10,0.96)' }}>
        <FlatList
          data={items}
          horizontal
          pagingEnabled
          initialScrollIndex={startIndex}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          keyExtractor={(a) => a.id}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => {
            const i = Math.round(e.nativeEvent.contentOffset.x / width);
            if (i !== index) {
              setIndex(i);
              haptics.tick();
            }
          }}
          renderItem={({ item }) => <ZoomPage att={item} dark={dark} onDismiss={onClose} />}
        />
        <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
          <IconButton name="close" color="#fff" size={28} label="Close" onPress={onClose} />
          <View style={{ flex: 1 }}>
            <Text style={styles.name} numberOfLines={1}>
              {current?.name}
            </Text>
            <Text style={styles.meta}>
              {index + 1} of {items.length} · {current ? formatSize(current.sizeKb) : ''}
            </Text>
          </View>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', left: 0, right: 0, top: 0, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12 },
  name: { color: '#fff', fontWeight: '600', fontSize: 15 },
  meta: { color: 'rgba(255,255,255,0.65)', fontSize: 12 },
});
