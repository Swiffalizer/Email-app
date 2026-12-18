// Long-press menu. Lists every action, so anything a gesture does can also be
// done by tapping, which keeps the app usable without gestures.
import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMail, useThread } from '@/core/mailStore';
import { performAction, snoozeThread, SNOOZE_OPTIONS, useActionSheet } from '@/interaction/actions';
import { useStream } from '@/interaction/stream';
import { ACTION_ICONS, type ActionId } from '@/interaction/gestures';
import { usePalette } from '@/theme/theme';

export function ActionSheetHost() {
  const threadId = useActionSheet((s) => s.threadId);
  const close = useActionSheet((s) => s.close);
  const mode = useActionSheet((s) => s.mode);
  const streamId = useStream((s) => s.openId);
  const thread = useThread(threadId ?? undefined);
  const p = usePalette();
  const insets = useSafeAreaInsets();
  if (!threadId || !thread) return null;

  const inStream = streamId === threadId;
  const items: { action: ActionId; label: string; icon?: string; danger?: boolean }[] = [
    ...(inStream ? [] : [{ action: 'open' as const, label: 'Open in Stream' }]),
    { action: 'reply', label: 'Reply' },
    { action: 'forward', label: 'Forward' },
    { action: 'star', label: thread.starred ? 'Remove star' : 'Star', icon: thread.starred ? 'star-outline' : 'star' },
    { action: 'bookmark', label: thread.bookmarked ? 'Remove from Saved' : 'Save for later' },
    { action: 'toggleRead', label: thread.unread ? 'Mark as read' : 'Mark as unread' },
    { action: 'snooze', label: thread.snoozedUntil ? 'Change snooze' : 'Snooze' },
    ...(streamId ? [] : [{ action: 'select' as const, label: 'Select multiple' }]),
    { action: 'archive', label: thread.folder === 'archive' ? 'Move to Inbox' : 'Archive' },
    { action: 'delete', label: thread.folder === 'trash' ? 'Restore from Trash' : 'Delete', danger: thread.folder !== 'trash' },
  ];

  return (
    <Modal visible transparent animationType="slide" onRequestClose={close}>
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: p.overlay }]} onPress={close} accessibilityLabel="Close menu" />
      <View style={[styles.sheet, { backgroundColor: p.surface, paddingBottom: insets.bottom + 12 }]}>
        <View style={[styles.grabber, { backgroundColor: p.border }]} />
        <Text style={[styles.title, { color: p.textMuted }]} numberOfLines={1}>
          {thread.subject}
        </Text>
        {mode === 'snooze'
          ? SNOOZE_OPTIONS.map((o) => (
              <Pressable
                key={o.id}
                onPress={() => {
                  close();
                  snoozeThread(thread.id, o);
                }}
                style={({ pressed }) => [styles.row, { backgroundColor: pressed ? p.surfaceAlt : 'transparent' }]}
                accessibilityRole="button"
              >
                <Ionicons name="time-outline" size={22} color={p.text} />
                <Text style={[styles.label, { color: p.text, flex: 1 }]}>{o.label}</Text>
                <Text style={{ color: p.textMuted }}>{o.detail}</Text>
              </Pressable>
            ))
          : items.map((it) => (
              <Pressable
                key={it.action}
                onPress={() => {
                  close();
                  // Let the sheet start closing before the next sheet or screen.
                  setTimeout(() => performAction(it.action, thread.id), it.action === 'snooze' ? 280 : 60);
                }}
                style={({ pressed }) => [styles.row, { backgroundColor: pressed ? p.surfaceAlt : 'transparent' }]}
                accessibilityRole="button"
              >
                <Ionicons name={(it.icon ?? ACTION_ICONS[it.action]) as never} size={22} color={it.danger ? p.danger : p.text} />
                <Text style={[styles.label, { color: it.danger ? p.danger : p.text }]}>{it.label}</Text>
              </Pressable>
            ))}
        {mode === 'snooze' && thread.snoozedUntil ? (
          <Pressable
            onPress={() => {
              close();
              useMail.getState().snooze(thread.id, undefined);
            }}
            style={({ pressed }) => [styles.row, { backgroundColor: pressed ? p.surfaceAlt : 'transparent' }]}
            accessibilityRole="button"
          >
            <Ionicons name="close-circle-outline" size={22} color={p.text} />
            <Text style={[styles.label, { color: p.text }]}>Unsnooze now</Text>
          </Pressable>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 8 },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, marginBottom: 8 },
  title: { paddingHorizontal: 20, paddingBottom: 8, fontSize: 13, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 20, paddingVertical: 14 },
  label: { fontSize: 17 },
});
