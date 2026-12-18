// Stream: the immersive reader. It sits on top of Gallery, grows out of the
// tapped card, and collapses back into it on the way out. Up and down move
// between emails in the same order as Gallery. The list is live, so archiving
// or deleting here moves on to the next email and also updates Gallery.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { GestureDetector, GestureStateManager, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { IconButton } from '@/components/bits';
import { useGalleryList } from '@/gallery/useGalleryList';
import { haptics, hapticImpact, hapticTick } from '@/interaction/haptics';
import { useMotion } from '@/interaction/motion';
import { measureCard, useStream, type Rect } from '@/interaction/stream';
import { usePalette } from '@/theme/theme';
import { BackSwipeBlock } from './backSwipe';
import { QuickActions } from './QuickActions';
import { StreamPage } from './StreamPage';

const OPEN_MS = 340;
const PAGE_MS = 320;

export function StreamOverlay() {
  const openId = useStream((s) => s.openId);
  const origin = useStream((s) => s.origin);
  // openId stays set until the closing animation has finished.
  if (!openId) return null;
  return <StreamInner openId={openId} origin={origin} />;
}

function StreamInner({ openId, origin }: { openId: string; origin: Rect | null }) {
  const p = usePalette();
  const motion = useMotion();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const list = useGalleryList();

  // Which email is on screen. It can briefly differ from openId while the
  // live list catches up after an archive or delete.
  const [cur, setCur] = useState<string | null>(openId);
  const [leaving, setLeaving] = useState<{ id: string; dir: 1 | -1 } | null>(null);
  const lastIndex = useRef(0);

  const index = cur ? list.findIndex((t) => t.id === cur) : -1;
  useEffect(() => {
    if (index >= 0) lastIndex.current = index;
  });
  const thread = index >= 0 ? list[index] : undefined;
  const leavingThread = leaving ? list.find((t) => t.id === leaving.id) : undefined;

  // ---- open / close (card expansion) ----
  const open = useSharedValue(0);
  const rx = useSharedValue(origin?.x ?? W * 0.1);
  const ry = useSharedValue(origin?.y ?? H * 0.3);
  const rw = useSharedValue(origin?.width ?? W * 0.8);
  const rh = useSharedValue(origin?.height ?? H * 0.3);
  const dragX = useSharedValue(0);
  const page = useSharedValue(1);
  const closing = useRef(false);

  useEffect(() => {
    closing.current = false;
    dragX.set(0);
    if (origin) {
      rx.set(origin.x);
      ry.set(origin.y);
      rw.set(origin.width);
      rh.set(origin.height);
    }
    open.set(0);
    open.set(motion ? withTiming(1, { duration: OPEN_MS, easing: Easing.out(Easing.cubic) }) : withTiming(1, { duration: 120 }));
    // Only when Stream first opens, not on every page change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const finishClose = useCallback(() => {
    useStream.getState().close();
  }, []);

  const requestClose = useCallback(async () => {
    if (closing.current) return;
    closing.current = true;
    haptics.impact('light');
    const rect = cur ? await measureCard(cur) : null;
    const done = () => {
      'worklet';
      scheduleOnRN(finishClose);
    };
    if (rect && motion) {
      rx.set(rect.x);
      ry.set(rect.y);
      rw.set(rect.width);
      rh.set(rect.height);
      open.set(withTiming(0, { duration: 300, easing: Easing.inOut(Easing.cubic) }, done));
    } else {
      // The card is off screen (or motion is reduced): fade instead of flying somewhere wrong.
      rx.set(W * 0.1);
      ry.set(H * 0.1);
      rw.set(W * 0.8);
      rh.set(H * 0.8);
      open.set(withTiming(0, { duration: motion ? 220 : 120 }, done));
    }
  }, [H, W, cur, finishClose, motion, open, rh, rw, rx, ry]);

  // Android back button returns to Gallery.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      requestClose();
      return true;
    });
    return () => sub.remove();
  }, [requestClose]);

  // ---- page navigation ----
  const go = useCallback(
    (dir: 1 | -1, targetId?: string) => {
      const target = targetId ?? list[(index >= 0 ? index : lastIndex.current) + dir]?.id;
      if (!target || target === cur) return;
      haptics.impact('light');
      if (cur && motion && index >= 0) {
        setLeaving({ id: cur, dir });
        page.set(0);
        page.set(
          withTiming(1, { duration: PAGE_MS, easing: Easing.out(Easing.cubic) }, (fin) => {
            if (fin) scheduleOnRN(setLeaving, null);
          }),
        );
      }
      setCur(target);
      useStream.getState().setId(target);
    },
    [cur, index, list, motion, page],
  );

  // The shown email left this view (archived, deleted, snoozed): move on.
  useEffect(() => {
    if (!cur || index >= 0 || closing.current) return;
    if (!list.length) {
      requestClose();
      return;
    }
    const next = list[Math.min(lastIndex.current, list.length - 1)];
    setCur(next.id);
    useStream.getState().setId(next.id);
    page.set(0);
    page.set(motion ? withTiming(1, { duration: PAGE_MS }) : 1);
  }, [cur, index, list, motion, page, requestClose]);

  // ---- edge swipe back to Gallery ----
  const edge = usePanGesture({
    activeOffsetX: [-1000, 12],
    failOffsetY: [-16, 16],
    onUpdate: (e) => {
      'worklet';
      dragX.set(Math.max(0, e.translationX));
    },
    onDeactivate: (e) => {
      'worklet';
      if (e.translationX > W * 0.3 || e.velocityX > 900) {
        scheduleOnRN(hapticTick);
        dragX.set(
          withTiming(W, { duration: 200 }, () => {
            scheduleOnRN(finishClose);
          }),
        );
      } else {
        dragX.set(withSpring(0, { damping: 20 }));
      }
    },
  });

  // ---- swipe left anywhere to return to Gallery ----
  // Manual activation: the gesture only takes over once the finger clearly
  // moves left. Vertical movement fails it at once, so reading scroll and the
  // swipe up / down between emails keep working, and content such as photo
  // carousels or video controls can opt out for the touch (see backSwipe.ts).
  const blockBack = useSharedValue(false);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const BACK_START = 14;
  const BACK_COMMIT = W * 0.32;
  const back = usePanGesture({
    manualActivation: true,
    onTouchesDown: (e) => {
      'worklet';
      const t = e.allTouches[0];
      startX.set(t.absoluteX);
      startY.set(t.absoluteY);
      blockBack.set(false);
    },
    onTouchesMove: (e) => {
      'worklet';
      const t = e.allTouches[0];
      const dx = t.absoluteX - startX.value;
      const dy = t.absoluteY - startY.value;
      if (blockBack.value || e.numberOfTouches > 1) {
        GestureStateManager.fail(e.handlerTag);
      } else if (Math.abs(dy) > 12 && Math.abs(dy) >= Math.abs(dx)) {
        GestureStateManager.fail(e.handlerTag);
      } else if (dx > BACK_START) {
        GestureStateManager.fail(e.handlerTag);
      } else if (dx < -BACK_START && Math.abs(dx) > Math.abs(dy) * 1.3) {
        GestureStateManager.activate(e.handlerTag);
      }
    },
    onUpdate: (e) => {
      'worklet';
      // Follow the finger, with a little resistance past the commit point.
      const x = Math.min(0, e.translationX + BACK_START);
      dragX.set(x < -BACK_COMMIT ? -BACK_COMMIT + (x + BACK_COMMIT) * 0.85 : x);
    },
    onDeactivate: (e) => {
      'worklet';
      const x = e.translationX + BACK_START;
      if (x < -BACK_COMMIT || (e.velocityX < -800 && x < -40)) {
        scheduleOnRN(hapticImpact, 'light');
        dragX.set(
          withTiming(-W, { duration: 220, easing: Easing.out(Easing.cubic) }, () => {
            scheduleOnRN(finishClose);
          }),
        );
      } else {
        dragX.set(withSpring(0, { damping: 22, stiffness: 260 }));
      }
    },
  });

  // ---- styles ----
  const frameStyle = useAnimatedStyle(() => {
    const t = open.value;
    return {
      left: interpolate(t, [0, 1], [rx.value, 0]),
      top: interpolate(t, [0, 1], [ry.value, 0]),
      width: interpolate(t, [0, 1], [rw.value, W]),
      height: interpolate(t, [0, 1], [rh.value, H]),
      borderRadius: Math.max(interpolate(t, [0, 1], [18, 0]), interpolate(Math.abs(dragX.value), [0, 80], [0, 22], 'clamp')),
      opacity: interpolate(t, [0, 0.25, 1], [0, 1, 1]),
      transform: [{ translateX: dragX.value }, { scale: interpolate(Math.abs(dragX.value), [0, W], [1, 0.92], 'clamp') }],
    };
  });
  const contentStyle = useAnimatedStyle(() => {
    const t = open.value;
    const s = interpolate(t, [0, 1], [rw.value / W, 1]);
    return {
      opacity: interpolate(t, [0, 0.5, 1], [0.35, 0.85, 1]),
      transform: [{ translateX: (-W * (1 - s)) / 2 }, { translateY: (-H * (1 - s)) / 2 }, { scale: s }],
    };
  });
  const scrimStyle = useAnimatedStyle(() => ({
    opacity: interpolate(open.value, [0, 1], [0, 1]) * interpolate(Math.abs(dragX.value), [0, W], [1, 0], 'clamp'),
  }));
  const dir = leaving?.dir ?? 1;
  const enterStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(page.value, [0, 1], [dir * H * 0.9, 0]) }],
    opacity: interpolate(page.value, [0, 0.4, 1], [0.6, 1, 1]),
  }));
  const exitStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(page.value, [0, 1], [0, -dir * H * 0.35]) },
      { scale: interpolate(page.value, [0, 1], [1, 0.94]) },
    ],
    opacity: interpolate(page.value, [0, 1], [1, 0]),
  }));

  const neighbors = useMemo(
    () => ({ next: index >= 0 ? list[index + 1] : undefined, prev: index > 0 ? list[index - 1] : undefined }),
    [index, list],
  );

  if (!thread) return null;
  const position = `${index + 1} of ${list.length}`;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: p.overlay }, scrimStyle]} />
      <Animated.View style={[styles.frame, { backgroundColor: p.bg }, frameStyle]} accessibilityViewIsModal>
        <BackSwipeBlock.Provider value={blockBack}>
          <GestureDetector gesture={back}>
            <Animated.View style={[{ width: W, height: H }, contentStyle]}>
              {leavingThread && leaving ? (
                <Animated.View style={[StyleSheet.absoluteFill, exitStyle]} pointerEvents="none">
                  <StreamPage
                    thread={leavingThread}
                    p={p}
                    width={W}
                    height={H}
                    topInset={insets.top}
                    bottomInset={insets.bottom}
                    active={false}
                    onNext={() => {}}
                    onPrev={() => {}}
                  />
                </Animated.View>
              ) : null}
              <Animated.View key={thread.id} style={[StyleSheet.absoluteFill, enterStyle]}>
                <StreamPage
                  thread={thread}
                  p={p}
                  width={W}
                  height={H}
                  topInset={insets.top}
                  bottomInset={insets.bottom}
                  active
                  next={neighbors.next}
                  prev={neighbors.prev}
                  onNext={() => go(1)}
                  onPrev={() => go(-1)}
                />
              </Animated.View>

              {/* Top bar */}
              <View
                style={[
                  styles.top,
                  { paddingTop: insets.top + 4, backgroundColor: p.dark ? 'rgba(14,13,18,0.92)' : 'rgba(247,245,242,0.94)' },
                ]}
              >
                <IconButton name="chevron-back" color={p.text} size={26} label="Back to Gallery" onPress={requestClose} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: p.text, fontWeight: '700' }}>Stream</Text>
                  <Text style={{ color: p.textMuted, fontSize: 12 }}>{position}</Text>
                </View>
                <IconButton name="chevron-up" color={neighbors.prev ? p.text : p.border} label="Previous email" onPress={() => go(-1)} />
                <IconButton name="chevron-down" color={neighbors.next ? p.text : p.border} label="Next email" onPress={() => go(1)} />
              </View>

              <QuickActions thread={thread} p={p} bottom={insets.bottom + 14} />

              {/* Left edge: swipe right to go back to Gallery. */}
              <GestureDetector gesture={edge}>
                <View style={[styles.edge, { top: insets.top + 60 }]} accessibilityElementsHidden />
              </GestureDetector>
            </Animated.View>
          </GestureDetector>
        </BackSwipeBlock.Provider>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { position: 'absolute', overflow: 'hidden' },
  top: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingBottom: 6,
    gap: 2,
  },
  edge: { position: 'absolute', left: 0, bottom: 90, width: 22 },
});
