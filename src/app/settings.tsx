// Settings: switch experience instantly, remap gestures (with a test pad),
// and tune appearance, haptics and motion.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton } from '@/components/bits';
import { useMail } from '@/core/mailStore';
import { useSettings, type Density, type HapticsLevel, type MotionMode, type ThemeMode } from '@/core/settingsStore';
import { useUi } from '@/core/uiStore';
import {
  ACTION_ICONS,
  ACTION_LABELS,
  ASSIGNABLE_ACTIONS,
  GESTURE_HINTS,
  GESTURE_LABELS,
  REMAPPABLE,
  type ActionId,
  type GestureId,
} from '@/interaction/gestures';
import { actionColor, GestureSurface } from '@/interaction/GestureSurface';
import { haptics } from '@/interaction/haptics';
import { useMotion } from '@/interaction/motion';
import { showToast } from '@/interaction/toast';
import { PRESET_LIST } from '@/presets/definitions';
import { useGestureMap, usePalette, usePreset } from '@/presets/usePreset';
import type { Palette } from '@/theme/palette';

function Segmented<T extends string>({ value, options, onChange, p }: { value: T; options: [T, string][]; onChange: (v: T) => void; p: Palette }) {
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
  const preset = usePreset();
  const map = useGestureMap();
  const firstThread = useMail((st) => st.threads[0]);
  const [editing, setEditing] = useState<GestureId | null>(null);
  const [lastTest, setLastTest] = useState<string | null>(null);

  const switchPreset = (id: typeof preset.id) => {
    if (id === preset.id) return;
    s.set({ presetId: id });
    useUi.getState().setView('inbox');
    haptics.success();
    showToast({ message: `Switched to ${PRESET_LIST.find((x) => x.id === id)?.name}`, icon: 'swap-horizontal' });
  };

  const duplicates = REMAPPABLE.filter(
    (g) => map[g] !== 'none' && REMAPPABLE.some((o) => o !== g && map[o] === map[g]),
  );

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
        <Section title="EXPERIENCE" p={p} note="Switching is instant. Your mail, drafts and settings stay exactly as they are.">
          {PRESET_LIST.map((def) => {
            const on = def.id === preset.id;
            const pal = p.dark ? def.palette.dark : def.palette.light;
            return (
              <Pressable
                key={def.id}
                onPress={() => switchPreset(def.id)}
                style={[styles.preset, { borderColor: on ? p.accent : p.border, backgroundColor: on ? p.surfaceAlt : 'transparent' }]}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
              >
                <View style={[styles.swatch, { backgroundColor: pal.bg, borderColor: p.border }]}>
                  <View style={{ flexDirection: 'row', gap: 3 }}>
                    <View style={[styles.dot, { backgroundColor: pal.accent }]} />
                    <View style={[styles.dot, { backgroundColor: pal.accent2 }]} />
                  </View>
                  <Ionicons name={def.id === 'gallery' ? 'grid' : 'phone-portrait'} size={18} color={pal.text} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: p.text, fontWeight: '800', fontSize: 17 }}>{def.name}</Text>
                  <Text style={{ color: p.textMuted, fontSize: 13, marginTop: 2 }}>{def.tagline}</Text>
                  <Text style={{ color: p.textMuted, fontSize: 12, marginTop: 4 }}>Habits from {def.inspiredBy}</Text>
                </View>
                {on ? <Ionicons name="checkmark-circle" size={24} color={p.accent} /> : null}
              </Pressable>
            );
          })}
          <View style={[styles.soon, { borderColor: p.border }]}>
            <Ionicons name="time-outline" size={16} color={p.textMuted} />
            <Text style={{ color: p.textMuted, fontSize: 13, flex: 1 }}>Timeline, Forum, Hub, Swipe and Minimal are coming next.</Text>
          </View>
        </Section>

        <Section
          title={`GESTURES IN ${preset.name.toUpperCase()}`}
          p={p}
          note={
            preset.id === 'stream'
              ? 'Swipe up and down always move between emails. Tap always opens the full conversation.'
              : 'Tap always opens an email. Every action is also in the long-press menu and on-screen buttons.'
          }
        >
          {REMAPPABLE.map((g) => (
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
                <Animated.View entering={motion ? FadeIn.duration(160) : undefined} exiting={motion ? FadeOut.duration(100) : undefined} layout={motion ? LinearTransition : undefined} style={styles.choices}>
                  {ASSIGNABLE_ACTIONS.map((act: ActionId) => {
                    const on = map[g] === act;
                    return (
                      <Pressable
                        key={act}
                        onPress={() => {
                          s.setGesture(preset.id, g, act);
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
            <Text style={[styles.warn, { color: p.textMuted }]}>Two gestures do the same thing. That’s allowed, just checking it’s on purpose.</Text>
          ) : null}
          <Pressable
            onPress={() => {
              s.resetGestures(preset.id);
              haptics.impact('light');
              showToast({ message: 'Gestures reset to defaults', icon: 'refresh' });
            }}
            style={styles.row}
          >
            <Text style={{ color: p.accent, fontWeight: '700' }}>Reset {preset.name} gestures to defaults</Text>
          </Pressable>
        </Section>

        {firstThread ? (
          <Section title="TRY YOUR GESTURES" p={p} note="Nothing happens to your mail here. It just shows what each gesture would do.">
            <GestureSurface
              threadId={firstThread.id}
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

        <Section title="APPEARANCE" p={p}>
          <View style={styles.rowCol}>
            <Text style={[styles.label, { color: p.text }]}>Theme</Text>
            <Segmented<ThemeMode> p={p} value={s.themeMode} onChange={(v) => s.set({ themeMode: v })} options={[['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']]} />
          </View>
          <View style={styles.rowCol}>
            <Text style={[styles.label, { color: p.text }]}>Feed density</Text>
            <Segmented<Density> p={p} value={s.density} onChange={(v) => s.set({ density: v })} options={[['compact', 'Compact'], ['immersive', 'Immersive']]} />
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
              options={[['off', 'Off'], ['light', 'Light'], ['medium', 'Medium'], ['strong', 'Strong']]}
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
              <Pressable key={label} onPress={fn} style={[styles.choice, { backgroundColor: p.surfaceAlt }]} accessibilityRole="button" accessibilityLabel={`Test ${label} haptic`}>
                <Text style={{ color: p.text, fontWeight: '600', fontSize: 13 }}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </Section>

        <Section title="MOTION" p={p} note="Auto follows your phone’s Reduce Motion setting.">
          <View style={styles.rowCol}>
            <Segmented<MotionMode> p={p} value={s.motion} onChange={(v) => s.set({ motion: v })} options={[['system', 'Auto'], ['full', 'Full'], ['reduced', 'Reduced']]} />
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
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, paddingBottom: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 18, fontWeight: '800' },
  sectionTitle: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8, marginBottom: 8, marginLeft: 4 },
  card: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  note: { fontSize: 12, marginTop: 6, marginHorizontal: 4, lineHeight: 17 },
  preset: { flexDirection: 'row', alignItems: 'center', gap: 12, margin: 8, padding: 12, borderRadius: 14, borderWidth: 1.5 },
  swatch: { width: 52, height: 52, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center', gap: 4 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  soon: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderTopWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 12 },
  rowCol: { paddingHorizontal: 14, paddingVertical: 10, gap: 8 },
  label: { fontSize: 15, fontWeight: '600' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 14, paddingBottom: 12 },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14 },
  warn: { fontSize: 12, paddingHorizontal: 14 },
  pad: { height: 110, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: 6 },
  seg: { flexDirection: 'row', borderRadius: 12, padding: 3 },
  segItem: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 10, shadowColor: '#000', shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0 },
});
