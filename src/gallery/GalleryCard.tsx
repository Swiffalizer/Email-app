// One Gallery card. Its layout adapts to what the email really contains:
// photos and video show their own frames, documents show the file, orders
// show status, and text-only email gets a typographic card with no image.
import { Ionicons } from '@expo/vector-icons';
import { memo, useCallback, useEffect, useRef, type ComponentRef } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { AttachmentImage, Avatar, timeAgo } from '@/components/bits';
import { docMeta } from '@/content/DocumentCard';
import { StageBar, STAGES } from '@/content/OrderCard';
import { useRemoteImagesAllowed } from '@/content/RichContent';
import {
  contentKind,
  firstOfKind,
  formatDuration,
  formatMoney,
  heroImage,
  KIND_ICONS,
  KIND_LABELS,
  readMinutes,
  type ContentKind,
} from '@/core/contentKind';
import { media } from '@/core/media';
import { counterpart, lastMessage, snippet, threadAttachments, type Thread } from '@/core/types';
import { GestureSurface } from '@/interaction/GestureSurface';
import { haptics } from '@/interaction/haptics';
import { useMotion } from '@/interaction/motion';
import { openStream, registerCard, useSelection } from '@/interaction/stream';
import type { Palette } from '@/theme/palette';
import { hueTint } from '@/theme/palette';

type Props = { thread: Thread; width: number; p: Palette; selecting: boolean; selected: boolean };

/** Rough height used to balance the two masonry columns. */
export function estimateCardHeight(t: Thread, width: number): number {
  const kind = contentKind(t);
  const meta = 118;
  switch (kind) {
    case 'photos': {
      const a = firstOfKind(t, 'image');
      return meta + width / clampAspect(a?.aspect ?? 1);
    }
    case 'video': {
      const v = firstOfKind(t, 'video');
      return meta + width / clampAspect(v?.aspect ?? 1);
    }
    case 'promo':
    case 'newsletter':
      return meta + width / 1.9;
    case 'document':
      return meta + 96;
    case 'shipping':
    case 'receipt':
      return meta + 92;
    case 'longform':
      return meta + 120;
    default:
      return meta + 70;
  }
}

const clampAspect = (a: number) => Math.max(0.75, Math.min(1.9, a));

function GalleryCardInner({ thread, width, p, selecting, selected }: Props) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const motion = useMotion();
  const burst = useSharedValue(0);
  const kind = contentKind(thread);
  const last = lastMessage(thread);
  const who = counterpart(thread);
  const imagesAllowed = useRemoteImagesAllowed(last);

  useEffect(
    () =>
      registerCard(
        thread.id,
        () =>
          new Promise((resolve) => {
            if (!ref.current) return resolve(null);
            ref.current.measureInWindow((x, y, w, h) => resolve(w ? { x, y, width: w, height: h } : null));
          }),
      ),
    [thread.id],
  );

  const onTap = useCallback(() => {
    if (selecting) {
      haptics.tick();
      useSelection.getState().toggle(thread.id);
    } else {
      haptics.impact('light');
      openStream(thread.id);
    }
  }, [selecting, thread.id]);

  const onDoubleTap = useCallback(
    (action: string) => {
      if (action !== 'star' || thread.starred || !motion) return;
      burst.set(
        withSequence(
          withTiming(1, { duration: 240, easing: Easing.out(Easing.back(2.2)) }),
          withDelay(300, withTiming(0, { duration: 200 })),
        ),
      );
    },
    [burst, motion, thread.starred],
  );

  const burstStyle = useAnimatedStyle(() => ({
    opacity: burst.value,
    transform: [{ scale: 0.4 + burst.value * 0.8 }, { rotate: `${(1 - burst.value) * -25}deg` }],
  }));

  const count = thread.messages.length;
  const atts = threadAttachments(thread).length;
  const a11y = [
    thread.unread ? 'Unread.' : '',
    `${who.name}.`,
    thread.subject + '.',
    KIND_LABELS[kind] + '.',
    thread.starred ? 'Starred.' : '',
    selecting ? (selected ? 'Selected.' : 'Not selected.') : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <GestureSurface
      threadId={thread.id}
      surface="gallery"
      radius={18}
      swipeEnabled={!selecting}
      onTap={onTap}
      onDoubleTap={selecting ? undefined : onDoubleTap}
      accessibilityLabel={a11y}
      style={{ width, marginBottom: 12 }}
    >
      <View
        ref={ref}
        collapsable={false}
        style={[
          styles.card,
          {
            backgroundColor: p.surface,
            borderColor: selected ? p.accent : thread.unread ? p.border : 'transparent',
            borderWidth: selected ? 2.5 : StyleSheet.hairlineWidth,
          },
        ]}
      >
        <CardMedia thread={thread} kind={kind} width={width} p={p} imagesAllowed={imagesAllowed} />
        <View style={styles.meta}>
          <View style={styles.from}>
            <Avatar contact={who} size={22} dark={p.dark} />
            <Text style={[styles.name, { color: p.text, fontWeight: thread.unread ? '800' : '600' }]} numberOfLines={1}>
              {who.name}
            </Text>
            <Text style={{ color: p.textMuted, fontSize: 11 }}>{timeAgo(last.date)}</Text>
          </View>
          <Text style={[styles.subject, { color: p.text, fontWeight: thread.unread ? '800' : '600' }]} numberOfLines={2}>
            {thread.subject}
          </Text>
          {kind !== 'text' && kind !== 'longform' ? (
            <Text style={{ color: p.textMuted, fontSize: 12.5, lineHeight: 17 }} numberOfLines={2}>
              {snippet(last.body, 90)}
            </Text>
          ) : null}
          <View style={styles.badges}>
            {thread.unread ? <View style={[styles.dot, { backgroundColor: p.accent }]} accessibilityLabel="Unread" /> : null}
            <Ionicons name={KIND_ICONS[kind] as never} size={13} color={p.textMuted} />
            {count > 1 ? <Text style={[styles.badgeText, { color: p.textMuted }]}>{count}</Text> : null}
            {atts > 0 ? (
              <>
                <Ionicons name="attach" size={13} color={p.textMuted} />
                <Text style={[styles.badgeText, { color: p.textMuted }]}>{atts}</Text>
              </>
            ) : null}
            <View style={{ flex: 1 }} />
            {thread.important ? <Ionicons name="flag" size={13} color={p.accent2} accessibilityLabel="Important" /> : null}
            {thread.bookmarked ? <Ionicons name="bookmark" size={13} color={p.accent} /> : null}
            {thread.starred ? <Ionicons name="star" size={14} color={p.star} accessibilityLabel="Starred" /> : null}
          </View>
        </View>
        {selecting ? (
          <View style={[styles.check, { backgroundColor: selected ? p.accent : 'rgba(0,0,0,0.35)', borderColor: '#fff' }]}>
            {selected ? <Ionicons name="checkmark" size={16} color="#fff" /> : null}
          </View>
        ) : null}
        <Animated.View pointerEvents="none" style={[styles.burst, burstStyle]}>
          <Ionicons name="star" size={64} color={p.star} />
        </Animated.View>
      </View>
    </GestureSurface>
  );
}

