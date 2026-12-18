// Stream preset: one email fills the screen. Swipe up for the next, double-tap
// to star, use the action rail on the right, tap to read the whole thing.
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, StyleSheet, Text, View, type LayoutChangeEvent, type ListViewToken } from 'react-native';
import { Pressable } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, PhotoTile, timeAgo } from '@/components/bits';
import { selectView, useMail, VIEW_LABELS, type MailView } from '@/core/mailStore';
import { lastMessage, ME, snippet, threadAttachments, type Thread } from '@/core/types';
import { useUi } from '@/core/uiStore';
import { performAction } from '@/interaction/actions';
import type { ActionId } from '@/interaction/gestures';
import { GestureSurface } from '@/interaction/GestureSurface';
import { haptics } from '@/interaction/haptics';
import { useMotion } from '@/interaction/motion';
import { usePalette } from '@/presets/usePreset';
import type { Palette } from '@/theme/palette';

const VIEWABILITY = { itemVisiblePercentThreshold: 60 };
const TABS: MailView[] = ['inbox', 'starred', 'saved'];

function RailButton({ icon, label, color, onPress }: { icon: string; label: string; color: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.railBtn} accessibilityRole="button" accessibilityLabel={label}>
      <View style={styles.railIcon}>
        <Ionicons name={icon as never} size={27} color={color} />
      </View>
      <Text style={[styles.railLabel, { color }]}>{label}</Text>
    </Pressable>
  );
}

