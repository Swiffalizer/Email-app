// The media-adaptive content renderer. Given one message it lays out exactly
// what the message contains: video, photos, an order summary, safe rich
// content or plain text, links and documents. Nothing is shown for content
// that is not there, so there are never empty media boxes.
import { Ionicons } from '@expo/vector-icons';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { wordCount, type Attachment, type ExternalLink, type Message } from '@/core/types';
import type { Palette } from '@/theme/palette';
import { DocumentCard } from './DocumentCard';
import { ImageCarousel } from './ImageCarousel';
import { OrderCard } from './OrderCard';
import { RichContent } from './RichContent';
import { confirmOpen, domainOf } from './safeLinks';
import { VideoBlock } from './VideoBlock';

const SERIF = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' });

export function BodyText({ text, p }: { text: string; p: Palette }) {
  const words = wordCount(text);
  const style =
    words <= 40
      ? { fontSize: 20, lineHeight: 29, fontWeight: '500' as const }
      : words > 220
        ? { fontSize: 18, lineHeight: 30, fontFamily: SERIF }
        : { fontSize: 17, lineHeight: 26 };
  return (
    <Text selectable style={[style, { color: p.text }]}>
      {text}
    </Text>
  );
}

export function LinkCard({ link, p }: { link: ExternalLink; p: Palette }) {
  return (
    <Pressable
      onPress={() => confirmOpen(link.url, link.kind === 'video' ? 'video link' : 'link')}
      accessibilityRole="link"
      accessibilityHint={`Opens ${domainOf(link.url)} in your browser after you confirm`}
      style={({ pressed }) => [styles.link, { backgroundColor: p.surface, borderColor: p.border, opacity: pressed ? 0.7 : 1 }]}
    >
      <View style={[styles.linkIcon, { backgroundColor: p.surfaceAlt }]}>
        <Ionicons name={link.kind === 'video' ? 'play-outline' : 'link-outline'} size={22} color={p.text} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: p.text, fontWeight: '700' }} numberOfLines={2}>
          {link.title}
        </Text>
        <Text style={{ color: p.textMuted, fontSize: 12, marginTop: 2 }}>
          {link.kind === 'video' ? 'External video' : 'Link'} · {domainOf(link.url)} · opens outside the app
        </Text>
      </View>
      <Ionicons name="open-outline" size={18} color={p.textMuted} />
    </Pressable>
  );
}

type Props = {
  m: Message;
  p: Palette;
  /** Content width. */
  width: number;
  /** Viewport height, used to keep media prominent but never taller than the screen. */
  height: number;
  /** True while this email is the one in front (video plays only then). */
  active: boolean;
};

export function MessageContent({ m, p, width, height, active }: Props) {
  const atts = m.attachments ?? [];
  const images = atts.filter((a) => a.kind === 'image');
  const videos = atts.filter((a): a is Extract<Attachment, { kind: 'video' }> => a.kind === 'video');
  const docs = atts.filter(
    (a): a is Extract<Attachment, { kind: 'pdf' | 'doc' | 'sheet' | 'other' }> =>
      a.kind === 'pdf' || a.kind === 'doc' || a.kind === 'sheet' || a.kind === 'other',
  );
  return (
    <View style={{ gap: 18 }}>
      {videos.map((v) => (
        <VideoBlock key={v.id} att={v} active={active} p={p} maxHeight={height * 0.62} />
      ))}
      {images.length ? <ImageCarousel images={images} width={width} maxHeight={height * 0.6} p={p} /> : null}
      {m.order ? <OrderCard order={m.order} p={p} /> : null}
      {m.rich ? <RichContent m={m} p={p} width={width} /> : <BodyText text={m.body} p={p} />}
      {m.links?.map((l) => (
        <LinkCard key={l.url} link={l} p={p} />
      ))}
      {docs.map((d) => (
        <DocumentCard key={d.id} att={d} p={p} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  link: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth },
  linkIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
