import { View } from 'react-native';
import { GalleryScreen } from '@/gallery/GalleryScreen';
import { StreamOverlay } from '@/stream/StreamOverlay';

/** Gallery is always mounted underneath; Stream opens on top of it. */
export default function Inbox() {
  return (
    <View style={{ flex: 1 }}>
      <GalleryScreen />
      <StreamOverlay />
    </View>
  );
}
