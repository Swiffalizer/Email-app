// Stream's quick actions: a slim floating bar that stays out of the way of the
// message. Destructive actions show an Undo toast; More opens the full menu
// (mark unread, snooze, save and the rest).
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Pressable } from 'react-native-gesture-handler';
import { performAction } from '@/interaction/actions';
import type { ActionId } from '@/interaction/gestures';
import { haptics } from '@/interaction/haptics';
import type { Thread } from '@/core/types';
import type { Palette } from '@/theme/palette';

type Item = { key: string; icon: string; label: string; run: () => void; color?: string };

export function QuickActions({ thread, p, bottom }: { thread: Thread; p: Palette; bottom: number }) {
  const act = (a: ActionId) => () => performAction(a, thread.id);
  const items: Item[] = [
    { key: 'reply', icon: 'arrow-undo-outline', label: 'Reply', run: act('reply') },
    {
      key: 'replyAll',
      icon: 'arrow-undo-circle-outline',
      label: 'Reply all',
      run: () => {
        haptics.impact('light');
        router.push({ pathname: '/compose', params: { mode: 'reply', threadId: thread.id, all: '1' } });
      },
    },
    { key: 'forward', icon: 'arrow-redo-outline', label: 'Forward', run: act('forward') },
    {
      key: 'star',
      icon: thread.starred ? 'star' : 'star-outline',
      label: thread.starred ? 'Remove star' : 'Star',
      run: act('star'),
      color: thread.starred ? p.star : undefined,
    },
    { key: 'archive', icon: 'archive-outline', label: thread.folder === 'archive' ? 'Move to Inbox' : 'Archive', run: act('archive') },
    {
      key: 'delete',
      icon: 'trash-outline',
      label: thread.folder === 'trash' ? 'Restore' : 'Delete',
      run: act('delete'),
      color: p.danger,
    },
    { key: 'more', icon: 'ellipsis-horizontal', label: 'More options', run: act('menu') },
  ];
  return (
    <View
      style={[styles.bar, { bottom, backgroundColor: p.dark ? 'rgba(30,29,36,0.94)' : 'rgba(255,255,255,0.96)', borderColor: p.border }]}
    >
      {items.map((it) => (
        <Pressable
          key={it.key}
          onPress={it.run}
          accessibilityRole="button"
          accessibilityLabel={it.label}
          hitSlop={4}
          style={({ pressed }) => [styles.btn, { opacity: pressed ? 0.5 : 1 }]}
        >
          <Ionicons name={it.icon as never} size={22} color={it.color ?? p.text} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 2,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 26,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  btn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
