// Gallery preset: a visual card feed with a people row on top, double-tap to
// star, swipe cards to archive or save, and a bottom bar for one-thumb use.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { memo, useCallback, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, FileChip, IconButton, PhotoTile, timeAgo } from '@/components/bits';
import { selectView, useMail, VIEW_LABELS, type MailView } from '@/core/mailStore';
import { useSettings } from '@/core/settingsStore';
import { lastMessage, snippet, threadAttachments, type Contact, type Thread } from '@/core/types';
import { useUi } from '@/core/uiStore';
import { performAction } from '@/interaction/actions';
import { ACTION_ICONS, type ActionId } from '@/interaction/gestures';
import { GestureSurface } from '@/interaction/GestureSurface';
import { haptics } from '@/interaction/haptics';
import { useMotion } from '@/interaction/motion';
import { showToast } from '@/interaction/toast';
import { usePalette } from '@/presets/usePreset';
import type { Palette } from '@/theme/palette';

const FOLDERS: MailView[] = ['inbox', 'starred', 'saved', 'sent', 'archive', 'trash'];

const GalleryCard = memo(function GalleryCard({ thread, p, immersive }: { thread: Thread; p: Palette; immersive: boolean }) {
  const motion = useMotion();
  const burst = useSharedValue(0);
  const last = lastMessage(thread);
  const atts = threadAttachments(thread);
  const images = atts.filter((a) => a.kind === 'image');
  const files = atts.filter((a) => a.kind !== 'image');

  const onDoubleTap = useCallback(
    (action: ActionId) => {
      if (!motion || action !== 'star' || thread.starred) return;
      burst.set(withSequence(withTiming(1, { duration: 240, easing: Easing.out(Easing.back(2.2)) }), withDelay(350, withTiming(0, { duration: 220 }))));
    },
    [burst, motion, thread.starred],
  );

  const burstStyle = useAnimatedStyle(() => ({
    opacity: burst.value,
    transform: [{ scale: 0.4 + burst.value * 0.8 }, { rotate: `${(1 - burst.value) * -25}deg` }],
  }));

  return (
    <GestureSurface
      threadId={thread.id}
      radius={22}
      onDoubleTap={onDoubleTap}
      style={styles.cardWrap}
      accessibilityLabel={`${thread.unread ? 'Unread. ' : ''}${last.from.name}. ${thread.subject}. ${thread.starred ? 'Starred.' : ''}`}
    >
      <View style={[styles.card, { backgroundColor: p.surface, borderColor: p.border }]}>
        <View style={styles.cardHead}>
          <Avatar contact={last.from} size={36} dark={p.dark} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.name, { color: p.text }]} numberOfLines={1}>
              {last.from.email === 'you@example.com' ? `To ${last.to[0]?.name ?? ''}` : last.from.name}
            </Text>
            <Text style={{ color: p.textMuted, fontSize: 12 }}>
              {timeAgo(last.date)}
              {thread.messages.length > 1 ? ` · ${thread.messages.length} in conversation` : ''}
            </Text>
          </View>
          {thread.unread ? <View style={[styles.dot, { backgroundColor: p.accent }]} /> : null}
          {thread.starred ? <Ionicons name="star" size={18} color={p.star} /> : null}
          {thread.bookmarked ? <Ionicons name="bookmark" size={18} color={p.accent} /> : null}
        </View>
        <Text style={[styles.subject, { color: p.text, fontWeight: thread.unread ? '800' : '600' }]} numberOfLines={2}>
          {thread.subject}
        </Text>
        <Text style={[styles.snippet, { color: p.textMuted }]} numberOfLines={immersive ? 3 : 2}>
          {snippet(last.body, 180)}
        </Text>
        {immersive && images.length ? (
          <View style={styles.mosaic}>
            <PhotoTile att={images[0]} dark={p.dark} style={[styles.mosaicMain, images.length === 1 && { flex: 1 }]} />
            {images.length > 1 ? (
              <View style={styles.mosaicSide}>
                <PhotoTile att={images[1]} dark={p.dark} style={{ flex: 1, borderRadius: 14 }} />
                {images[2] ? (
                  <View style={{ flex: 1 }}>
                    <PhotoTile att={images[2]} dark={p.dark} style={{ flex: 1, borderRadius: 14 }} />
                    {images.length > 3 ? (
                      <View style={[StyleSheet.absoluteFill, styles.more]}>
                        <Text style={styles.moreText}>+{images.length - 3}</Text>
                      </View>
                    ) : null}
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>
        ) : null}
        {!immersive && images.length ? (
          <View style={styles.compactAtt}>
            <Ionicons name="images-outline" size={14} color={p.textMuted} />
            <Text style={{ color: p.textMuted, fontSize: 12 }}>{images.length} photos</Text>
          </View>
        ) : null}
        {immersive && files.length ? (
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
            <FileChip att={files[0]} text={p.text} muted={p.textMuted} surface={p.surfaceAlt} />
          </View>
        ) : null}
        <View style={styles.cardActions}>
          {(['reply', 'forward'] as ActionId[]).map((a) => (
            <IconButton key={a} name={ACTION_ICONS[a]} color={p.textMuted} size={20} label={a} onPress={() => performAction(a, thread.id)} />
          ))}
          <View style={{ flex: 1 }} />
          <IconButton
            name={thread.starred ? 'star' : 'star-outline'}
            color={thread.starred ? p.star : p.textMuted}
            size={20}
            label={thread.starred ? 'Remove star' : 'Star'}
            onPress={() => performAction('star', thread.id)}
          />
          <IconButton
            name={thread.bookmarked ? 'bookmark' : 'bookmark-outline'}
            color={thread.bookmarked ? p.accent : p.textMuted}
            size={20}
            label={thread.bookmarked ? 'Remove from Saved' : 'Save for later'}
            onPress={() => performAction('bookmark', thread.id)}
          />
        </View>
        <Animated.View pointerEvents="none" style={[styles.burst, burstStyle]}>
          <Ionicons name="star" size={96} color={p.star} />
        </Animated.View>
      </View>
    </GestureSurface>
  );
});

function PeopleRow({ threads, p }: { threads: Thread[]; p: Palette }) {
  const sender = useUi((s) => s.sender);
  const setSender = useUi((s) => s.setSender);
  const people = useMemo(() => {
    const map = new Map<string, { c: Contact; unread: boolean }>();
    for (const t of threads) {
      const from = t.messages.find((m) => m.from.email !== 'you@example.com')?.from;
      if (!from) continue;
      const prev = map.get(from.email);
      map.set(from.email, { c: from, unread: (prev?.unread ?? false) || t.unread });
    }
    return [...map.values()].sort((a, b) => Number(b.unread) - Number(a.unread)).slice(0, 14);
  }, [threads]);
  if (!people.length) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.people}>
      {people.map(({ c, unread }) => {
        const active = sender === c.email;
        return (
          <Pressable
            key={c.email}
            onPress={() => {
              haptics.tick();
              setSender(active ? null : c.email);
            }}
            style={[styles.person, { opacity: sender && !active ? 0.45 : 1 }]}
            accessibilityRole="button"
            accessibilityLabel={`${c.name}${unread ? ', has unread mail' : ''}. Show only mail from ${c.name}`}
            accessibilityState={{ selected: active }}
          >
            <Avatar contact={c} size={56} dark={p.dark} ring ringColor={active ? p.accent2 : unread ? p.accent : p.border} />
            <Text style={[styles.personName, { color: p.text }]} numberOfLines={1}>
              {c.name.split(' ')[0]}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function GalleryInbox() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const motion = useMotion();
  const density = useSettings((s) => s.density);
  const threads = useMail((s) => s.threads);
  const view = useUi((s) => s.view);
  const setView = useUi((s) => s.setView);
  const sender = useUi((s) => s.sender);
  const setSender = useUi((s) => s.setSender);
  const [picker, setPicker] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const list = useMemo(() => {
    const base = selectView(threads, view);
    return sender ? base.filter((t) => t.messages.some((m) => m.from.email === sender)) : base;
  }, [threads, view, sender]);
  const inboxThreads = useMemo(() => selectView(threads, 'inbox'), [threads]);
  const unreadCount = inboxThreads.filter((t) => t.unread).length;

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
      haptics.success();
      showToast({ message: 'You’re up to date', icon: 'checkmark-circle-outline' });
    }, 900);
  };

  const header = (
    <View>
      {view === 'inbox' ? <PeopleRow threads={inboxThreads} p={p} /> : null}
      {sender ? (
        <Pressable onPress={() => setSender(null)} style={[styles.filter, { backgroundColor: p.surfaceAlt }]}>
          <Text style={{ color: p.text, fontWeight: '600' }}>Showing one sender</Text>
          <Ionicons name="close-circle" size={18} color={p.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <View style={[styles.top, { paddingTop: insets.top + 6, backgroundColor: p.bg }]}>
        <Pressable
          onPress={() => {
            haptics.tick();
            setPicker((v) => !v);
          }}
          style={styles.titleBtn}
          accessibilityRole="button"
          accessibilityLabel={`${VIEW_LABELS[view]}. Change folder`}
        >
          <Text style={[styles.title, { color: p.text }]}>{VIEW_LABELS[view]}</Text>
          <Ionicons name={picker ? 'chevron-up' : 'chevron-down'} size={18} color={p.text} />
          {view === 'inbox' && unreadCount ? (
            <View style={[styles.badge, { backgroundColor: p.accent2 }]}>
              <Text style={styles.badgeText}>{unreadCount}</Text>
            </View>
          ) : null}
        </Pressable>
        <View style={{ flex: 1 }} />
        <IconButton name="create-outline" color={p.text} size={24} label="Compose" onPress={() => router.push('/compose')} />
      </View>
      {picker ? (
        <Animated.View entering={motion ? FadeInDown.duration(180) : undefined} exiting={motion ? FadeOut.duration(120) : undefined} style={[styles.picker, { backgroundColor: p.surface, borderColor: p.border, top: insets.top + 52 }]}>
          {FOLDERS.map((f) => (
            <Pressable
              key={f}
              onPress={() => {
                haptics.tick();
                setView(f);
                setPicker(false);
              }}
              style={({ pressed }) => [styles.pickerRow, { backgroundColor: pressed ? p.surfaceAlt : 'transparent' }]}
            >
              <Text style={{ color: p.text, fontSize: 16, fontWeight: f === view ? '700' : '400' }}>{VIEW_LABELS[f]}</Text>
              {f === view ? <Ionicons name="checkmark" size={18} color={p.accent} /> : null}
            </Pressable>
          ))}
        </Animated.View>
      ) : null}

      <Animated.FlatList
        data={list}
        keyExtractor={(t) => t.id}
        ListHeaderComponent={header}
        renderItem={({ item }) => (
          <Animated.View exiting={motion ? FadeOut.duration(160) : undefined} entering={motion ? FadeIn.duration(200) : undefined}>
            <GalleryCard thread={item} p={p} immersive={density === 'immersive'} />
          </Animated.View>
        )}
        itemLayoutAnimation={motion ? LinearTransition.springify().damping(20) : undefined}
        contentContainerStyle={{ paddingBottom: insets.bottom + 96 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={p.accent} colors={[p.accent]} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="sparkles-outline" size={40} color={p.accent} />
            <Text style={[styles.emptyTitle, { color: p.text }]}>All clear</Text>
            <Text style={{ color: p.textMuted, textAlign: 'center' }}>Nothing in {VIEW_LABELS[view]} right now.</Text>
          </View>
        }
      />

      <View style={[styles.bar, { paddingBottom: insets.bottom + 6, backgroundColor: p.surface, borderColor: p.border }]}>
        {(
          [
            ['inbox', 'home', 'home-outline', 'Inbox'],
            ['starred', 'star', 'star-outline', 'Starred'],
          ] as const
        ).map(([v, on, off, label]) => (
          <IconButton key={v} name={view === v ? on : off} color={p.text} size={26} label={label} onPress={() => { haptics.tick(); setView(v); }} />
        ))}
        <Pressable
          onPress={() => {
            haptics.impact('light');
            router.push('/compose');
          }}
          style={[styles.composeBtn, { borderColor: p.text }]}
          accessibilityRole="button"
          accessibilityLabel="Compose new email"
        >
          <Ionicons name="add" size={24} color={p.text} />
        </Pressable>
        <IconButton name={view === 'saved' ? 'bookmark' : 'bookmark-outline'} color={p.text} size={25} label="Saved" onPress={() => { haptics.tick(); setView('saved'); }} />
        <IconButton name="person-circle-outline" color={p.text} size={27} label="Settings" onPress={() => router.push('/settings')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 6, zIndex: 2 },
  titleBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6 },
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  badge: { borderRadius: 10, paddingHorizontal: 7, paddingVertical: 2, marginLeft: 2 },
  badgeText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  picker: { position: 'absolute', left: 12, width: 220, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, paddingVertical: 6, zIndex: 10, elevation: 8, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } },
  pickerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  people: { paddingHorizontal: 12, paddingVertical: 10, gap: 12 },
  person: { alignItems: 'center', width: 72 },
  personName: { fontSize: 12, marginTop: 6 },
  filter: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', marginHorizontal: 16, marginBottom: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  cardWrap: { marginHorizontal: 12, marginVertical: 6, borderRadius: 22 },
  card: { borderRadius: 22, padding: 14, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { fontSize: 15, fontWeight: '700' },
  dot: { width: 9, height: 9, borderRadius: 5 },
  subject: { fontSize: 17, marginTop: 12, lineHeight: 22 },
  snippet: { fontSize: 14, lineHeight: 20, marginTop: 4 },
  mosaic: { flexDirection: 'row', gap: 6, height: 200, marginTop: 12 },
  mosaicMain: { flex: 2, borderRadius: 14 },
  mosaicSide: { flex: 1, gap: 6 },
  more: { backgroundColor: 'rgba(0,0,0,0.35)', borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  moreText: { color: '#fff', fontWeight: '800', fontSize: 20 },
  compactAtt: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  cardActions: { flexDirection: 'row', alignItems: 'center', marginTop: 8, marginHorizontal: -6 },
  burst: { position: 'absolute', alignSelf: 'center', top: '30%' },
  empty: { alignItems: 'center', gap: 8, paddingTop: 80, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 20, fontWeight: '700' },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth },
  composeBtn: { width: 36, height: 36, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
