import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { Pressable } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Thread } from '@/core/types';
import { performAction } from '@/interaction/actions';
import type { ActionId } from '@/interaction/gestures';
import type { Palette } from '@/theme/palette';

/** Reader toolbar: every action as a labelled button. */
export function ActionBar({ thread, p, onLeave }: { thread: Thread; p: Palette; onLeave?: () => void }) {
  const insets = useSafeAreaInsets();
  const items: { a: ActionId; icon: string; label: string; color?: string }[] = [
    { a: 'reply', icon: 'arrow-undo-outline', label: 'Reply' },
    { a: 'forward', icon: 'arrow-redo-outline', label: 'Forward' },
    { a: 'star', icon: thread.starred ? 'star' : 'star-outline', label: thread.starred ? 'Starred' : 'Star', color: thread.starred ? p.star : undefined },
    { a: 'bookmark', icon: thread.bookmarked ? 'bookmark' : 'bookmark-outline', label: thread.bookmarked ? 'Saved' : 'Save', color: thread.bookmarked ? p.accent : undefined },
    { a: 'archive', icon: 'archive-outline', label: thread.folder === 'archive' ? 'Unarchive' : 'Archive' },
    { a: 'delete', icon: 'trash-outline', label: thread.folder === 'trash' ? 'Restore' : 'Delete', color: thread.folder === 'trash' ? undefined : p.danger },
  ];
  return (
    <View style={[styles.bar, { backgroundColor: p.surface, borderColor: p.border, paddingBottom: insets.bottom + 6 }]}>
      {items.map((it) => (
        <Pressable
          key={it.a}
          onPress={() => {
            performAction(it.a, thread.id);
            if (it.a === 'archive' || it.a === 'delete') onLeave?.();
          }}
          style={styles.item}
          accessibilityRole="button"
          accessibilityLabel={it.label}
        >
          <Ionicons name={it.icon as never} size={22} color={it.color ?? p.text} />
          <Text style={[styles.label, { color: it.color ?? p.textMuted }]}>{it.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', justifyContent: 'space-around', paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth },
  item: { alignItems: 'center', minWidth: 52, paddingVertical: 2 },
  label: { fontSize: 11, marginTop: 2 },
});
