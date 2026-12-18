// One email in Stream. The whole message shows right away. Scrolling reads the
// email; moving to another email needs a separate, deliberate swipe that
// starts at the end (next) or the top (previous), so reading never jumps you
// to a different email by accident.
import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Avatar, fullDate, timeAgo } from '@/components/bits';
import { MessageContent } from '@/content/MessageContent';
import { contentKind, KIND_ICONS, KIND_LABELS, readMinutes } from '@/core/contentKind';
import { useMail } from '@/core/mailStore';
import { counterpart, isSnoozed, lastMessage, ME, snippet, type Thread } from '@/core/types';
import { GestureSurface } from '@/interaction/GestureSurface';
import { haptics } from '@/interaction/haptics';
import { useMotion } from '@/interaction/motion';
import type { Palette } from '@/theme/palette';

/** Touch position; on web the raw event keeps it on the first touch. */
function point(e: GestureResponderEvent) {
  const n = e.nativeEvent;
  const first = n.touches?.[0];
  return { pageX: n.pageX ?? first?.pageX ?? 0, pageY: n.pageY ?? first?.pageY ?? 0 };
}

/** How far (px) a swipe that starts at an edge must travel to change email. */
export const NAV_DISTANCE = 72;

type Props = {
  thread: Thread;
  p: Palette;
  width: number;
  height: number;
  topInset: number;
  bottomInset: number;
  active: boolean;
  next?: Thread;
  prev?: Thread;
  onNext: () => void;
  onPrev: () => void;
};

