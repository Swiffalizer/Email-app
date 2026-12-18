// Conversation view shared by every preset's reader. Older messages collapse
// to one line; tap to expand. Images open a pinch-to-zoom viewer.
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { ME, type Attachment, type Thread } from '@/core/types';
import { haptics } from '@/interaction/haptics';
import { useMotion } from '@/interaction/motion';
import type { Palette } from '@/theme/palette';
import { AttachmentViewer } from './AttachmentViewer';
import { Avatar, FileChip, fullDate, PhotoTile, timeAgo } from './bits';

type Props = {
  thread: Thread;
  p: Palette;
  /** Extra space at the bottom for a floating action bar. */
  bottomInset?: number;
  header?: React.ReactNode;
};

export function ThreadView({ thread, p, bottomInset = 0, header }: Props) {
  const motion = useMotion();
  const last = thread.messages.length - 1;
  const [open, setOpen] = useState<Record<string, boolean>>({ [thread.messages[last].id]: true });
  const [viewer, setViewer] = useState<{ items: Attachment[]; index: number } | null>(null);

  return (
    <>
      <ScrollView contentContainerStyle={{ paddingBottom: bottomInset + 24 }}>
        {header}
        <Text style={[styles.subject, { color: p.text }]} accessibilityRole="header">
          {thread.subject}
        </Text>
        {thread.messages.length > 1 ? (
          <Text style={[styles.count, { color: p.textMuted }]}>{thread.messages.length} messages in this conversation</Text>
        ) : null}
        {thread.messages.map((m, i) => {
          const expanded = !!open[m.id] || i === last;
          const images = (m.attachments ?? []).filter((a) => a.kind === 'image');
          const files = (m.attachments ?? []).filter((a) => a.kind !== 'image');
          const fromMe = m.from.email === ME.email;
          return (
            <Animated.View
              key={m.id}
              layout={motion ? LinearTransition.springify().damping(20) : undefined}
              entering={motion && fromMe ? FadeIn.duration(250) : undefined}
              style={[
                styles.message,
                { borderColor: p.border, backgroundColor: fromMe ? p.surfaceAlt : p.surface },
              ]}
            >
              <Pressable
                onPress={() => {
                  if (i === last) return;
                  haptics.tick();
                  setOpen((o) => ({ ...o, [m.id]: !o[m.id] }));
                }}
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                accessibilityHint={i === last ? undefined : expanded ? 'Collapse message' : 'Expand message'}
                style={styles.msgHeader}
              >
                <Avatar contact={m.from} size={34} dark={p.dark} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.from, { color: p.text }]} numberOfLines={1}>
                    {fromMe ? 'You' : m.from.name}
                  </Text>
                  <Text style={{ color: p.textMuted, fontSize: 12 }} numberOfLines={1}>
                    {expanded ? `to ${m.to.map((t) => (t.email === ME.email ? 'you' : t.name)).join(', ')} · ${fullDate(m.date)}` : m.body}
                  </Text>
                </View>
                {!expanded ? <Text style={{ color: p.textMuted, fontSize: 12 }}>{timeAgo(m.date)}</Text> : null}
              </Pressable>
              {expanded ? (
                <View>
                  <Text style={[styles.body, { color: p.text }]} selectable>
                    {m.body}
                  </Text>
                  {images.length ? (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingTop: 12 }}>
                      {images.map((a, idx) => (
                        <Pressable
                          key={a.id}
                          onPress={() => {
                            haptics.impact('light');
                            setViewer({ items: images, index: idx });
                          }}
                          accessibilityRole="imagebutton"
                          accessibilityLabel={`Open image ${a.name}`}
                        >
                          <PhotoTile att={a} dark={p.dark} style={{ width: 150, height: 150, borderRadius: 14 }} />
                        </Pressable>
                      ))}
                    </ScrollView>
                  ) : null}
                  {files.length ? (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 12 }}>
                      {files.map((a) => (
                        <FileChip key={a.id} att={a} text={p.text} muted={p.textMuted} surface={p.surfaceAlt} />
                      ))}
                    </View>
                  ) : null}
                </View>
              ) : null}
            </Animated.View>
          );
        })}
        <View style={styles.privacy}>
          <Ionicons name="shield-checkmark-outline" size={14} color={p.textMuted} />
          <Text style={{ color: p.textMuted, fontSize: 12 }}>Remote images and trackers blocked</Text>
        </View>
      </ScrollView>
      {viewer ? <AttachmentViewer items={viewer.items} startIndex={viewer.index} onClose={() => setViewer(null)} dark={p.dark} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  subject: { fontSize: 22, fontWeight: '700', paddingHorizontal: 16, paddingTop: 8, lineHeight: 28 },
  count: { fontSize: 13, paddingHorizontal: 16, paddingTop: 4 },
  message: { marginHorizontal: 12, marginTop: 12, padding: 14, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth },
  msgHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  from: { fontSize: 15, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 23, paddingTop: 12 },
  privacy: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingTop: 20 },
});
