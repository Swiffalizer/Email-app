import { GalleryInbox } from './gallery/GalleryInbox';
import { GalleryReader } from './gallery/GalleryReader';
import { StreamInbox } from './stream/StreamInbox';
import { StreamReader } from './stream/StreamReader';
import type { PresetId, PresetScreens } from './types';

export const SCREENS: Record<PresetId, PresetScreens> = {
  gallery: { Inbox: GalleryInbox, Reader: GalleryReader },
  stream: { Inbox: StreamInbox, Reader: StreamReader },
};
