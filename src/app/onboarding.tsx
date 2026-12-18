// Onboarding: five quick questions pick a starting experience. App names
// appear only as plain text so people can recognise their own habits.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInRight, FadeOutLeft } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSettings, type Density, type ThemeMode } from '@/core/settingsStore';
import { haptics } from '@/interaction/haptics';
import { useMotion } from '@/interaction/motion';
import { PRESETS } from '@/presets/definitions';
import type { PresetId } from '@/presets/types';
import { usePalette } from '@/presets/usePreset';

type AppChoice = { id: string; label: string; preset: PresetId | null; available: boolean };

const APPS: AppChoice[] = [
  { id: 'instagram', label: 'Instagram', preset: 'gallery', available: true },
  { id: 'tiktok', label: 'TikTok', preset: 'stream', available: true },
  { id: 'x', label: 'X', preset: null, available: false },
  { id: 'reddit', label: 'Reddit', preset: null, available: false },
  { id: 'facebook', label: 'Facebook', preset: null, available: false },
  { id: 'snapchat', label: 'Snapchat', preset: null, available: false },
  { id: 'threads', label: 'Threads', preset: null, available: false },
  { id: 'none', label: 'None of these', preset: null, available: true },
];

type Answers = {
  app?: AppChoice;
  browse?: 'list' | 'one-at-a-time';
  density?: Density;
  saveGesture?: 'doubleTap' | 'swipeRight';
  theme?: ThemeMode;
};

const STEPS = 6;

function Option({
  label,
  sub,
  icon,
  selected,
  disabled,
  onPress,
}: {
  label: string;
  sub?: string;
  icon?: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const p = usePalette();
  return (
    <Pressable
      onPress={() => {
        haptics.tick();
        onPress();
      }}
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled }}
      style={({ pressed }) => [
        styles.option,
        {
          backgroundColor: selected ? p.accent : p.surface,
          borderColor: selected ? p.accent : p.border,
          opacity: disabled ? 0.55 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
      ]}
    >
      {icon ? <Ionicons name={icon as never} size={22} color={selected ? p.accentText : p.text} /> : null}
      <View style={{ flex: 1 }}>
        <Text style={[styles.optionLabel, { color: selected ? p.accentText : p.text }]}>{label}</Text>
        {sub ? <Text style={{ color: selected ? p.accentText : p.textMuted, fontSize: 13, marginTop: 2 }}>{sub}</Text> : null}
      </View>
      {selected ? <Ionicons name="checkmark-circle" size={22} color={p.accentText} /> : null}
    </Pressable>
  );
}

