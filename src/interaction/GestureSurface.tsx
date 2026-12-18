// Wraps an email surface (a Gallery card, the Stream header) and turns that
// surface's gesture map into behavior: swipe left/right with a reveal and a
// threshold haptic, double-tap, tap and long press. Every gesture also has an
// accessibility action, so nothing is gesture-only.
import { Ionicons } from '@expo/vector-icons';
import { useCallback, type ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle, useWindowDimensions } from 'react-native';
import {
  GestureDetector,
  useCompetingGestures,
  useExclusiveGestures,
  useLongPressGesture,
  usePanGesture,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { SPRING, usePalette } from '@/theme/theme';
import type { Palette } from '@/theme/palette';
import { performAction } from './actions';
import { ACTION_ICONS, ACTION_LABELS, DESTRUCTIVE, useGestureMap, type ActionId, type GestureId, type Surface } from './gestures';
import { hapticTick } from './haptics';
import { useMotion } from './motion';

type Props = {
  threadId: string;
  surface: Surface;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Called on double-tap before the action runs, for the star burst animation. */
  onDoubleTap?: (action: ActionId) => void;
  /** Override for tap (for example, expand in place instead of opening). */
  onTap?: () => void;
  /** Corner radius of the reveal layer, to match the card. */
  radius?: number;
  swipeEnabled?: boolean;
  accessibilityLabel?: string;
  /** Test mode (settings test pad): report the gesture instead of acting on mail. */
  dryRun?: (gesture: GestureId, action: ActionId) => void;
};

export function actionColor(action: ActionId, p: Palette): string {
  switch (action) {
    case 'archive':
      return p.success;
    case 'delete':
      return p.danger;
    case 'star':
      return p.star;
    case 'bookmark':
      return p.accent;
    case 'reply':
    case 'forward':
      return p.accent2;
    default:
      return p.textMuted;
  }
}

const THRESHOLD = 0.28;

export function GestureSurface({
  threadId,
  surface,
  children,
  style,
  onDoubleTap,
  onTap,
  radius = 0,
  swipeEnabled = true,
  accessibilityLabel,
  dryRun,
}: Props) {
  const map = useGestureMap(surface);
  const p = usePalette();
  const motion = useMotion();
  const { width } = useWindowDimensions();

  const tx = useSharedValue(0);
  const crossed = useSharedValue(0);
  const pressed = useSharedValue(1);
  const leftAction = map.swipeLeft;
  const rightAction = map.swipeRight;
  const leftDestructive = DESTRUCTIVE.includes(leftAction);
  const rightDestructive = DESTRUCTIVE.includes(rightAction);

  const run = useCallback(
    (gesture: GestureId, action: ActionId) => {
      if (dryRun) dryRun(gesture, action);
      else performAction(action, threadId, 'gesture');
    },
    [dryRun, threadId],
  );

  const commit = useCallback(
    (dir: number) => {
      run(dir > 0 ? 'swipeRight' : 'swipeLeft', dir > 0 ? rightAction : leftAction);
      // If the item stays on screen (for example in Starred), bring it back.
      setTimeout(() => {
        tx.set(withTiming(0, { duration: 180 }));
      }, 320);
    },
    [leftAction, rightAction, run, tx],
  );

  const spring = SPRING;
  const testMode = !!dryRun;
  const threshold = width * THRESHOLD;

  const pan = usePanGesture({
    enabled: swipeEnabled && (leftAction !== 'none' || rightAction !== 'none'),
    activeOffsetX: [-14, 14],
    failOffsetY: [-12, 12],
    onUpdate: (e) => {
      'worklet';
      let x = e.translationX;
      if ((x > 0 && rightAction === 'none') || (x < 0 && leftAction === 'none')) x = x * 0.15;
      tx.set(x);
      const now = x > threshold ? 1 : x < -threshold ? -1 : 0;
      if (now !== crossed.value) {
        crossed.set(now);
        if (now !== 0) scheduleOnRN(hapticTick);
      }
    },
    onDeactivate: (e) => {
      'worklet';
      const x = e.translationX;
      const flung = Math.abs(e.velocityX) > 900 && Math.abs(x) > 40;
      let dir = x > threshold || (flung && x > 0) ? 1 : x < -threshold || (flung && x < 0) ? -1 : 0;
      if ((dir > 0 && rightAction === 'none') || (dir < 0 && leftAction === 'none')) dir = 0;
      crossed.set(0);
      if (dir === 0) {
        tx.set(withSpring(0, spring));
        return;
      }
      const destructive = !testMode && (dir > 0 ? rightDestructive : leftDestructive);
      if (destructive) {
        tx.set(
          withTiming(dir * width * 1.1, { duration: 170 }, () => {
            scheduleOnRN(commit, dir);
          }),
        );
      } else {
        tx.set(withSpring(0, spring));
        scheduleOnRN(commit, dir);
      }
    },
  });

  const doubleTap = useTapGesture({
    enabled: map.doubleTap !== 'none',
    numberOfTaps: 2,
    maxDelay: 260,
    runOnJS: true,
    onActivate: () => {
      onDoubleTap?.(map.doubleTap);
      run('doubleTap', map.doubleTap);
    },
  });

  const tap = useTapGesture({
    numberOfTaps: 1,
    runOnJS: true,
    onActivate: () => {
      if (onTap) onTap();
      else if (map.tap !== 'none') run('tap', map.tap);
    },
  });

  const longPress = useLongPressGesture({
    enabled: map.longPress !== 'none',
    minDuration: 380,
    runOnJS: true,
    onBegin: () => {
      if (motion) pressed.set(withTiming(0.975, { duration: 380 }));
    },
    onActivate: () => {
      pressed.set(withSpring(1, spring));
      run('longPress', map.longPress);
    },
    onFinalize: () => {
      pressed.set(withSpring(1, spring));
    },
  });

  const taps = useExclusiveGestures(doubleTap, tap);
  const gesture = useCompetingGestures(pan, longPress, taps);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { scale: pressed.value }],
  }));
  const rightRevealStyle = useAnimatedStyle(() => ({
    opacity: interpolate(tx.value, [0, threshold * 0.5, threshold], [0, 0.6, 1], 'clamp'),
    transform: [{ scale: interpolate(tx.value, [0, threshold, threshold * 1.4], [0.6, 1, 1.15], 'clamp') }],
  }));
  const leftRevealStyle = useAnimatedStyle(() => ({
    opacity: interpolate(-tx.value, [0, threshold * 0.5, threshold], [0, 0.6, 1], 'clamp'),
    transform: [{ scale: interpolate(-tx.value, [0, threshold, threshold * 1.4], [0.6, 1, 1.15], 'clamp') }],
  }));
  const rightColor = actionColor(rightAction, p);
  const leftColor = actionColor(leftAction, p);
  const bgStyle = useAnimatedStyle(() => ({
    backgroundColor: tx.value >= 0 ? rightColor : leftColor,
    opacity: interpolate(Math.abs(tx.value), [0, 8, threshold], [0, 0.35, 1], 'clamp'),
  }));

  const a11yActions = [
    { name: 'activate', label: ACTION_LABELS.open },
    ...(['star', 'bookmark', 'reply', 'forward', 'archive', 'delete', 'toggleRead'] as ActionId[]).map((a) => ({
      name: a,
      label: ACTION_LABELS[a],
    })),
  ];

  return (
    <View style={style}>
      {swipeEnabled ? (
        <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: radius }, bgStyle]} pointerEvents="none">
          <Animated.View style={[styles.revealLeft, rightRevealStyle]}>
            <Ionicons name={ACTION_ICONS[rightAction] as never} size={26} color="#fff" />
          </Animated.View>
          <Animated.View style={[styles.revealRight, leftRevealStyle]}>
            <Ionicons name={ACTION_ICONS[leftAction] as never} size={26} color="#fff" />
          </Animated.View>
        </Animated.View>
      ) : null}
      <GestureDetector gesture={gesture}>
        <Animated.View
          style={[{ flex: 1 }, cardStyle]}
          accessible
          // On web a role of button cannot contain the card's own buttons.
          accessibilityRole={Platform.OS === 'web' ? undefined : 'button'}
          accessibilityLabel={accessibilityLabel}
          accessibilityActions={a11yActions}
          onAccessibilityAction={(e) => {
            const name = e.nativeEvent.actionName;
            if (name === 'activate' && onTap) onTap();
            else performAction(name === 'activate' ? 'open' : (name as ActionId), threadId);
          }}
        >
          {children}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  revealLeft: { position: 'absolute', left: 24, top: 0, bottom: 0, justifyContent: 'center' },
  revealRight: { position: 'absolute', right: 24, top: 0, bottom: 0, justifyContent: 'center' },
});
