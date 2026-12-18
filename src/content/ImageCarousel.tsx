// Photos in an email: a swipeable carousel sized to the photos themselves.
// Tap opens the full-screen viewer with pinch and double-tap zoom.
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AttachmentImage } from '@/components/bits';
import { AttachmentViewer } from '@/components/AttachmentViewer';
import type { Attachment } from '@/core/types';
import { haptics } from '@/interaction/haptics';
import { useBlockBackSwipe } from '@/stream/backSwipe';
import type { Palette } from '@/theme/palette';

export function ImageCarousel({ images, width, maxHeight, p }: { images: Attachment[]; width: number; maxHeight: number; p: Palette }) {
  const [index, setIndex] = useState(0);
  const [viewer, setViewer] = useState<number | null>(null);
  const aspect = Math.max(0.7, Math.min(1.8, images[0]?.kind === 'image' ? (images[0].aspect ?? 1) : 1));
  const height = Math.min(maxHeight, width / aspect);
  const many = images.length > 1;
  const blockBack = useBlockBackSwipe();
  return (
    // Sideways swipes here page through photos, not back to Gallery.
    <View onTouchStart={many ? blockBack : undefined}>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        style={{ width, height, borderRadius: 18 }}
        scrollEventThrottle={32}
        onScroll={(e) => {
          const i = Math.round(e.nativeEvent.contentOffset.x / width);
          if (i !== index && i >= 0 && i < images.length) {
            setIndex(i);
            haptics.tick();
          }
        }}
      >
        {images.map((a, i) => (
          <Pressable
            key={a.id}
            onPress={() => setViewer(i)}
            accessibilityRole="imagebutton"
            accessibilityLabel={`${a.kind === 'image' && a.alt ? a.alt : a.name}. Photo ${i + 1} of ${images.length}. Opens full screen.`}
          >
            <AttachmentImage att={a} dark={p.dark} style={{ width, height, backgroundColor: p.surfaceAlt }} />
          </Pressable>
        ))}
      </ScrollView>
      {many ? (
        <View style={styles.counter} pointerEvents="none">
          <Text style={styles.counterText}>
            {index + 1}/{images.length}
          </Text>
        </View>
      ) : null}
      {many ? (
        <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {images.map((a, i) => (
            <View key={a.id} style={[styles.dot, { backgroundColor: i === index ? p.accent : p.border, width: i === index ? 16 : 6 }]} />
          ))}
        </View>
      ) : null}
      {viewer !== null ? <AttachmentViewer items={images} startIndex={viewer} dark={p.dark} onClose={() => setViewer(null)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  counter: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  counterText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 5, marginTop: 10 },
  dot: { height: 6, borderRadius: 3 },
});
