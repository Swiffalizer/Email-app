// Onboarding: welcome, connect mail (simulated), essential permissions, meet
// Gallery and Stream, notifications, then an optional social connection that
// can be skipped. Nothing here asks which apps you use.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeInRight,
  FadeOutLeft,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSettings, type NotifyMode } from '@/core/settingsStore';
import { haptics } from '@/interaction/haptics';
import { useMotion } from '@/interaction/motion';
import { MAIL_PROVIDERS, SOCIAL_NETWORKS, type MailProvider } from '@/social/providers';
import type { Palette } from '@/theme/palette';
import { usePalette } from '@/theme/theme';

const STEPS = 6;

export default function Onboarding() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const motion = useMotion();
  const settings = useSettings();
  const [step, setStep] = useState(0);
  const [signIn, setSignIn] = useState<MailProvider | null>(null);

  const next = () => {
    haptics.impact('light');
    if (step < STEPS - 1) setStep(step + 1);
    else finish();
  };
  const back = () => {
    haptics.tick();
    setStep(Math.max(0, step - 1));
  };
  const finish = () => {
    haptics.success();
    settings.set({ onboarded: true });
    router.replace('/inbox');
  };

  const enter = motion ? FadeInRight.duration(260) : undefined;
  const exit = motion ? FadeOutLeft.duration(160) : undefined;

  return (
    <View style={{ flex: 1, backgroundColor: p.bg, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 12 }}>
      <View style={styles.topRow}>
        {step > 0 ? (
          <Pressable onPress={back} accessibilityRole="button" accessibilityLabel="Back" hitSlop={10}>
            <Ionicons name="chevron-back" size={26} color={p.text} />
          </Pressable>
        ) : (
          <View style={{ width: 26 }} />
        )}
        <View style={styles.dots} accessibilityLabel={`Step ${step + 1} of ${STEPS}`}>
          {Array.from({ length: STEPS }, (_, i) => (
            <View key={i} style={[styles.dot, { backgroundColor: i <= step ? p.accent : p.border, width: i === step ? 22 : 8 }]} />
          ))}
        </View>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 24, gap: 14, flexGrow: 1 }}>
        <Animated.View key={step} entering={enter} exiting={exit} style={{ gap: 14 }}>
          {step === 0 ? <Welcome p={p} /> : null}
          {step === 1 ? <Accounts p={p} onPick={setSignIn} /> : null}
          {step === 2 ? <Permissions p={p} /> : null}
          {step === 3 ? <MeetViews p={p} /> : null}
          {step === 4 ? <Notifications p={p} /> : null}
          {step === 5 ? <Social p={p} /> : null}
        </Animated.View>
      </ScrollView>

      <View style={styles.footer}>
        {step === STEPS - 1 ? (
          <Pressable
            onPress={finish}
            accessibilityRole="button"
            style={({ pressed }) => [styles.secondary, { opacity: pressed ? 0.6 : 1 }]}
          >
            <Text style={{ color: p.textMuted, fontWeight: '700', fontSize: 16 }}>Skip for now</Text>
          </Pressable>
        ) : null}
        <Pressable
          onPress={next}
          accessibilityRole="button"
          style={({ pressed }) => [styles.primary, { backgroundColor: p.accent, transform: [{ scale: pressed ? 0.98 : 1 }] }]}
        >
          <Text style={{ color: p.accentText, fontWeight: '800', fontSize: 16 }}>
            {step === 0
              ? 'Get started'
              : step === 1 && !settings.accounts.length
                ? 'Use the sample mailbox'
                : step === STEPS - 1
                  ? 'Finish'
                  : 'Continue'}
          </Text>
        </Pressable>
      </View>

      {signIn ? (
        <SignInSheet
          p={p}
          provider={signIn}
          onClose={() => setSignIn(null)}
          onDone={() => {
            const has = settings.accounts.some((a) => a.provider === signIn.id);
            if (!has) settings.set({ accounts: [...settings.accounts, { provider: signIn.id, address: signIn.sampleAddress }] });
            haptics.success();
            setSignIn(null);
          }}
        />
      ) : null}
    </View>
  );
}