export default function Onboarding() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const motion = useMotion();
  const set = useSettings((s) => s.set);
  const setGesture = useSettings((s) => s.setGesture);
  const resetGestures = useSettings((s) => s.resetGestures);
  const [step, setStep] = useState(0);
  const [a, setA] = useState<Answers>({});
  const [override, setOverride] = useState<PresetId | null>(null);

  const recommended: PresetId = a.app?.preset ?? (a.browse === 'one-at-a-time' ? 'stream' : 'gallery');
  const chosen = override ?? recommended;

  const canNext = [true, !!a.app, !!a.browse, !!a.density, !!a.saveGesture, !!a.theme, true][step];

  const next = () => {
    haptics.impact('light');
    if (step < STEPS) setStep(step + 1);
  };

  const finish = () => {
    set({
      presetId: chosen,
      density: a.density ?? 'immersive',
      themeMode: a.theme ?? 'system',
      favoriteApp: a.app?.label,
      onboarded: true,
    });
    (['gallery', 'stream'] as PresetId[]).forEach((id) => {
      resetGestures(id);
      if (a.saveGesture === 'swipeRight') setGesture(id, 'swipeRight', 'star');
    });
    haptics.success();
    router.replace('/inbox');
  };

  const enter = motion ? FadeInRight.duration(240) : undefined;
  const exit = motion ? FadeOutLeft.duration(160) : undefined;

  let content: React.ReactNode = null;
  if (step === 0) {
    content = (
      <View style={{ gap: 16 }}>
        <View style={[styles.logo, { backgroundColor: p.accent }]}>
          <Ionicons name="mail-open" size={36} color={p.accentText} />
        </View>
        <Text style={[styles.h1, { color: p.text }]}>Email that moves the way your thumbs already do.</Text>
        <Text style={[styles.lead, { color: p.textMuted }]}>
          Answer five quick questions and we’ll set up an inbox that feels like the apps you use every day.
        </Text>
        <View style={[styles.note, { backgroundColor: p.surfaceAlt }]}>
          <Ionicons name="shield-checkmark-outline" size={18} color={p.text} />
          <Text style={{ color: p.text, flex: 1 }}>This prototype uses sample mail. Nothing leaves your phone.</Text>
        </View>
      </View>
    );
  } else if (step === 1) {
    content = (
      <View style={{ gap: 10 }}>
        <Text style={[styles.h2, { color: p.text }]}>Which app do you open most?</Text>
        <Text style={[styles.lead, { color: p.textMuted }]}>We’ll borrow its gestures, not its looks.</Text>
        {APPS.map((app) => (
          <Option
            key={app.id}
            label={app.label}
            sub={app.available ? undefined : 'Its own experience is coming later. We’ll match your browsing style for now.'}
            selected={a.app?.id === app.id}
            onPress={() => setA({ ...a, app })}
          />
        ))}
      </View>
    );
  } else if (step === 2) {
    content = (
      <View style={{ gap: 10 }}>
        <Text style={[styles.h2, { color: p.text }]}>How do you like to browse?</Text>
        <Option icon="albums-outline" label="A scrolling feed" sub="See several emails at once, scroll at your pace" selected={a.browse === 'list'} onPress={() => setA({ ...a, browse: 'list' })} />
        <Option icon="phone-portrait-outline" label="One at a time, full screen" sub="Focus on a single email, swipe up for the next" selected={a.browse === 'one-at-a-time'} onPress={() => setA({ ...a, browse: 'one-at-a-time' })} />
      </View>
    );
  } else if (step === 3) {
    content = (
      <View style={{ gap: 10 }}>
        <Text style={[styles.h2, { color: p.text }]}>Compact or immersive?</Text>
        <Option icon="reorder-four-outline" label="Compact" sub="More emails on screen, smaller previews" selected={a.density === 'compact'} onPress={() => setA({ ...a, density: 'compact' })} />
        <Option icon="images-outline" label="Immersive" sub="Big previews, photos shown right in the feed" selected={a.density === 'immersive'} onPress={() => setA({ ...a, density: 'immersive' })} />
      </View>
    );
  } else if (step === 4) {
    content = (
      <View style={{ gap: 10 }}>
        <Text style={[styles.h2, { color: p.text }]}>How do you usually show you like something?</Text>
        <Text style={[styles.lead, { color: p.textMuted }]}>That gesture will star an email. You can change any gesture later.</Text>
        <Option icon="hand-left-outline" label="Double-tap it" selected={a.saveGesture === 'doubleTap'} onPress={() => setA({ ...a, saveGesture: 'doubleTap' })} />
        <Option icon="arrow-forward-outline" label="Swipe it right" selected={a.saveGesture === 'swipeRight'} onPress={() => setA({ ...a, saveGesture: 'swipeRight' })} />
      </View>
    );
  } else if (step === 5) {
    content = (
      <View style={{ gap: 10 }}>
        <Text style={[styles.h2, { color: p.text }]}>Light or dark?</Text>
        <Option icon="phone-portrait-outline" label="Match my phone" selected={a.theme === 'system'} onPress={() => setA({ ...a, theme: 'system' })} />
        <Option icon="sunny-outline" label="Light" selected={a.theme === 'light'} onPress={() => { setA({ ...a, theme: 'light' }); set({ themeMode: 'light' }); }} />
        <Option icon="moon-outline" label="Dark" selected={a.theme === 'dark'} onPress={() => { setA({ ...a, theme: 'dark' }); set({ themeMode: 'dark' }); }} />
      </View>
    );
  } else {
    content = (
      <View style={{ gap: 12 }}>
        <Text style={[styles.h2, { color: p.text }]}>Your inbox is ready</Text>
        <Text style={[styles.lead, { color: p.textMuted }]}>
          {a.app?.available && a.app.preset ? `Because you open ${a.app.label} most, we picked:` : 'Based on how you like to browse, we picked:'}
        </Text>
        {(['gallery', 'stream'] as PresetId[]).map((id) => {
          const def = PRESETS[id];
          return (
            <Option
              key={id}
              icon={id === 'gallery' ? 'grid-outline' : 'phone-portrait-outline'}
              label={`${def.name}${id === recommended ? ' (recommended)' : ''}`}
              sub={def.tagline}
              selected={chosen === id}
              onPress={() => setOverride(id)}
            />
          );
        })}
        <Text style={{ color: p.textMuted, fontSize: 13 }}>You can switch any time in Settings without losing anything.</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: p.bg, paddingTop: insets.top + 12 }}>
      <View style={styles.progressRow}>
        {step > 0 ? (
          <Pressable onPress={() => setStep(step - 1)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back">
            <Ionicons name="chevron-back" size={26} color={p.text} />
          </Pressable>
        ) : (
          <View style={{ width: 26 }} />
        )}
        <View style={[styles.track, { backgroundColor: p.surfaceAlt }]}>
          <View style={[styles.fill, { backgroundColor: p.accent, width: `${(step / STEPS) * 100}%` }]} />
        </View>
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 140 }}>
        <Animated.View key={step} entering={enter} exiting={exit}>
          {content}
        </Animated.View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + 16, backgroundColor: p.bg }]}>
        <Pressable
          disabled={!canNext}
          onPress={step === STEPS ? finish : next}
          style={({ pressed }) => [styles.cta, { backgroundColor: p.accent, opacity: canNext ? (pressed ? 0.85 : 1) : 0.4 }]}
          accessibilityRole="button"
        >
          <Text style={[styles.ctaText, { color: p.accentText }]}>
            {step === 0 ? 'Get started' : step === STEPS ? `Open ${PRESETS[chosen].name}` : 'Continue'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
  track: { flex: 1, height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  logo: { width: 72, height: 72, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginTop: 24 },
  h1: { fontSize: 32, fontWeight: '800', lineHeight: 38, letterSpacing: -0.5 },
  h2: { fontSize: 26, fontWeight: '800', lineHeight: 32, letterSpacing: -0.3, marginBottom: 4 },
  lead: { fontSize: 16, lineHeight: 23 },
  note: { flexDirection: 'row', gap: 10, alignItems: 'center', padding: 14, borderRadius: 14 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 16, borderWidth: 1.5 },
  optionLabel: { fontSize: 17, fontWeight: '700' },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12 },
  cta: { borderRadius: 16, paddingVertical: 16, alignItems: 'center' },
  ctaText: { fontSize: 17, fontWeight: '800' },
});
