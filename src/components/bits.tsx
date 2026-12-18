import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Image, StyleSheet, Text, View, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';
// Gesture-handler's Pressable takes part in gesture arbitration, so a button
// inside a swipeable card wins over the card's own tap.
import { Pressable } from 'react-native-gesture-handler';
import { media } from '@/core/media';
import type { Attachment, Contact } from '@/core/types';
import { hueColor } from '@/theme/palette';

export function initials(name: string) {
  const parts = name
    .replace(/[^\p{L}\s&]/gu, '')
    .split(/\s+/)
    .filter(Boolean);
  return ((parts[0]?.[0] ?? '?') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

export function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.round(diff / 60000);
  if (m < 1) return 'now';
  if (m < 60) return `${m}m`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d}d`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function fullDate(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function Avatar({
  contact,
  size = 40,
  dark,
  ring,
  ringColor,
}: {
  contact: Contact;
  size?: number;
  dark: boolean;
  ring?: boolean;
  ringColor?: string;
}) {
  const face = (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: hueColor(contact.hue, dark),
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color: '#fff', fontWeight: '700', fontSize: size * 0.38 }}>{initials(contact.name)}</Text>
    </View>
  );
  // Verified senders get a small check badge; it never replaces their initials.
  const inner = contact.verified ? (
    <View accessibilityLabel={`${contact.name}, verified sender`}>
      {face}
      <View
        style={{
          position: 'absolute',
          right: -2,
          bottom: -2,
          width: Math.max(14, size * 0.36),
          height: Math.max(14, size * 0.36),
          borderRadius: 99,
          backgroundColor: dark ? '#1A1920' : '#fff',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name="checkmark-circle" size={Math.max(12, size * 0.32)} color="#3B82F6" />
      </View>
    </View>
  ) : (
    face
  );
  if (!ring) return inner;
  // Ring = unread mail from this sender. A soft rounded-square frame keeps it our own.
  return (
    <View
      style={{
        padding: 3,
        borderRadius: size / 2 + 6,
        borderWidth: 2.5,
        borderColor: ringColor,
      }}
    >
      {inner}
    </View>
  );
}

export const FILE_ICONS: Record<Attachment['kind'], string> = {
  image: 'image-outline',
  video: 'videocam-outline',
  pdf: 'document-text-outline',
  doc: 'document-outline',
  sheet: 'grid-outline',
  other: 'attach-outline',
};

export function formatSize(kb: number) {
  return kb >= 1000 ? `${(kb / 1000).toFixed(1)} MB` : `${kb} KB`;
}

/** An image attachment: its real file, or a neutral placeholder when the file is not available. */
export function AttachmentImage({
  att,
  style,
  dark,
  fit = 'cover',
}: {
  att: Attachment;
  style?: StyleProp<ImageStyle>;
  dark: boolean;
  fit?: 'cover' | 'contain';
}) {
  const src = att.kind === 'image' ? media(att.src) : att.kind === 'video' ? media(att.poster) : undefined;
  if (src) {
    return (
      <Image
        source={src}
        resizeMode={fit}
        style={style}
        accessibilityLabel={att.kind === 'image' ? (att.alt ?? att.name) : `Video preview for ${att.name}`}
      />
    );
  }
  return <PhotoTile att={att} dark={dark} style={style as StyleProp<ViewStyle>} />;
}

/** Placeholder for an image whose file is not on the device (no fake content). */
export function PhotoTile({ att, style, dark }: { att: Attachment; style?: StyleProp<ViewStyle>; dark: boolean }) {
  const [a, b] = (att.kind === 'image' && att.hues) || [220, 240];
  return (
    <LinearGradient
      colors={[`hsl(${a}, 70%, ${dark ? 45 : 62}%)`, `hsl(${b}, 65%, ${dark ? 32 : 48}%)`]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[{ overflow: 'hidden' }, style]}
    >
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        <Ionicons name="image-outline" size={28} color="rgba(255,255,255,0.8)" />
      </View>
    </LinearGradient>
  );
}

export function FileChip({ att, text, muted, surface }: { att: Attachment; text: string; muted: string; surface: string }) {
  return (
    <View style={[styles.fileChip, { backgroundColor: surface }]}>
      <Ionicons name={FILE_ICONS[att.kind] as never} size={20} color={text} />
      <View style={{ flexShrink: 1 }}>
        <Text style={{ color: text, fontWeight: '600', fontSize: 13 }} numberOfLines={1}>
          {att.name}
        </Text>
        <Text style={{ color: muted, fontSize: 11 }}>{formatSize(att.sizeKb)}</Text>
      </View>
    </View>
  );
}

export function IconButton({
  name,
  color,
  size = 22,
  onPress,
  label,
  style,
}: {
  name: string;
  color: string;
  size?: number;
  onPress: () => void;
  label: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={10}
      style={({ pressed }) => [{ padding: 6, opacity: pressed ? 0.5 : 1 }, style]}
    >
      <Ionicons name={name as never} size={size} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fileChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    maxWidth: 240,
  },
});