function H({ p, title, sub }: { p: Palette; title: string; sub: string }) {
  return (
    <View style={{ gap: 8, marginBottom: 6 }}>
      <Text style={[styles.h1, { color: p.text }]} accessibilityRole="header">
        {title}
      </Text>
      <Text style={{ color: p.textMuted, fontSize: 16, lineHeight: 23 }}>{sub}</Text>
    </View>
  );
}

function Row({
  p,
  icon,
  title,
  sub,
  right,
  onPress,
  selected,
}: {
  p: Palette;
  icon: string;
  title: string;
  sub?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  selected?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityState={selected !== undefined ? { selected } : undefined}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: p.surface,
          borderColor: selected ? p.accent : p.border,
          borderWidth: selected ? 2 : StyleSheet.hairlineWidth,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <View style={[styles.rowIcon, { backgroundColor: p.surfaceAlt }]}>
        <Ionicons name={icon as never} size={20} color={p.text} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: p.text, fontWeight: '700', fontSize: 15.5 }}>{title}</Text>
        {sub ? <Text style={{ color: p.textMuted, fontSize: 13, marginTop: 2, lineHeight: 18 }}>{sub}</Text> : null}
      </View>
      {right}
    </Pressable>
  );
}

function Welcome({ p }: { p: Palette }) {
  return (
    <View style={{ gap: 18, paddingTop: 30 }}>
      <View style={[styles.logo, { backgroundColor: p.accent }]}>
        <Ionicons name="mail-open" size={40} color={p.accentText} />
      </View>
      <H
        p={p}
        title="Email that feels as easy as scrolling"
        sub="Browse your inbox as a visual Gallery, then open any email into Stream, a full-screen reader you move through with a swipe."
      />
      <Row
        p={p}
        icon="lock-closed-outline"
        title="Private by design"
        sub="Your password is never stored. Remote images and trackers are blocked by default."
      />
      <Row p={p} icon="flask-outline" title="This is a prototype" sub="It uses a sample mailbox. Nothing is sent to real people." />
    </View>
  );
}

function Accounts({ p, onPick }: { p: Palette; onPick: (m: MailProvider) => void }) {
  const accounts = useSettings((s) => s.accounts);
  return (
    <>
      <H
        p={p}
        title="Connect your email"
        sub="Sign in with your provider's own secure page. We receive a revocable access token, never your password."
      />
      {MAIL_PROVIDERS.map((m) => {
        const connected = accounts.find((a) => a.provider === m.id);
        return (
          <Row
            key={m.id}
            p={p}
            icon={m.icon}
            title={m.name}
            sub={connected ? `Connected (demo) · ${connected.address}` : m.method}
            selected={!!connected}
            onPress={() => {
              haptics.tick();
              onPick(m);
            }}
            right={
              <Ionicons name={connected ? 'checkmark-circle' : 'chevron-forward'} size={22} color={connected ? p.success : p.textMuted} />
            }
          />
        );
      })}
      <Text style={{ color: p.textMuted, fontSize: 13, lineHeight: 18 }}>
        Prototype: sign-ins are simulated and the app always shows a sample mailbox. You can skip this and add accounts later in Settings.
      </Text>
    </>
  );
}