const StreamPage = memo(function StreamPage({
  thread,
  height,
  p,
  first,
  topInset,
  bottomInset,
}: {
  thread: Thread;
  height: number;
  p: Palette;
  first: boolean;
  topInset: number;
  bottomInset: number;
}) {
  const motion = useMotion();
  const burst = useSharedValue(0);
  const hint = useSharedValue(0);
  const last = lastMessage(thread);
  const sender = last.from.email === ME.email ? last.to[0] ?? ME : last.from;
  const atts = threadAttachments(thread);
  const image = atts.find((a) => a.kind === 'image');
  const onPhoto = !!image;
  const ink = onPhoto || p.dark ? '#FFFFFF' : p.text;
  const inkMuted = onPhoto || p.dark ? 'rgba(255,255,255,0.78)' : p.textMuted;

  useEffect(() => {
    if (!first || !motion) return;
    hint.set(withRepeat(withSequence(withTiming(-8, { duration: 500 }), withTiming(0, { duration: 500 })), 4, false));
  }, [first, motion, hint]);

  const onDoubleTap = useCallback(
    (action: ActionId) => {
      if (!motion || action !== 'star' || thread.starred) return;
      burst.set(withSequence(withTiming(1, { duration: 240, easing: Easing.out(Easing.back(2.2)) }), withDelay(380, withTiming(0, { duration: 240 }))));
    },
    [burst, motion, thread.starred],
  );
  const burstStyle = useAnimatedStyle(() => ({
    opacity: burst.value,
    transform: [{ scale: 0.3 + burst.value }, { translateY: (1 - burst.value) * 30 }],
  }));
  const hintStyle = useAnimatedStyle(() => ({ transform: [{ translateY: hint.value }] }));

  const bg = image ? null : (
    <LinearGradient
      colors={
        p.dark
          ? [`hsl(${sender.hue}, 45%, 22%)`, `hsl(${(sender.hue + 40) % 360}, 50%, 9%)`]
          : [`hsl(${sender.hue}, 70%, 90%)`, `hsl(${(sender.hue + 40) % 360}, 60%, 80%)`]
      }
      start={{ x: 0.1, y: 0 }}
      end={{ x: 0.9, y: 1 }}
      style={StyleSheet.absoluteFill}
    />
  );

  const rail: { a: ActionId; icon: string; label: string; color?: string }[] = [
    { a: 'star', icon: thread.starred ? 'star' : 'star-outline', label: thread.starred ? 'Starred' : 'Star', color: thread.starred ? p.star : undefined },
    { a: 'reply', icon: 'chatbubble-ellipses-outline', label: 'Reply' },
    { a: 'bookmark', icon: thread.bookmarked ? 'bookmark' : 'bookmark-outline', label: thread.bookmarked ? 'Saved' : 'Save', color: thread.bookmarked ? p.accent : undefined },
    { a: 'forward', icon: 'paper-plane-outline', label: 'Forward' },
    { a: 'archive', icon: 'archive-outline', label: thread.folder === 'archive' ? 'Inbox' : 'Archive' },
  ];

  return (
    <View style={{ height, backgroundColor: p.bg }}>
      <GestureSurface
        threadId={thread.id}
        onDoubleTap={onDoubleTap}
        style={StyleSheet.absoluteFill}
        accessibilityLabel={`${thread.unread ? 'Unread. ' : ''}From ${sender.name}. ${thread.subject}. Double-tap to star, swipe up for next.`}
      >
        <View style={StyleSheet.absoluteFill}>
          {bg}
          {image ? (
            <>
              <PhotoTile att={image} dark={p.dark} style={StyleSheet.absoluteFill} />
              <LinearGradient colors={['rgba(0,0,0,0.25)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.75)']} locations={[0, 0.35, 1]} style={StyleSheet.absoluteFill} />
            </>
          ) : null}
          <View style={[styles.content, { paddingBottom: bottomInset + 28 }]}>
            <View style={styles.senderRow}>
              <Avatar contact={sender} size={38} dark={p.dark} />
              <View style={{ flexShrink: 1 }}>
                <Text style={[styles.sender, { color: ink }]} numberOfLines={1}>
                  {last.from.email === ME.email ? `You → ${sender.name}` : sender.name}
                </Text>
                <Text style={{ color: inkMuted, fontSize: 13 }}>
                  {timeAgo(last.date)}
                  {thread.messages.length > 1 ? ` · ${thread.messages.length} messages` : ''}
                  {thread.unread ? ' · New' : ''}
                </Text>
              </View>
            </View>
            <Text style={[styles.subject, { color: ink }]} numberOfLines={3}>
              {thread.subject}
            </Text>
            <Text style={[styles.body, { color: inkMuted }]} numberOfLines={onPhoto ? 3 : 7}>
              {snippet(last.body, 420)}
            </Text>
            <View style={styles.metaRow}>
              <Text style={[styles.more, { color: ink }]}>Tap to read</Text>
              {atts.length ? (
                <View style={[styles.attPill, { borderColor: inkMuted }]}>
                  <Ionicons name="attach" size={14} color={ink} />
                  <Text style={{ color: ink, fontSize: 12, fontWeight: '600' }}>{atts.length}</Text>
                </View>
              ) : null}
            </View>
          </View>
          <Animated.View pointerEvents="none" style={[styles.burst, burstStyle]}>
            <Ionicons name="star" size={120} color={p.star} />
          </Animated.View>
        </View>
      </GestureSurface>

      <View style={[styles.rail, { bottom: bottomInset + 40 }]}>
        <Pressable onPress={() => performAction('open', thread.id)} accessibilityRole="button" accessibilityLabel={`Open conversation with ${sender.name}`} style={{ marginBottom: 10 }}>
          <View style={[styles.railAvatar, { borderColor: ink }]}>
            <Avatar contact={sender} size={44} dark={p.dark} />
          </View>
        </Pressable>
        {rail.map((r) => (
          <RailButton key={r.a} icon={r.icon} label={r.label} color={r.color ?? ink} onPress={() => performAction(r.a, thread.id)} />
        ))}
      </View>

      {first ? (
        <Animated.View pointerEvents="none" style={[styles.hint, { bottom: bottomInset + 4 }, hintStyle]}>
          <Ionicons name="chevron-up" size={18} color={inkMuted} />
          <Text style={{ color: inkMuted, fontSize: 12 }}>Swipe up for next</Text>
        </Animated.View>
      ) : null}
    </View>
  );
});

