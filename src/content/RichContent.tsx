// Safe rendering of HTML email. The provider's HTML is turned into a small set
// of safe blocks (no scripts, no styles that can hide text, no forms). Remote
// images stay blocked unless the sender is verified or the reader allows them,
// and tracking pixels are always removed.
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { media } from '@/core/media';
import { useSettings } from '@/core/settingsStore';
import type { Message } from '@/core/types';
import { haptics } from '@/interaction/haptics';
import type { Palette } from '@/theme/palette';
import { confirmOpen, domainOf } from './safeLinks';

export function useRemoteImagesAllowed(m: Message) {
  const policy = useSettings((s) => s.remoteImages);
  return policy === 'always' || (policy === 'verified' && !!m.from.verified);
}

export function RichContent({ m, p, width }: { m: Message; p: Palette; width: number }) {
  const policyAllows = useRemoteImagesAllowed(m);
  const [shown, setShown] = useState(false);
  const allowed = policyAllows || shown;
  const blocks = m.rich ?? [];
  const hasImages = blocks.some((b) => b.type === 'image');
  return (
    <View style={{ gap: 14 }}>
      {hasImages || m.trackersBlocked ? (
        <View style={[styles.banner, { backgroundColor: p.surfaceAlt }]}>
          <Ionicons name={allowed ? 'shield-checkmark-outline' : 'shield-outline'} size={18} color={p.success} />
          <Text style={{ color: p.textMuted, fontSize: 13, flex: 1 }}>
            {allowed
              ? policyAllows && m.from.verified && !shown
                ? 'Images shown for this verified sender.'
                : 'Images shown.'
              : 'Remote images blocked to protect your privacy.'}
            {m.trackersBlocked ? ` ${m.trackersBlocked} tracker${m.trackersBlocked > 1 ? 's' : ''} removed.` : ''}
          </Text>
          {!allowed && hasImages ? (
            <Pressable
              onPress={() => {
                haptics.tick();
                setShown(true);
              }}
              accessibilityRole="button"
              hitSlop={8}
            >
              <Text style={{ color: p.accent, fontWeight: '700' }}>Show images</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {blocks.map((b, i) => {
        switch (b.type) {
          case 'heading':
            return (
              <Text key={i} selectable style={[styles.h, { color: p.text }]} accessibilityRole="header">
                {b.text}
              </Text>
            );
          case 'paragraph':
            return (
              <Text key={i} selectable style={[styles.para, { color: p.text }]}>
                {b.text}
              </Text>
            );
          case 'list':
            return (
              <View key={i} style={{ gap: 6 }}>
                {b.items.map((it, j) => (
                  <Text key={j} selectable style={[styles.para, { color: p.text }]}>
                    {'•  '}
                    {it}
                  </Text>
                ))}
              </View>
            );
          case 'divider':
            return <View key={i} style={{ height: StyleSheet.hairlineWidth, backgroundColor: p.border }} />;
          case 'button':
            return (
              <Pressable
                key={i}
                onPress={() => confirmOpen(b.url)}
                accessibilityRole="link"
                accessibilityHint={`Opens ${domainOf(b.url)} after you confirm`}
                style={({ pressed }) => [styles.cta, { backgroundColor: p.text, opacity: pressed ? 0.75 : 1 }]}
              >
                <Text style={{ color: p.bg, fontWeight: '700', fontSize: 15 }}>{b.label}</Text>
                <Text style={{ color: p.bg, opacity: 0.7, fontSize: 12 }}>{domainOf(b.url)}</Text>
              </Pressable>
            );
          case 'image': {
            const aspect = b.aspect ?? 2;
            if (allowed && media(b.src)) {
              return (
                <Image
                  key={i}
                  source={media(b.src)}
                  accessibilityLabel={b.alt}
                  style={{ width, height: width / aspect, borderRadius: 14 }}
                  resizeMode="cover"
                />
              );
            }
            return (
              <View
                key={i}
                style={[styles.blocked, { width, height: Math.min(width / aspect, 160), borderColor: p.border }]}
                accessibilityLabel={`Blocked image: ${b.alt}`}
              >
                <Ionicons name="image-outline" size={22} color={p.textMuted} />
                <Text style={{ color: p.textMuted, fontSize: 13, textAlign: 'center' }} numberOfLines={3}>
                  {b.alt}
                </Text>
              </View>
            );
          }
        }
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12 },
  h: { fontSize: 20, fontWeight: '700', lineHeight: 26 },
  para: { fontSize: 16, lineHeight: 24 },
  cta: { alignSelf: 'flex-start', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 14, gap: 2 },
  blocked: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 12 },
});