function SignInSheet({ p, provider, onClose, onDone }: { p: Palette; provider: MailProvider; onClose: () => void; onDone: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: p.overlay }]} onPress={onClose} accessibilityLabel="Cancel" />
      <View style={[styles.sheet, { backgroundColor: p.surface, paddingBottom: insets.bottom + 20 }]}>
        <Text style={[styles.h2, { color: p.text }]}>Sign in with {provider.name}</Text>
        <Text style={{ color: p.textMuted, lineHeight: 21 }}>
          In the real app this opens {provider.name}&apos;s own sign-in page in a secure browser window ({provider.method}). You approve
          access there, and this app only receives a token you can revoke at any time.
        </Text>
        <View style={[styles.note, { backgroundColor: p.surfaceAlt }]}>
          <Ionicons name="shield-checkmark-outline" size={18} color={p.success} />
          <Text style={{ color: p.text, flex: 1, fontSize: 13 }}>We never see or store your email password.</Text>
        </View>
        <Pressable onPress={onDone} accessibilityRole="button" style={[styles.primary, { backgroundColor: p.accent }]}>
          <Text style={{ color: p.accentText, fontWeight: '800', fontSize: 16 }}>Simulate sign-in</Text>
        </Pressable>
        <Pressable onPress={onClose} accessibilityRole="button" style={styles.secondary}>
          <Text style={{ color: p.textMuted, fontWeight: '700' }}>Cancel</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

function Permissions({ p }: { p: Palette }) {
  const appLock = useSettings((s) => s.appLock);
  const set = useSettings((s) => s.set);
  return (
    <>
      <H
        p={p}
        title="Only what's needed"
        sub="We ask for each permission at the moment it is useful, and everything works without the optional ones."
      />
      <Row
        p={p}
        icon="finger-print-outline"
        title="Lock with Face ID or fingerprint"
        sub="Optional. Asks every time you open the app (simulated in the prototype)."
        right={
          <Switch
            value={appLock}
            onValueChange={(v) => {
              haptics.tick();
              set({ appLock: v });
            }}
            accessibilityLabel="App lock"
          />
        }
      />
      <Row p={p} icon="images-outline" title="Photos and camera" sub="Asked only when you attach a photo to an email." />
      <Row p={p} icon="notifications-outline" title="Notifications" sub="Next step. You choose what, if anything, alerts you." />
      <Row p={p} icon="people-outline" title="Contacts" sub="Not needed. Suggestions come from people you email." />
    </>
  );
}

function MeetViews({ p }: { p: Palette }) {
  const motion = useMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (!motion) {
      t.set(0.5);
      return;
    }
    t.set(
      withRepeat(
        withSequence(
          withDelay(500, withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) })),
          withDelay(1300, withTiming(0, { duration: 420, easing: Easing.inOut(Easing.cubic) })),
        ),
        -1,
      ),
    );
  }, [motion, t]);
  const expand = useAnimatedStyle(() => ({
    left: interpolate(t.value, [0, 1], [8, 0]),
    top: interpolate(t.value, [0, 1], [8, 0]),
    width: `${interpolate(t.value, [0, 1], [46, 100])}%`,
    height: `${interpolate(t.value, [0, 1], [42, 100])}%`,
    borderRadius: interpolate(t.value, [0, 1], [10, 14]),
  }));
  return (
    <>
      <H
        p={p}
        title="Two views, one inbox"
        sub="Gallery is where you browse. Tap any card and it opens into Stream, where the whole email is ready to read."
      />
      <View style={[styles.demo, { backgroundColor: p.surfaceAlt }]} accessibilityLabel="Animation: a Gallery card expanding into Stream">
        {[0, 1, 2, 3].map((i) => (
          <View
            key={i}
            style={{
              position: 'absolute',
              left: i % 2 ? '52%' : 8,
              top: i < 2 ? 8 : '52%',
              width: '46%',
              height: '42%',
              borderRadius: 10,
              backgroundColor: p.surface,
            }}
          />
        ))}
        <Animated.View style={[{ position: 'absolute', backgroundColor: p.accent, padding: 10, overflow: 'hidden' }, expand]}>
          <Text style={{ color: p.accentText, fontWeight: '800' }}>Photos from Saturday</Text>
          <Text style={{ color: p.accentText, opacity: 0.8, fontSize: 12 }}>Finally pulled these off my camera…</Text>
        </Animated.View>
      </View>
      <Row
        p={p}
        icon="grid-outline"
        title="Gallery"
        sub="Cards that show what's inside: photos, video, documents, deliveries or just the words. Double-tap to star, swipe to archive, hold for more."
      />
      <Row
        p={p}
        icon="albums-outline"
        title="Stream"
        sub="Read the full email, then swipe up from the end for the next one, or down from the top for the previous. Swipe from the left edge to go back."
      />
    </>
  );
}

