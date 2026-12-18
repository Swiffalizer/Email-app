import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
// Gesture-handler's Pressable takes part in gesture arbitration, so a button
// inside a swipeable card wins over the card's own tap.
import { Pressable } from 'react-native-gesture-handler';
import type { Attachment, Contact } from '@/core/types';
import { hueColor } from '@/theme/palette';

export function initials(name: string) {
  const parts = name.replace(/[^\p{L}\s&]/gu, '').split(/\s+/).filter(Boolean);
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
  const inner = (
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

const FILE_ICONS: Record<Attachment['kind'], string> = {
  image: 'image-outline',
  pdf: 'document-text-outline',
  doc: 'document-outline',
  sheet: 'grid-outline',
  other: 'attach-outline',
};

export function formatSize(kb: number) {
  return kb >= 1000 ? `${(kb / 1000).toFixed(1)} MB` : `${kb} KB`;
}

/** Simulated photo: an original gradient painting from two hues. */
export function PhotoTile({ att, style, dark }: { att: Attachment; style?: StyleProp<ViewStyle>; dark: boolean }) {
  const [a, b] = att.hues ?? [200, 260];
  return (
    <LinearGradient
      colors={[`hsl(${a}, 70%, ${dark ? 45 : 62}%)`, `hsl(${b}, 65%, ${dark ? 32 : 48}%)`]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[{ overflow: 'hidden' }, style]}
    >
      <View style={[StyleSheet.absoluteFill, { opacity: 0.25 }]}>
        <View style={{ position: 'absolute', width: '70%', aspectRatio: 1, borderRadius: 999, backgroundColor: '#fff', left: '-15%', bottom: '-30%' }} />
        <View style={{ position: 'absolute', width: '40%', aspectRatio: 1, borderRadius: 999, backgroundColor: '#fff', right: '10%', top: '12%' }} />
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