export const GalleryCard = memo(GalleryCardInner);

function CardMedia({
  thread,
  kind,
  width,
  p,
  imagesAllowed,
}: {
  thread: Thread;
  kind: ContentKind;
  width: number;
  p: Palette;
  imagesAllowed: boolean;
}) {
  const last = lastMessage(thread);
  switch (kind) {
    case 'photos': {
      const imgs = threadAttachments(thread).filter((a) => a.kind === 'image');
      const a = imgs[0];
      const h = width / clampAspect(a.kind === 'image' ? (a.aspect ?? 1) : 1);
      return (
        <View>
          <AttachmentImage att={a} dark={p.dark} style={{ width: '100%', height: h, backgroundColor: p.surfaceAlt }} />
          {imgs.length > 1 ? (
            <View style={styles.overlayBadge}>
              <Ionicons name="images" size={12} color="#fff" />
              <Text style={styles.overlayText}>{imgs.length}</Text>
            </View>
          ) : null}
        </View>
      );
    }
    case 'video': {
      const v = firstOfKind(thread, 'video')!;
      const h = width / clampAspect(v.aspect);
      return (
        <View>
          <Image
            source={media(v.poster)}
            style={{ width: '100%', height: h, backgroundColor: '#000' }}
            resizeMode="cover"
            accessibilityLabel={`Video preview for ${v.name}`}
          />
          <View style={styles.playCenter} pointerEvents="none">
            <View style={styles.play}>
              <Ionicons name="play" size={22} color="#fff" />
            </View>
          </View>
          <View style={styles.overlayBadge}>
            <Text style={styles.overlayText}>{formatDuration(v.durationSec)}</Text>
          </View>
        </View>
      );
    }
    case 'promo':
    case 'newsletter': {
      const hero = heroImage(thread);
      if (hero && imagesAllowed && media(hero.src)) {
        return (
          <Image source={media(hero.src)} style={{ width: '100%', height: width / 1.9 }} resizeMode="cover" accessibilityLabel={hero.alt} />
        );
      }
      // Images not loaded: show the email's own words, not a stand-in picture.
      return (
        <View style={[styles.textBlock, { backgroundColor: p.surfaceAlt }]}>
          <View style={styles.kindRow}>
            <Ionicons name={KIND_ICONS[kind] as never} size={13} color={p.textMuted} />
            <Text style={[styles.kindText, { color: p.textMuted }]}>{KIND_LABELS[kind]}</Text>
            {hero ? <Ionicons name="image-outline" size={12} color={p.textMuted} accessibilityLabel="Images blocked" /> : null}
          </View>
          <Text style={{ color: p.text, fontSize: 15, lineHeight: 20, fontWeight: '600' }} numberOfLines={4}>
            {snippet(last.body, 110)}
          </Text>
        </View>
      );
    }
    case 'document': {
      const d = threadAttachments(thread).find((a) => a.kind === 'pdf' || a.kind === 'doc' || a.kind === 'sheet')!;
      return (
        <View style={[styles.docBlock, { backgroundColor: p.surfaceAlt }]}>
          <View style={[styles.docIcon, { backgroundColor: d.kind === 'pdf' ? '#E5484D' : p.accent }]}>
            <Ionicons name="document-text" size={20} color="#fff" />
          </View>
          <Text style={{ color: p.text, fontWeight: '700', fontSize: 13 }} numberOfLines={2}>
            {d.name}
          </Text>
          <Text style={{ color: p.textMuted, fontSize: 11 }}>{d.kind !== 'image' && d.kind !== 'video' ? docMeta(d) : ''}</Text>
        </View>
      );
    }
    case 'shipping': {
      const o = last.order!;
      return (
        <View style={[styles.textBlock, { backgroundColor: p.surfaceAlt, gap: 8 }]}>
          <View style={styles.kindRow}>
            <Ionicons name="cube-outline" size={14} color={p.success} />
            <Text style={[styles.kindText, { color: p.success }]}>{STAGES[o.stage ?? 0]}</Text>
          </View>
          {o.eta ? (
            <Text style={{ color: p.text, fontSize: 18, fontWeight: '800' }} numberOfLines={1}>
              {o.eta}
            </Text>
          ) : null}
          <StageBar stage={o.stage ?? 0} p={p} compact />
          <Text style={{ color: p.textMuted, fontSize: 11 }} numberOfLines={1}>
            {o.items.length} item{o.items.length > 1 ? 's' : ''} · {o.carrier ?? o.merchant}
          </Text>
        </View>
      );
    }
    case 'receipt': {
      const o = last.order!;
      return (
        <View style={[styles.textBlock, { backgroundColor: p.surfaceAlt, gap: 4 }]}>
          <View style={styles.kindRow}>
            <Ionicons name="receipt-outline" size={14} color={p.textMuted} />
            <Text style={[styles.kindText, { color: p.textMuted }]}>Receipt</Text>
          </View>
          <Text style={{ color: p.text, fontSize: 24, fontWeight: '800' }}>{formatMoney(o.total, o.currency)}</Text>
          <Text style={{ color: p.textMuted, fontSize: 11 }} numberOfLines={1}>
            {o.merchant} · {o.items.length} line{o.items.length > 1 ? 's' : ''}
          </Text>
        </View>
      );
    }
    case 'longform':
      return (
        <View style={[styles.textBlock, { backgroundColor: hueTint(counterpart(thread).hue, p.dark) }]}>
          <View style={styles.kindRow}>
            <Ionicons name="reader-outline" size={13} color={p.textMuted} />
            <Text style={[styles.kindText, { color: p.textMuted }]}>{readMinutes(last.body)} min read</Text>
          </View>
          <Text style={{ color: p.text, fontSize: 15, lineHeight: 22, fontStyle: 'italic' }} numberOfLines={5}>
            {snippet(last.body, 170)}
          </Text>
        </View>
      );
    default:
      return (
        <View style={[styles.textBlock, { backgroundColor: hueTint(counterpart(thread).hue, p.dark) }]}>
          <Text style={{ color: p.text, fontSize: 16, lineHeight: 22, fontWeight: '500' }} numberOfLines={4}>
            {snippet(last.body, 120)}
          </Text>
        </View>
      );
  }
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, overflow: 'hidden' },
  meta: { padding: 10, gap: 5 },
  from: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { fontSize: 12.5, flex: 1 },
  subject: { fontSize: 14, lineHeight: 18 },
  badges: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  badgeText: { fontSize: 11, marginRight: 4 },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 2 },
  check: {
    position: 'absolute',
    top: 8,
    left: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  burst: { position: 'absolute', alignSelf: 'center', top: '25%' },
  overlayBadge: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  overlayText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  playCenter: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  play: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 3,
  },
  textBlock: { padding: 14, gap: 6 },
  kindRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  kindText: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4 },
  docBlock: { padding: 14, gap: 6, alignItems: 'flex-start' },
  docIcon: { width: 36, height: 44, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
});