function Notifications({ p }: { p: Palette }) {
  const mode = useSettings((s) => s.notifications);
  const quiet = useSettings((s) => s.quietHours);
  const set = useSettings((s) => s.set);
  const options: { id: NotifyMode; title: string; sub: string; icon: string }[] = [
    { id: 'important', title: 'Important only', sub: 'People you write to and time-sensitive mail.', icon: 'flag-outline' },
    { id: 'all', title: 'Every new email', sub: 'A notification for each message.', icon: 'notifications-outline' },
    { id: 'none', title: 'None', sub: 'Check when you like. You can change this later.', icon: 'notifications-off-outline' },
  ];
  return (
    <>
      <H p={p} title="Notifications, your way" sub="Optional. Pick what deserves a buzz." />
      {options.map((o) => (
        <Row
          key={o.id}
          p={p}
          icon={o.icon}
          title={o.title}
          sub={o.sub}
          selected={mode === o.id}
          onPress={() => {
            haptics.tick();
            set({ notifications: o.id });
          }}
        />
      ))}
      <Row
        p={p}
        icon="moon-outline"
        title="Quiet hours"
        sub="No alerts from 10 PM to 7 AM."
        right={<Switch value={quiet} onValueChange={(v) => set({ quietHours: v })} accessibilityLabel="Quiet hours" />}
      />
      <Text style={{ color: p.textMuted, fontSize: 13 }}>Prototype: no real notifications are sent.</Text>
    </>
  );
}

function SocialList({ p }: { p: Palette }) {
  const social = useSettings((s) => s.social);
  const set = useSettings((s) => s.set);
  return (
    <>
      {SOCIAL_NETWORKS.map((n) => {
        const on = social.includes(n.id);
        return (
          <Row
            key={n.id}
            p={p}
            icon="person-circle-outline"
            title={n.name}
            sub={on ? 'Connected (demo)' : 'Not connected'}
            selected={on}
            onPress={() => {
              haptics.tick();
              set({ social: on ? social.filter((x) => x !== n.id) : [...social, n.id] });
            }}
            right={<Text style={{ color: on ? p.danger : p.accent, fontWeight: '700' }}>{on ? 'Disconnect' : 'Connect'}</Text>}
          />
        );
      })}
    </>
  );
}

function Social({ p }: { p: Palette }) {
  return (
    <>
      <H p={p} title="Connect social accounts" sub="Optional. Never required to use your email." />
      <Row
        p={p}
        icon="person-outline"
        title="Recognize people you follow"
        sub="Show a sender's public profile name next to their emails, if the platform allows it."
      />
      <Row p={p} icon="share-outline" title="Share on purpose" sub="Share an email card to a platform only when you choose to." />
      <View style={[styles.note, { backgroundColor: p.surfaceAlt }]}>
        <Ionicons name="information-circle-outline" size={18} color={p.textMuted} />
        <Text style={{ color: p.textMuted, flex: 1, fontSize: 13, lineHeight: 18 }}>
          Each platform decides what it shares. A real connection would use only its official sign-in and the permissions you approve, and
          could not read your feeds, messages or contacts beyond that. These connections are demo only.
        </Text>
      </View>
      <SocialList p={p} />
    </>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { height: 8, borderRadius: 4 },
  h1: { fontSize: 30, fontWeight: '800', letterSpacing: -0.5, lineHeight: 36 },
  h2: { fontSize: 22, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16 },
  rowIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingHorizontal: 24, gap: 6 },
  primary: { borderRadius: 16, paddingVertical: 16, alignItems: 'center' },
  secondary: { paddingVertical: 12, alignItems: 'center' },
  logo: { width: 76, height: 76, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, gap: 14 },
  note: { flexDirection: 'row', gap: 10, padding: 12, borderRadius: 12, alignItems: 'center' },
  demo: { height: 200, borderRadius: 18, overflow: 'hidden' },
});