export function StreamPage({ thread, p, width, height, topInset, bottomInset, active, next, prev, onNext, onPrev }: Props) {
  const motion = useMotion();
  const kind = contentKind(thread);
  const last = lastMessage(thread);
  const who = counterpart(thread);
  const contentW = Math.min(width, 720) - 40;

  // Scroll position, tracked without re-rendering.
  const edge = useRef({ top: true, end: false });
  const touch = useRef<{ x: number; y: number; atTop: boolean; atEnd: boolean; armed: number } | null>(null);
  const pull = useSharedValue(0); // -1..1: negative toward previous, positive toward next
  const progress = useSharedValue(0);
  const burst = useSharedValue(0);
  const [showEarlier, setShowEarlier] = useState(false);

  // Mark read once when the email comes to the front (and not again, so
  // "Mark as unread" from this screen sticks).
  const id = thread.id;
  useEffect(() => {
    if (!active) return;
    const t = useMail.getState().threads.find((x) => x.id === id);
    if (t?.unread) useMail.getState().setUnread(id, false);
  }, [active, id]);

  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
      const y = contentOffset.y;
      const max = contentSize.height - layoutMeasurement.height;
      edge.current = { top: y <= 4, end: y >= max - 6 };
      progress.set(max > 20 ? Math.min(1, Math.max(0, y / max)) : 1);
    },
    [progress],
  );

  const onContentSize = useCallback(
    (_w: number, h: number) => {
      // Short emails fit on one screen: they are at the top and the end at once.
      if (h <= height + 6) {
        edge.current = { top: true, end: true };
        progress.set(1);
      }
    },
    [height, progress],
  );

  const onTouchStart = (e: GestureResponderEvent) => {
    const { pageX, pageY } = point(e);
    touch.current = { x: pageX, y: pageY, atTop: edge.current.top, atEnd: edge.current.end, armed: 0 };
  };
  const onTouchMove = (e: GestureResponderEvent) => {
    const t = touch.current;
    if (!t) return;
    const pt = point(e);
    const dx = pt.pageX - t.x;
    const dy = pt.pageY - t.y;
    if (Math.abs(dy) < Math.abs(dx) * 1.4) {
      if (pull.value !== 0) pull.set(0);
      return;
    }
    let v = 0;
    if (dy < 0 && t.atEnd && next) v = Math.min(1, -dy / NAV_DISTANCE);
    else if (dy > 0 && t.atTop && prev) v = -Math.min(1, dy / NAV_DISTANCE);
    pull.set(v);
    const armed = v >= 1 ? 1 : v <= -1 ? -1 : 0;
    if (armed !== t.armed) {
      t.armed = armed;
      if (armed) haptics.tick();
    }
  };
  const onTouchEnd = () => {
    const t = touch.current;
    touch.current = null;
    pull.set(motion ? withSpring(0, { damping: 20 }) : 0);
    if (!t) return;
    if (t.armed === 1) onNext();
    else if (t.armed === -1) onPrev();
  };

  const onDoubleTap = useCallback(
    (action: string) => {
      if (action !== 'star' || thread.starred || !motion) return;
      burst.set(
        withSequence(
          withTiming(1, { duration: 240, easing: Easing.out(Easing.back(2.2)) }),
          withDelay(320, withTiming(0, { duration: 200 })),
        ),
      );
    },
    [burst, motion, thread.starred],
  );

  const burstStyle = useAnimatedStyle(() => ({
    opacity: burst.value,
    transform: [{ scale: 0.4 + burst.value * 0.9 }, { rotate: `${(1 - burst.value) * -25}deg` }],
  }));
  const nextHintStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pull.value, [0, 0.15, 1], [0, 1, 1], 'clamp'),
    transform: [{ translateY: interpolate(pull.value, [0, 1], [30, 0], 'clamp') }, { scale: pull.value >= 1 ? 1.04 : 1 }],
  }));
  const prevHintStyle = useAnimatedStyle(() => ({
    opacity: interpolate(-pull.value, [0, 0.15, 1], [0, 1, 1], 'clamp'),
    transform: [{ translateY: interpolate(-pull.value, [0, 1], [-30, 0], 'clamp') }, { scale: pull.value <= -1 ? 1.04 : 1 }],
  }));
  const progressStyle = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));

  const earlier = thread.messages.slice(0, -1);
  const snoozed = isSnoozed(thread);

  return (
    <View style={{ width, height, backgroundColor: p.bg }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingTop: topInset + 56, paddingBottom: bottomInset + 120, alignItems: 'center' }}
        onScroll={onScroll}
        onContentSizeChange={onContentSize}
        scrollEventThrottle={16}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchEnd}
      >
        <View style={{ width: contentW, gap: 20 }}>
          {/* Header: double-tap to star, long press for the menu. Sideways swipes belong to the page (swipe left returns to Gallery). */}
          <GestureSurface
            threadId={thread.id}
            surface="stream"
            radius={20}
            onDoubleTap={onDoubleTap}
            accessibilityLabel={`${who.name}. ${thread.subject}`}
          >
            <View style={[styles.header, { backgroundColor: p.surface, borderColor: p.border }]}>
              <View style={styles.fromRow}>
                <Avatar contact={who} size={44} dark={p.dark} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.sender, { color: p.text }]} numberOfLines={1}>
                    {who.name}
                  </Text>
                  <Text style={{ color: p.textMuted, fontSize: 12.5 }} numberOfLines={1}>
                    {who.email}
                  </Text>
                </View>
                {thread.starred ? <Ionicons name="star" size={20} color={p.star} accessibilityLabel="Starred" /> : null}
              </View>
              <Text style={[styles.subject, { color: p.text }]} accessibilityRole="header" selectable>
                {thread.subject}
              </Text>
              <View style={styles.chips}>
                <Chip p={p} icon={KIND_ICONS[kind]} text={kind === 'longform' ? `${readMinutes(last.body)} min read` : KIND_LABELS[kind]} />
                <Chip p={p} icon="time-outline" text={fullDate(last.date)} />
                {thread.messages.length > 1 ? <Chip p={p} icon="chatbubbles-outline" text={`${thread.messages.length} messages`} /> : null}
                {thread.important ? <Chip p={p} icon="flag-outline" text="Important" /> : null}
                {snoozed ? <Chip p={p} icon="alarm-outline" text="Snoozed" /> : null}
              </View>
              {last.to.length > 1 || last.cc?.length ? (
                <Text style={{ color: p.textMuted, fontSize: 12 }} numberOfLines={2}>
                  To {last.to.map((c) => (c.email === ME.email ? 'you' : c.name.split(' ')[0])).join(', ')}
                </Text>
              ) : null}
              <Animated.View pointerEvents="none" style={[styles.burst, burstStyle]}>
                <Ionicons name="star" size={84} color={p.star} />
              </Animated.View>
            </View>
          </GestureSurface>

          {earlier.length ? (
            <View style={{ gap: 10 }}>
              <Pressable
                onPress={() => {
                  haptics.tick();
                  setShowEarlier((s) => !s);
                }}
                accessibilityRole="button"
                accessibilityState={{ expanded: showEarlier }}
                style={[styles.earlierToggle, { borderColor: p.border }]}
              >
                <Ionicons name={showEarlier ? 'chevron-up' : 'chevron-down'} size={16} color={p.textMuted} />
                <Text style={{ color: p.textMuted, fontWeight: '600' }}>
                  {showEarlier ? 'Hide' : 'Show'} {earlier.length} earlier message{earlier.length > 1 ? 's' : ''}
                </Text>
              </Pressable>
              {showEarlier
                ? earlier.map((m) => (
                    <View
                      key={m.id}
                      style={[
                        styles.earlier,
                        { backgroundColor: m.from.email === ME.email ? p.surfaceAlt : p.surface, borderColor: p.border },
                      ]}
                    >
                      <View style={styles.fromRow}>
                        <Avatar contact={m.from} size={26} dark={p.dark} />
                        <Text style={{ color: p.text, fontWeight: '700', flex: 1 }} numberOfLines={1}>
                          {m.from.email === ME.email ? 'You' : m.from.name}
                        </Text>
                        <Text style={{ color: p.textMuted, fontSize: 12 }}>{timeAgo(m.date)}</Text>
                      </View>
                      <MessageContent m={m} p={p} width={contentW - 28} height={height} active={false} />
                    </View>
                  ))
                : null}
              {earlier.length ? (
                <View style={styles.fromRow}>
                  <Avatar contact={last.from} size={26} dark={p.dark} />
                  <Text style={{ color: p.text, fontWeight: '700', flex: 1 }}>{last.from.email === ME.email ? 'You' : last.from.name}</Text>
                  <Text style={{ color: p.textMuted, fontSize: 12 }}>Latest · {timeAgo(last.date)}</Text>
                </View>
              ) : null}
            </View>
          ) : null}

          <MessageContent m={last} p={p} width={contentW} height={height} active={active} />

          {next ? (
            <Pressable
              onPress={onNext}
              accessibilityRole="button"
              accessibilityLabel={`Next email: ${next.subject}`}
              style={[styles.upNext, { borderColor: p.border }]}
            >
              <Ionicons name="chevron-up" size={18} color={p.textMuted} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: p.textMuted, fontSize: 12 }}>Swipe up for next</Text>
                <Text style={{ color: p.text, fontWeight: '600' }} numberOfLines={1}>
                  {counterpart(next).name} · {next.subject}
                </Text>
              </View>
            </Pressable>
          ) : (
            <Text style={{ color: p.textMuted, textAlign: 'center' }}>You have reached the last email in this view.</Text>
          )}
        </View>
      </ScrollView>

      <View style={[styles.progressTrack, { top: topInset + 52 }]} pointerEvents="none">
        <Animated.View style={[styles.progressFill, { backgroundColor: p.accent }, progressStyle]} />
      </View>

      {prev ? (
        <Animated.View pointerEvents="none" style={[styles.pullHint, { top: topInset + 62, backgroundColor: p.text }, prevHintStyle]}>
          <Ionicons name="arrow-down" size={14} color={p.bg} />
          <Text style={{ color: p.bg, fontWeight: '700', fontSize: 13 }} numberOfLines={1}>
            Previous: {snippet(prev.subject, 34)}
          </Text>
        </Animated.View>
      ) : null}
      {next ? (
        <Animated.View pointerEvents="none" style={[styles.pullHint, { bottom: bottomInset + 84, backgroundColor: p.text }, nextHintStyle]}>
          <Ionicons name="arrow-up" size={14} color={p.bg} />
          <Text style={{ color: p.bg, fontWeight: '700', fontSize: 13 }} numberOfLines={1}>
            Next: {snippet(next.subject, 38)}
          </Text>
        </Animated.View>
      ) : null}
    </View>
  );
}

function Chip({ p, icon, text }: { p: Palette; icon: string; text: string }) {
  return (
    <View style={[styles.chip, { backgroundColor: p.surfaceAlt }]}>
      <Ionicons name={icon as never} size={12} color={p.textMuted} />
      <Text style={{ color: p.textMuted, fontSize: 12, fontWeight: '600' }}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, padding: 16, gap: 12 },
  fromRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sender: { fontSize: 16, fontWeight: '700' },
  subject: { fontSize: 24, fontWeight: '800', lineHeight: 30, letterSpacing: -0.3 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  burst: { position: 'absolute', alignSelf: 'center', top: '15%' },
  earlierToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  earlier: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 14, gap: 10 },
  upNext: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    marginTop: 8,
  },
  progressTrack: { position: 'absolute', left: 0, right: 0, height: 2 },
  progressFill: { height: 2 },
  pullHint: {
    position: 'absolute',
    alignSelf: 'center',
    maxWidth: '86%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
});