export function StreamInbox() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const threads = useMail((s) => s.threads);
  const setUnread = useMail((s) => s.setUnread);
  const view = useUi((s) => s.view);
  const setView = useUi((s) => s.setView);
  const [height, setHeight] = useState(0);
  const [index, setIndex] = useState(0);
  const listRef = useRef<FlatList<Thread>>(null);
  const indexRef = useRef(0);
  const activeView = TABS.includes(view) ? view : 'inbox';

  const list = useMemo(() => selectView(threads, activeView), [threads, activeView]);
  const clamped = Math.min(index, Math.max(0, list.length - 1));

  // Viewing a page marks it read, like a story that has been seen.
  useEffect(() => {
    const t = list[clamped];
    if (!t?.unread) return;
    const timer = setTimeout(() => setUnread(t.id, false), 1200);
    return () => clearTimeout(timer);
  }, [clamped, list, setUnread]);

  // Track the page in view; a light tick confirms each page change.
  const [onViewable] = useState(() => ({ viewableItems }: { viewableItems: ListViewToken[] }) => {
    const first = viewableItems[0];
    if (first?.index == null) return;
    if (first.index !== indexRef.current) {
      indexRef.current = first.index;
      setIndex(first.index);
      haptics.tick();
    }
  });

  const onLayout = (e: LayoutChangeEvent) => setHeight(Math.round(e.nativeEvent.layout.height));
  const ink = p.dark ? '#fff' : p.text;

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }} onLayout={onLayout}>
      {height > 0 ? (
        <FlatList
          ref={listRef}
          data={list}
          keyExtractor={(t) => t.id}
          pagingEnabled
          decelerationRate="fast"
          snapToInterval={height}
          snapToAlignment="start"
          showsVerticalScrollIndicator={false}
          getItemLayout={(_, i) => ({ length: height, offset: height * i, index: i })}
          windowSize={3}
          initialNumToRender={2}
          onViewableItemsChanged={onViewable}
          viewabilityConfig={VIEWABILITY}
          renderItem={({ item, index: i }) => (
            <StreamPage thread={item} height={height} p={p} first={i === 0} topInset={0} bottomInset={insets.bottom} />
          )}
          ListEmptyComponent={
            <View style={[styles.empty, { height }]}>
              <Ionicons name="sparkles-outline" size={44} color={p.accent} />
              <Text style={{ color: p.text, fontSize: 22, fontWeight: '800' }}>You’ve seen it all</Text>
              <Text style={{ color: p.textMuted }}>Nothing left in {VIEW_LABELS[activeView]}.</Text>
            </View>
          }
        />
      ) : null}

      <LinearGradient
        pointerEvents="none"
        colors={[p.dark ? 'rgba(0,0,0,0.55)' : 'rgba(255,255,255,0.6)', 'rgba(0,0,0,0)']}
        style={[styles.topShade, { height: insets.top + 90 }]}
      />
      <View style={[styles.top, { paddingTop: insets.top + 6 }]} pointerEvents="box-none">
        <Pressable onPress={() => router.push('/settings')} accessibilityRole="button" accessibilityLabel="Settings" hitSlop={10}>
          <Ionicons name="options-outline" size={26} color={ink} />
        </Pressable>
        <View style={styles.tabs}>
          {TABS.map((t) => (
            <Pressable
              key={t}
              onPress={() => {
                haptics.tick();
                setView(t);
                setIndex(0);
                indexRef.current = 0;
                listRef.current?.scrollToOffset({ offset: 0, animated: false });
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: activeView === t }}
              hitSlop={8}
            >
              <Text style={[styles.tab, { color: ink, opacity: activeView === t ? 1 : 0.6 }]}>{VIEW_LABELS[t]}</Text>
              <View style={[styles.tabLine, { backgroundColor: activeView === t ? p.accent : 'transparent' }]} />
            </Pressable>
          ))}
        </View>
        <Pressable onPress={() => router.push('/compose')} accessibilityRole="button" accessibilityLabel="Compose new email" hitSlop={10}>
          <Ionicons name="create-outline" size={26} color={ink} />
        </Pressable>
      </View>
      {list.length ? (
        <View pointerEvents="none" style={[styles.progress, { top: insets.top + 50 }]}>
          <Text style={{ color: ink, opacity: 0.75, fontSize: 12, fontWeight: '600' }}>
            {clamped + 1} of {list.length}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { position: 'absolute', left: 0, right: 84, bottom: 0, paddingHorizontal: 18, gap: 10 },
  senderRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sender: { fontSize: 16, fontWeight: '800' },
  subject: { fontSize: 26, fontWeight: '800', lineHeight: 31, letterSpacing: -0.3 },
  body: { fontSize: 16, lineHeight: 23 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  more: { fontSize: 14, fontWeight: '700' },
  attPill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 2 },
  rail: { position: 'absolute', right: 8, alignItems: 'center', gap: 14 },
  railAvatar: { borderWidth: 2, borderRadius: 26, padding: 2 },
  railBtn: { alignItems: 'center', width: 64 },
  railIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.18)' },
  railLabel: { fontSize: 11, fontWeight: '700', marginTop: 3 },
  burst: { position: 'absolute', alignSelf: 'center', top: '35%' },
  hint: { position: 'absolute', alignSelf: 'center', alignItems: 'center' },
  topShade: { position: 'absolute', left: 0, right: 0, top: 0 },
  top: { position: 'absolute', left: 0, right: 0, top: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  tabs: { flexDirection: 'row', gap: 22 },
  tab: { fontSize: 17, fontWeight: '800' },
  tabLine: { height: 3, borderRadius: 2, marginTop: 4, marginHorizontal: 6 },
  progress: { position: 'absolute', alignSelf: 'center' },
  empty: { alignItems: 'center', justifyContent: 'center', gap: 10 },
});
