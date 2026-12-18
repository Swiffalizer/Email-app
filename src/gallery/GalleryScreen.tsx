// Gallery: the default browsing view. A responsive masonry grid of adaptive
// cards with pull to refresh and multi-select. Tapping a card opens Stream on
// top of this screen, so the grid keeps its scroll position.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton } from '@/components/bits';
import { useMail, VIEW_LABELS, type MailView } from '@/core/mailStore';
import type { Thread } from '@/core/types';
import { useUi } from '@/core/uiStore';
import { performBulk } from '@/interaction/actions';
import { haptics } from '@/interaction/haptics';
import { useMotion } from '@/interaction/motion';
import { useSelection } from '@/interaction/stream';
import { showToast } from '@/interaction/toast';
import { usePalette } from '@/theme/theme';
import { estimateCardHeight, GalleryCard } from './GalleryCard';
import { useGalleryList } from './useGalleryList';

const VIEWS: MailView[] = ['inbox', 'starred', 'saved', 'snoozed', 'archive', 'sent', 'trash'];
const GAP = 12;
const PAD = 12;

export function GalleryScreen() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const motion = useMotion();
  const { width } = useWindowDimensions();
  const view = useUi((s) => s.view);
  const setView = useUi((s) => s.setView);
  const list = useGalleryList();
  const selecting = useSelection((s) => s.active);
  const selected = useSelection((s) => s.ids);
  const [refreshing, setRefreshing] = useState(false);

  const columns = width >= 1000 ? 4 : width >= 680 ? 3 : 2;
  const colWidth = Math.floor((Math.min(width, 1200) - PAD * 2 - GAP * (columns - 1)) / columns);

  // Masonry: each card goes into the currently shortest column.
  const cols = useMemo(() => {
    const out: Thread[][] = Array.from({ length: columns }, () => []);
    const heights = new Array(columns).fill(0);
    for (const t of list) {
      let i = 0;
      for (let c = 1; c < columns; c++) if (heights[c] < heights[i] - 1) i = c;
      out[i].push(t);
      heights[i] += estimateCardHeight(t, colWidth) + GAP;
    }
    return out;
  }, [list, columns, colWidth]);

  const unread = list.filter((t) => t.unread).length;

  const onRefresh = async () => {
    setRefreshing(true);
    haptics.tick();
    const n = await useMail.getState().refresh();
    setRefreshing(false);
    if (n) {
      haptics.success();
      showToast({ message: n === 1 ? '1 new email' : `${n} new emails`, icon: 'mail-outline' });
    } else {
      showToast({ message: 'You are all caught up', icon: 'checkmark-done-outline' });
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        {selecting ? (
          <>
            <Text style={[styles.title, styles.selTitle, { color: p.text }]} numberOfLines={1} accessibilityLiveRegion="polite">
              {selected.length} selected
            </Text>
            <Pressable
              onPress={() => {
                haptics.tick();
                useSelection.getState().setAll(selected.length === list.length ? [] : list.map((t) => t.id));
              }}
              accessibilityRole="button"
              hitSlop={8}
            >
              <Text style={{ color: p.accent, fontWeight: '700' }}>{selected.length === list.length ? 'Clear' : 'Select all'}</Text>
            </Pressable>
            <Pressable onPress={() => useSelection.getState().clear()} accessibilityRole="button" hitSlop={8} style={{ marginLeft: 16 }}>
              <Text style={{ color: p.text, fontWeight: '700' }}>Done</Text>
            </Pressable>
          </>
        ) : (
          <>
            <View style={styles.titleBlock}>
              <Text style={[styles.title, { color: p.text }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} accessibilityRole="header">
                {VIEW_LABELS[view]}
              </Text>
              <Text style={[styles.stats, { color: p.textMuted }]} numberOfLines={1}>
                {list.length.toLocaleString()} {list.length === 1 ? 'email' : 'emails'}
                {unread ? ` · ${unread.toLocaleString()} unread` : ''}
              </Text>
            </View>
            <IconButton
              name="checkmark-circle-outline"
              color={p.text}
              label="Select emails"
              onPress={() => useSelection.getState().start()}
            />
            <IconButton
              name="create-outline"
              color={p.text}
              label="Compose"
              onPress={() => router.push({ pathname: '/compose', params: { mode: 'new' } })}
            />
            <IconButton name="settings-outline" color={p.text} label="Settings" onPress={() => router.push('/settings')} />
          </>
        )}
      </View>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {VIEWS.map((v) => {
            const on = v === view;
            return (
              <Pressable
                key={v}
                onPress={() => {
                  if (on) return;
                  haptics.tick();
                  useSelection.getState().clear();
                  setView(v);
                }}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                style={[styles.chip, { backgroundColor: on ? p.text : p.surface, borderColor: p.border }]}
              >
                <Text style={{ color: on ? p.bg : p.text, fontWeight: '600', fontSize: 13 }}>{VIEW_LABELS[v]}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: PAD, paddingBottom: insets.bottom + (selecting ? 110 : 40), alignItems: 'center' }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={p.accent} colors={[p.accent]} />}
        scrollEventThrottle={16}
      >
        {list.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="sparkles-outline" size={40} color={p.textMuted} />
            <Text style={[styles.emptyTitle, { color: p.text }]}>Nothing here</Text>
            <Text style={{ color: p.textMuted, textAlign: 'center' }}>
              {view === 'inbox' ? 'You are all caught up. Pull down to check for new mail.' : `No emails in ${VIEW_LABELS[view]}.`}
            </Text>
          </View>
        ) : (
          <View style={{ flexDirection: 'row', gap: GAP, alignItems: 'flex-start' }}>
            {cols.map((col, i) => (
              <View key={i} style={{ width: colWidth }}>
                {col.map((t) => (
                  <GalleryCard key={t.id} thread={t} width={colWidth} p={p} selecting={selecting} selected={selected.includes(t.id)} />
                ))}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
      {selecting ? (
        <Animated.View
          entering={motion ? SlideInDown.springify().damping(20) : FadeIn}
          exiting={motion ? SlideOutDown.duration(160) : FadeOut}
          style={[styles.selBar, { backgroundColor: p.surface, borderColor: p.border, bottom: insets.bottom + 12 }]}
        >
          {(
            [
              ['archive', 'archive-outline', 'Archive'],
              ['delete', 'trash-outline', 'Delete'],
              ['star', 'star-outline', 'Star'],
              ['read', 'mail-open-outline', 'Read'],
              ['unread', 'mail-unread-outline', 'Unread'],
            ] as const
          ).map(([a, icon, label]) => (
            <Pressable
              key={a}
              disabled={!selected.length}
              onPress={() => {
                performBulk(a, selected);
                if (a === 'archive' || a === 'delete') useSelection.getState().clear();
              }}
              accessibilityRole="button"
              accessibilityLabel={`${label} selected`}
              style={({ pressed }) => [styles.selBtn, { opacity: !selected.length ? 0.35 : pressed ? 0.6 : 1 }]}
            >
              <Ionicons name={icon} size={22} color={a === 'delete' ? p.danger : p.text} />
              <Text style={{ color: p.textMuted, fontSize: 11 }}>{label}</Text>
            </Pressable>
          ))}
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 8, gap: 4, minHeight: 56 },
  // Title and stats stack in a column that shrinks before the icons do, so long counts never overlap.
  titleBlock: { flex: 1, minWidth: 0, gap: 2, paddingRight: 8 },
  title: { fontSize: 30, lineHeight: 36, fontWeight: '800', letterSpacing: -0.5 },
  selTitle: { flex: 1, fontSize: 22, lineHeight: 28 },
  stats: { fontSize: 13, lineHeight: 18 },
  chips: { paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, borderWidth: StyleSheet.hairlineWidth },
  empty: { alignItems: 'center', gap: 8, paddingTop: 80, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 20, fontWeight: '700' },
  selBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 14,
    elevation: 8,
  },
  selBtn: { alignItems: 'center', gap: 2, minWidth: 54 },
});
