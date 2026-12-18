// Compose, reply, reply-all and forward. Sending writes to the local mailbox.
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '@/components/bits';
import { useMail, useThread } from '@/core/mailStore';
import { CONTACTS } from '@/core/mockData';
import { lastMessage, ME, threadAttachments, type Contact } from '@/core/types';
import { haptics } from '@/interaction/haptics';
import { showToast } from '@/interaction/toast';
import { usePalette } from '@/presets/usePreset';

type Mode = 'new' | 'reply' | 'forward';

const ALL_CONTACTS = Object.values(CONTACTS);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function prefixed(prefix: string, subject: string) {
  return subject.toLowerCase().startsWith(prefix.toLowerCase()) ? subject : `${prefix} ${subject}`;
}

export default function ComposeScreen() {
  const params = useLocalSearchParams<{ mode?: string; threadId?: string }>();
  const mode: Mode = params.mode === 'reply' || params.mode === 'forward' ? params.mode : 'new';
  const thread = useThread(params.threadId);
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { sendNew, sendReply, sendForward } = useMail.getState();

  const last = thread ? lastMessage(thread) : undefined;
  const replyTarget = last ? (last.from.email === ME.email ? last.to[0] : last.from) : undefined;
  const participants = useMemo(() => {
    if (!thread) return [];
    const m = new Map<string, Contact>();
    thread.messages.forEach((msg) =>
      [msg.from, ...msg.to, ...(msg.cc ?? [])].forEach((c) => c.email !== ME.email && m.set(c.email, c)),
    );
    return [...m.values()];
  }, [thread]);

  const [to, setTo] = useState<Contact[]>([]);
  const [query, setQuery] = useState('');
  const [replyAll, setReplyAll] = useState(false);
  const [subject, setSubject] = useState(() =>
    thread ? (mode === 'forward' ? prefixed('Fwd:', thread.subject) : prefixed('Re:', thread.subject)) : '',
  );
  const [body, setBody] = useState(() =>
    mode === 'forward' && last
      ? `\n\n---------- Forwarded message ----------\nFrom: ${last.from.name} <${last.from.email}>\nSubject: ${thread?.subject}\n\n${last.body}`
      : '',
  );
  const [error, setError] = useState<string | null>(null);

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return ALL_CONTACTS.filter(
      (c) => !to.some((t) => t.email === c.email) && (c.name.toLowerCase().includes(q) || c.email.includes(q)),
    ).slice(0, 5);
  }, [query, to]);

  const recipients = (): Contact[] => {
    const typed = query.trim();
    const extra = EMAIL_RE.test(typed) ? [{ name: typed, email: typed, hue: 210 }] : [];
    return [...to, ...extra];
  };

  const dirty = body.trim().length > 0 || (mode === 'new' && (subject.trim().length > 0 || to.length > 0));

  const close = () => {
    if (!dirty || Platform.OS === 'web') return router.back();
    Alert.alert('Discard this draft?', undefined, [
      { text: 'Keep writing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: () => router.back() },
    ]);
  };

  const send = () => {
    if (mode === 'reply' && thread) {
      if (!body.trim()) return fail('Write a reply first.');
      sendReply(thread.id, body.trim(), replyAll);
    } else {
      const rcpt = recipients();
      if (!rcpt.length) return fail('Add at least one recipient.');
      if (mode === 'forward' && thread) sendForward(thread.id, { to: rcpt, subject, body: body.trim() });
      else {
        if (!body.trim() && !subject.trim()) return fail('Add a subject or a message.');
        sendNew({ to: rcpt, subject, body: body.trim() });
      }
    }
    haptics.success();
    showToast({ message: 'Sent', icon: 'paper-plane' });
    router.back();
  };

  const fail = (msg: string) => {
    haptics.error();
    setError(msg);
  };

  const title = mode === 'reply' ? 'Reply' : mode === 'forward' ? 'Forward' : 'New message';

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: p.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.top, { paddingTop: Platform.OS === 'ios' ? 14 : insets.top + 8, borderColor: p.border }]}>
        <Pressable onPress={close} hitSlop={10} accessibilityRole="button">
          <Text style={{ color: p.text, fontSize: 16 }}>Cancel</Text>
        </Pressable>
        <Text style={[styles.title, { color: p.text }]}>{title}</Text>
        <Pressable
          onPress={send}
          style={[styles.send, { backgroundColor: p.accent }]}
          accessibilityRole="button"
          accessibilityLabel="Send"
        >
          <Ionicons name="paper-plane" size={16} color={p.accentText} />
          <Text style={{ color: p.accentText, fontWeight: '700' }}>Send</Text>
        </Pressable>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }}>
        {mode === 'reply' ? (
          <View style={[styles.field, { borderColor: p.border }]}>
            <Text style={[styles.label, { color: p.textMuted }]}>To</Text>
            <View style={styles.chips}>
              {(replyAll ? participants : replyTarget ? [replyTarget] : []).map((c) => (
                <View key={c.email} style={[styles.chip, { backgroundColor: p.surfaceAlt }]}>
                  <Avatar contact={c} size={20} dark={p.dark} />
                  <Text style={{ color: p.text }}>{c.name}</Text>
                </View>
              ))}
            </View>
            {participants.length > 1 ? (
              <View style={styles.replyAll}>
                <Text style={{ color: p.textMuted, fontSize: 13 }}>All</Text>
                <Switch
                  value={replyAll}
                  onValueChange={(v) => {
                    haptics.tick();
                    setReplyAll(v);
                  }}
                  trackColor={{ true: p.accent }}
                  accessibilityLabel="Reply all"
                />
              </View>
            ) : null}
          </View>
        ) : (
          <View style={[styles.field, { borderColor: p.border, flexWrap: 'wrap' }]}>
            <Text style={[styles.label, { color: p.textMuted }]}>To</Text>
            {to.map((c) => (
              <Pressable
                key={c.email}
                onPress={() => setTo((x) => x.filter((y) => y.email !== c.email))}
                style={[styles.chip, { backgroundColor: p.surfaceAlt }]}
                accessibilityLabel={`Remove ${c.name}`}
              >
                <Avatar contact={c} size={20} dark={p.dark} />
                <Text style={{ color: p.text }}>{c.name}</Text>
                <Ionicons name="close" size={14} color={p.textMuted} />
              </Pressable>
            ))}
            <TextInput
              value={query}
              onChangeText={(v) => {
                setQuery(v);
                setError(null);
              }}
              placeholder={to.length ? '' : 'Name or email'}
              placeholderTextColor={p.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              autoFocus={mode === 'new' || mode === 'forward'}
              style={[styles.input, { color: p.text, minWidth: 140, flex: 1 }]}
              accessibilityLabel="Recipients"
            />
          </View>
        )}
        {suggestions.length ? (
          <View style={{ borderBottomWidth: StyleSheet.hairlineWidth, borderColor: p.border }}>
            {suggestions.map((c) => (
              <Pressable
                key={c.email}
                onPress={() => {
                  haptics.tick();
                  setTo((x) => [...x, c]);
                  setQuery('');
                }}
                style={({ pressed }) => [styles.suggestion, { backgroundColor: pressed ? p.surfaceAlt : 'transparent' }]}
              >
                <Avatar contact={c} size={32} dark={p.dark} />
                <View>
                  <Text style={{ color: p.text, fontWeight: '600' }}>{c.name}</Text>
                  <Text style={{ color: p.textMuted, fontSize: 12 }}>{c.email}</Text>
                </View>
              </Pressable>
            ))}
          </View>
        ) : null}
        <View style={[styles.field, { borderColor: p.border }]}>
          <Text style={[styles.label, { color: p.textMuted }]}>Subject</Text>
          <TextInput
            value={subject}
            onChangeText={setSubject}
            editable={mode !== 'reply'}
            placeholder="What’s it about?"
            placeholderTextColor={p.textMuted}
            style={[styles.input, { color: mode === 'reply' ? p.textMuted : p.text, flex: 1 }]}
            accessibilityLabel="Subject"
          />
        </View>
        {error ? (
          <Text style={[styles.error, { color: p.danger }]} accessibilityLiveRegion="assertive">
            {error}
          </Text>
        ) : null}
        <TextInput
          value={body}
          onChangeText={(v) => {
            setBody(v);
            setError(null);
          }}
          placeholder={mode === 'reply' ? `Reply to ${replyTarget?.name ?? ''}…` : 'Write something…'}
          placeholderTextColor={p.textMuted}
          multiline
          autoFocus={mode === 'reply'}
          textAlignVertical="top"
          style={[styles.body, { color: p.text }]}
          accessibilityLabel="Message"
        />
        {mode === 'forward' && thread && threadAttachments(thread).length ? (
          <View style={styles.attNote}>
            <Ionicons name="attach" size={16} color={p.textMuted} />
            <Text style={{ color: p.textMuted }}>{threadAttachments(thread).length} attachments will be included</Text>
          </View>
        ) : null}
        {mode === 'reply' && last ? (
          <View style={[styles.quote, { borderColor: p.border }]}>
            <Text style={{ color: p.textMuted, fontSize: 12, marginBottom: 4 }}>
              {last.from.email === ME.email ? 'You' : last.from.name} wrote:
            </Text>
            <Text style={{ color: p.textMuted }} numberOfLines={6}>
              {last.body}
            </Text>
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 17, fontWeight: '700' },
  send: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18 },
  field: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, minHeight: 50 },
  label: { fontSize: 15, width: 60 },
  input: { fontSize: 16, paddingVertical: 4 },
  chips: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: 10, paddingLeft: 4, paddingVertical: 4, borderRadius: 16 },
  replyAll: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  suggestion: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  error: { paddingHorizontal: 16, paddingTop: 10, fontWeight: '600' },
  body: { fontSize: 17, lineHeight: 24, paddingHorizontal: 16, paddingTop: 14, minHeight: 220 },
  attNote: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16 },
  quote: { marginHorizontal: 16, marginTop: 16, paddingLeft: 12, borderLeftWidth: 3 },
});
