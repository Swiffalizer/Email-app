// Gallery reader: swipe sideways between emails, like paging through posts.
import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { FlatList, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionBar } from '@/components/ActionBar';
import { Avatar, IconButton } from '@/components/bits';
import { ThreadView } from '@/components/ThreadView';
import { selectView, useMail } from '@/core/mailStore';
import { counterpart } from '@/core/types';
import { useUi } from '@/core/uiStore';
import { haptics } from '@/interaction/haptics';
import { usePalette } from '@/presets/usePreset';

export function GalleryReader({ threadId }: { threadId: string }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const threads = useMail((s) => s.threads);
  const view = useUi((s) => s.view);
  const setUnread = useMail((s) => s.setUnread);
  const listRef = useRef<FlatList<string>>(null);

  // Snapshot the order on open so pages don't jump when one is archived.
  const ids = useMemo(() => {
    const list = selectView(useMail.getState().threads, view).map((t) => t.id);
    return list.includes(threadId) ? list : [threadId, ...list];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [index, setIndex] = useState(Math.max(0, ids.indexOf(threadId)));
  const byId = useMemo(() => new Map(threads.map((t) => [t.id, t])), [threads]);
  const current = byId.get(ids[index]);
  const other = current ? counterpart(current) : undefined;

  const goNextOrBack = () => {
    if (index < ids.length - 1) {
      listRef.current?.scrollToIndex({ index: index + 1, animated: true });
    } else {
      router.back();
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <View style={[styles.top, { paddingTop: insets.top + 4, borderColor: p.border }]}>
        <IconButton name="chevron-back" color={p.text} size={28} label="Back to inbox" onPress={() => router.back()} />
        {other ? <Avatar contact={other} size={30} dark={p.dark} /> : null}
        <Text style={[styles.who, { color: p.text }]} numberOfLines={1}>
          {other?.name ?? ''}
        </Text>
        <Text style={{ color: p.textMuted, fontSize: 13 }}>
          {index + 1} of {ids.length}
        </Text>
      </View>
      <FlatList
        ref={listRef}
        data={ids}
        horizontal
        pagingEnabled
        initialScrollIndex={index}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        keyExtractor={(id) => id}
        showsHorizontalScrollIndicator={false}
        windowSize={3}
        onMomentumScrollEnd={(e) => {
          const i = Math.round(e.nativeEvent.contentOffset.x / width);
          if (i !== index) {
            setIndex(i);
            haptics.tick();
            const t = byId.get(ids[i]);
            if (t?.unread) setUnread(t.id, false);
          }
        }}
        renderItem={({ item }) => {
          const t = byId.get(item);
          return <View style={{ width }}>{t ? <ThreadView thread={t} p={p} bottomInset={80 + insets.bottom} /> : null}</View>;
        }}
      />
      {current ? <ActionBar thread={current} p={p} onLeave={goNextOrBack} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8, paddingBottom: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  who: { flex: 1, fontSize: 16, fontWeight: '700' },
});
