// Stream reader: the full conversation slides up over the feed as a sheet.
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionBar } from '@/components/ActionBar';
import { IconButton } from '@/components/bits';
import { ThreadView } from '@/components/ThreadView';
import { useThread } from '@/core/mailStore';
import { usePalette } from '@/presets/usePreset';

export function StreamReader({ threadId }: { threadId: string }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const thread = useThread(threadId);
  if (!thread) return <View style={{ flex: 1, backgroundColor: p.bg }} />;
  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <View style={[styles.top, { paddingTop: Math.max(insets.top, 12) }]}>
        <View style={[styles.grabber, { backgroundColor: p.border }]} />
        <View style={styles.row}>
          <IconButton name="chevron-down" color={p.text} size={28} label="Close" onPress={() => router.back()} />
          <Text style={[styles.title, { color: p.textMuted }]}>Conversation</Text>
          <View style={{ width: 40 }} />
        </View>
      </View>
      <ThreadView thread={thread} p={p} bottomInset={80 + insets.bottom} />
      <ActionBar thread={thread} p={p} onLeave={() => router.back()} />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: 'center' },
  grabber: { width: 40, height: 5, borderRadius: 3, marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', alignSelf: 'stretch', paddingHorizontal: 8 },
  title: { fontSize: 14, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
});
