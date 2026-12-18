// Settings: accounts, gestures for Gallery and Stream (with a test pad),
// video and privacy, notifications, optional social connections, appearance,
// haptics and motion.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton } from '@/components/bits';
import { useMail } from '@/core/mailStore';
import {
  useSettings,
  type AutoplayMode,
  type HapticsLevel,
  type MotionMode,
  type NotifyMode,
  type RemoteImages,
  type ThemeMode,
} from '@/core/settingsStore';
import {
  ACTION_ICONS,
  ACTION_LABELS,
  ASSIGNABLE_ACTIONS,
  GESTURE_HINTS,
  GESTURE_LABELS,
  REMAPPABLE_ON,
  SURFACE_LABELS,
  useGestureMap,
  type ActionId,
  type GestureId,
  type Surface,
} from '@/interaction/gestures';
import { actionColor, GestureSurface } from '@/interaction/GestureSurface';
import { haptics } from '@/interaction/haptics';
import { useMotion } from '@/interaction/motion';
import { showToast } from '@/interaction/toast';
import { MAIL_PROVIDERS, SOCIAL_NETWORKS } from '@/social/providers';
import type { Palette } from '@/theme/palette';
import { usePalette } from '@/theme/theme';

function Segmented<T extends string>({
  value,
  options,
  onChange,
  p,
}: {
  value: T;
  options: [T, string][];
  onChange: (v: T) => void;
  p: Palette;
}) {
  return (
    <View style={[styles.seg, { backgroundColor: p.surfaceAlt }]} accessibilityRole="radiogroup">
      {options.map(([v, label]) => {
        const on = v === value;
        return (
          <Pressable
            key={v}
            onPress={() => {
              haptics.tick();
              onChange(v);
            }}
            style={[styles.segItem, on && { backgroundColor: p.surface, shadowOpacity: 0.08 }]}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
          >
            <Text style={{ color: on ? p.text : p.textMuted, fontWeight: on ? '700' : '500', fontSize: 14 }}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Section({ title, children, p, note }: { title: string; children: React.ReactNode; p: Palette; note?: string }) {
  return (
    <View style={{ marginTop: 26 }}>
      <Text style={[styles.sectionTitle, { color: p.textMuted }]}>{title}</Text>
      <View style={[styles.card, { backgroundColor: p.surface, borderColor: p.border }]}>{children}</View>
      {note ? <Text style={[styles.note, { color: p.textMuted }]}>{note}</Text> : null}
    </View>
  );
}

export default function SettingsScreen() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const motion = useMotion();
  const s = useSettings();
  const [surface, setSurface] = useState<Surface>('gallery');
  const map = useGestureMap(surface);
  const firstThread = useMail((st) => st.threads[0]);
  const [editing, setEditing] = useState<GestureId | null>(null);
  const [lastTest, setLastTest] = useState<string | null>(null);

  const duplicates = REMAPPABLE_ON[surface].filter((g) => map[g] !== 'none' && REMAPPABLE_ON[surface].some((o) => o !== g && map[o] === map[g]));

  const confirm = (title: string, onYes: () => void) => {
    if (Platform.OS === 'web') return onYes();
    Alert.alert(title, undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: onYes },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <View style={[styles.top, { paddingTop: insets.top + 4, borderColor: p.border }]}>
        <IconButton name="chevron-back" color={p.text} size={28} label="Back" onPress={() => router.back()} />
        <Text style={[styles.title, { color: p.text }]}>Settings</Text>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40 }}>
        <Section
          title="EMAIL ACCOUNTS"
          p={p}
          note="Prototype: sign-ins are simulated and you always see the sample mailbox. Real accounts use the provider's own sign-in, never a stored password."
        >
          {s.accounts.length === 0 ? (
            <View style={styles.row}>
              <Ionicons name="flask-outline" size={20} color={p.textMuted} />
              <Text style={{ color: p.text, flex: 1 }}>Sample mailbox</Text>
            </View>
          ) : null}
          {s.accounts.map((acc) => (
            <View key={acc.provider} style={styles.row}>
              <Ionicons name="mail-outline" size={20} color={p.text} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: p.text, fontWeight: '600' }}>{MAIL_PROVIDERS.find((m) => m.id === acc.provider)?.name}</Text>
                <Text style={{ color: p.textMuted, fontSize: 12 }}>{acc.address} · demo</Text>
              </View>
              <Pressable
                onPress={() => {
                  haptics.impact('light');
                  s.set({ accounts: s.accounts.filter((x) => x.provider !== acc.provider) });
                }}
                accessibilityRole="button"
                hitSlop={8}
              >
                <Text style={{ color: p.danger, fontWeight: '700' }}>Remove</Text>
              </Pressable>
            </View>
          ))}
          <View style={[styles.row, { flexWrap: 'wrap', gap: 8 }]}>
            {MAIL_PROVIDERS.filter((m) => !s.accounts.some((a) => a.provider === m.id)).map((m) => (
              <Pressable
                key={m.id}
                onPress={() => {
                  haptics.success();
                  s.set({ accounts: [...s.accounts, { provider: m.id, address: m.sampleAddress }] });
                  showToast({ message: `${m.name} connected (demo)`, icon: 'checkmark-circle' });
                }}
                style={[styles.choice, { backgroundColor: p.surfaceAlt }]}
                accessibilityRole="button"
                accessibilityLabel={`Add ${m.name} account`}
              >
                <Ionicons name="add" size={14} color={p.text} />
                <Text style={{ color: p.text, fontWeight: '600', fontSize: 13 }}>{m.name}</Text>
              </Pressable>
            ))}
          </View>
        </Section>

        <Section
          title="GESTURES"
          p={p}
          note={
            surface === 'stream'
              ? 'In Stream these work on the email header only, so reading and selecting text is never interrupted. Swipe left returns to Gallery, and swipe up at the end or down at the top moves between emails.'
              : 'Tap always opens Stream. Every action is also in the long-press menu and on-screen buttons.'
          }
        >
          <View style={styles.rowCol}>
            <Segmented<Surface>
              p={p}
              value={surface}
              onChange={(v) => {
                setSurface(v);
                setEditing(null);
                setLastTest(null);
              }}
              options={[
                ['gallery', SURFACE_LABELS.gallery],
                ['stream', SURFACE_LABELS.stream],
              ]}
            />
          </View>
          {REMAPPABLE_ON[surface].map((g) => (
            <View key={g}>
              <Pressable
                onPress={() => {
                  haptics.tick();
                  setEditing(editing === g ? null : g);
                }}
                style={styles.row}
                accessibilityRole="button"
                accessibilityLabel={`${GESTURE_LABELS[g]}: ${ACTION_LABELS[map[g]]}. Change`}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ color: p.text, fontSize: 16, fontWeight: '600' }}>{GESTURE_LABELS[g]}</Text>
                  <Text style={{ color: p.textMuted, fontSize: 12 }}>{GESTURE_HINTS[g]}</Text>
                </View>
                <View style={[styles.pill, { backgroundColor: p.surfaceAlt }]}>
                  <Ionicons name={ACTION_ICONS[map[g]] as never} size={15} color={actionColor(map[g], p)} />
                  <Text style={{ color: p.text, fontWeight: '600', fontSize: 13 }}>{ACTION_LABELS[map[g]]}</Text>
                </View>
                {duplicates.includes(g) ? <Ionicons name="alert-circle" size={18} color={p.star} /> : null}
              </Pressable>
              {editing === g ? (
                <Animated.View
                  entering={motion ? FadeIn.duration(160) : undefined}
                  exiting={motion ? FadeOut.duration(100) : undefined}
                  layout={motion ? LinearTransition : undefined}
                  style={styles.choices}
                >
                  {ASSIGNABLE_ACTIONS.map((act: ActionId) => {
                    const on = map[g] === act;
                    return (
                      <Pressable
                        key={act}
                        onPress={() => {
                          s.setGesture(surface, g, act);
                          haptics.impact('light');
                          setEditing(null);
                        }}
                        style={[styles.choice, { backgroundColor: on ? p.accent : p.surfaceAlt }]}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: on }}
                      >
                        <Ionicons name={ACTION_ICONS[act] as never} size={14} color={on ? p.accentText : p.text} />
                        <Text style={{ color: on ? p.accentText : p.text, fontSize: 13, fontWeight: '600' }}>{ACTION_LABELS[act]}</Text>
                      </Pressable>
                    );
                  })}
                </Animated.View>
              ) : null}
            </View>
          ))}
          {duplicates.length ? (
            <Text style={[styles.warn, { color: p.textMuted }]}>
              Two gestures do the same thing. That’s allowed, just checking it’s on purpose.
            </Text>
          ) : null}
          <Pressable
            onPress={() => {
              s.resetGestures(surface);
              haptics.impact('light');
              showToast({ message: 'Gestures reset to defaults', icon: 'refresh' });
            }}
            style={styles.row}
          >
            <Text style={{ color: p.accent, fontWeight: '700' }}>Reset {SURFACE_LABELS[surface].toLowerCase()} gestures to defaults</Text>
          </Pressable>
        </Section>

        {firstThread ? (
          <Section title="TRY YOUR GESTURES" p={p} note="Nothing happens to your mail here. It just shows what each gesture would do.">
            <GestureSurface
              key={surface}
              threadId={firstThread.id}
              surface={surface}
              radius={14}
              style={{ margin: 12, borderRadius: 14 }}
              dryRun={(g, act) => {
                haptics.impact('light');
                setLastTest(`${GESTURE_LABELS[g]} → ${ACTION_LABELS[act]}`);
              }}
              accessibilityLabel="Gesture test pad"
            >
              <View style={[styles.pad, { backgroundColor: p.surfaceAlt, borderColor: p.border }]}>
                <Ionicons name="hand-left-outline" size={26} color={p.textMuted} />
                <Text style={{ color: p.text, fontWeight: '700', fontSize: 16 }}>{lastTest ?? 'Swipe, tap or hold here'}</Text>
              </View>
            </GestureSurface>
          </Section>
        ) : null}

        <Section
          title="VIDEO"
          p={p}
          note="Videos always start muted and pause when you move to another email. Links to outside videos never open on their own."
        >
          <View style={styles.rowCol}>
            <Text style={[styles.label, { color: p.text }]}>Autoplay in Stream</Text>
            <Segmented<AutoplayMode>
              p={p}
              value={s.autoplay}
              onChange={(v) => s.set({ autoplay: v })}
              options={[
                ['wifi', 'Wi-Fi only'],
                ['always', 'Always'],
                ['never', 'Never'],
              ]}
            />
          </View>
          <View style={styles.row}>
            <Text style={[styles.label, { color: p.text, flex: 1 }]}>Captions on by default</Text>
            <Switch value={s.captions} onValueChange={(v) => s.set({ captions: v })} accessibilityLabel="Captions on by default" />
          </View>
        </Section>

        <Section
          title="PRIVACY"
          p={p}
          note="Tracking pixels are always removed. Images from senders you do not allow stay blocked until you tap Show images."
        >
          <View style={styles.rowCol}>
            <Text style={[styles.label, { color: p.text }]}>Load remote images</Text>
            <Segmented<RemoteImages>
              p={p}
              value={s.remoteImages}
              onChange={(v) => s.set({ remoteImages: v })}
              options={[
                ['verified', 'Verified senders'],
                ['never', 'Ask'],
                ['always', 'Always'],
              ]}
            />
          </View>
          <View style={styles.row}>
            <Text style={[styles.label, { color: p.text, flex: 1 }]}>Lock with Face ID or fingerprint</Text>
            <Switch value={s.appLock} onValueChange={(v) => s.set({ appLock: v })} accessibilityLabel="App lock" />
          </View>
        </Section>

        <Section title="NOTIFICATIONS" p={p} note="Prototype: no real notifications are sent.">
          <View style={styles.rowCol}>
            <Segmented<NotifyMode>
              p={p}
              value={s.notifications}
              onChange={(v) => s.set({ notifications: v })}
              options={[
                ['important', 'Important'],
                ['all', 'All'],
                ['none', 'None'],
              ]}
            />
          </View>
          <View style={styles.row}>
            <Text style={[styles.label, { color: p.text, flex: 1 }]}>Quiet hours, 10 PM to 7 AM</Text>
            <Switch value={s.quietHours} onValueChange={(v) => s.set({ quietHours: v })} accessibilityLabel="Quiet hours" />
          </View>
        </Section>

        <Section
          title="SOCIAL CONNECTIONS (OPTIONAL)"
          p={p}
          note="Demo only. A real connection uses each platform's official sign-in and only the permissions you approve. Email never depends on it."
        >
          {SOCIAL_NETWORKS.map((n) => {
            const on = s.social.includes(n.id);
            return (
              <View key={n.id} style={styles.row}>
                <Ionicons name="person-circle-outline" size={20} color={p.text} />
                <Text style={{ color: p.text, flex: 1, fontSize: 15 }}>{n.name}</Text>
                <Pressable
                  onPress={() => {
                    haptics.tick();
                    s.set({ social: on ? s.social.filter((x) => x !== n.id) : [...s.social, n.id] });
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`${on ? 'Disconnect' : 'Connect'} ${n.name}`}
                  hitSlop={8}
                >
                  <Text style={{ color: on ? p.danger : p.accent, fontWeight: '700' }}>{on ? 'Disconnect' : 'Connect'}</Text>
                </Pressable>
              </View>
            );
          })}
        </Section>

        <Section title="APPEARANCE" p={p}>
          <View style={styles.rowCol}>
            <Text style={[styles.label, { color: p.text }]}>Theme</Text>
            <Segmented<ThemeMode>
              p={p}
              value={s.themeMode}
              onChange={(v) => s.set({ themeMode: v })}
              options={[
                ['system', 'Auto'],
                ['light', 'Light'],
                ['dark', 'Dark'],
              ]}
            />
          </View>
        </Section>

        <Section title="HAPTICS" p={p} note="Haptics only work on a real phone. iPhones skip them in Low Power Mode.">
          <View style={styles.rowCol}>
            <Segmented<HapticsLevel>
              p={p}
              value={s.haptics}
              onChange={(v) => {
                s.set({ haptics: v });
                setTimeout(() => haptics.impact('medium'), 30);
              }}
              options={[
                ['off', 'Off'],
                ['light', 'Light'],
                ['medium', 'Medium'],
                ['strong', 'Strong'],
              ]}
            />
          </View>
          <View style={[styles.row, { gap: 8, flexWrap: 'wrap' }]}>
            {(
              [
                ['Tick', () => haptics.tick()],
                ['Light', () => haptics.impact('light')],
                ['Medium', () => haptics.impact('medium')],
                ['Heavy', () => haptics.impact('heavy')],
                ['Success', () => haptics.success()],
                ['Error', () => haptics.error()],
              ] as const
            ).map(([label, fn]) => (
              <Pressable
                key={label}
                onPress={fn}
                style={[styles.choice, { backgroundColor: p.surfaceAlt }]}
                accessibilityRole="button"
                accessibilityLabel={`Test ${label} haptic`}
              >
                <Text style={{ color: p.text, fontWeight: '600', fontSize: 13 }}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </Section>

        <Section title="MOTION" p={p} note="Auto follows your phone’s Reduce Motion setting.">
          <View style={styles.rowCol}>
            <Segmented<MotionMode>
              p={p}
              value={s.motion}
              onChange={(v) => s.set({ motion: v })}
              options={[
                ['system', 'Auto'],
                ['full', 'Full'],
                ['reduced', 'Reduced'],
              ]}
            />
          </View>
        </Section>

        <Section title="PROTOTYPE" p={p}>
          <Pressable
            style={styles.row}
            onPress={() =>
              confirm('Reset sample mail?', () => {
                useMail.getState().reset();
                haptics.success();
                showToast({ message: 'Sample mail restored', icon: 'refresh' });
              })
            }
          >
            <Ionicons name="refresh" size={20} color={p.text} />
            <Text style={{ color: p.text, fontSize: 16 }}>Reset sample mail</Text>
          </Pressable>
          <Pressable
            style={styles.row}
            onPress={() => {
              s.set({ onboarded: false });
              router.replace('/onboarding');
            }}
          >
            <Ionicons name="sparkles-outline" size={20} color={p.text} />
            <Text style={{ color: p.text, fontSize: 16 }}>Run onboarding again</Text>
          </Pressable>
        </Section>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { fontSize: 18, fontWeight: '800' },
  sectionTitle: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8, marginBottom: 8, marginLeft: 4 },
  card: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  note: { fontSize: 12, marginTop: 6, marginHorizontal: 4, lineHeight: 17 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 12 },
  rowCol: { paddingHorizontal: 14, paddingVertical: 10, gap: 8 },
  label: { fontSize: 15, fontWeight: '600' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 14, paddingBottom: 12 },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14 },
  warn: { fontSize: 12, paddingHorizontal: 14 },
  pad: { height: 110, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: 6 },
  seg: { flexDirection: 'row', borderRadius: 12, padding: 3 },
  segItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 10,
    shadowColor: '#000',
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0,
  },
});
