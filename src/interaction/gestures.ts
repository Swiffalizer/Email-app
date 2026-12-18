// Gesture vocabulary and the actions they can trigger. Gallery cards and the
// Stream reader each have a default map, and the user can remap either one.
import { useSettings } from '@/core/settingsStore';

export type Surface = 'gallery' | 'stream';

export type GestureId = 'swipeLeft' | 'swipeRight' | 'doubleTap' | 'longPress' | 'tap';

export type ActionId =
  | 'archive'
  | 'delete'
  | 'reply'
  | 'forward'
  | 'star'
  | 'bookmark'
  | 'toggleRead'
  | 'snooze'
  | 'select'
  | 'open'
  | 'menu'
  | 'none';

export type GestureMap = Record<GestureId, ActionId>;

export const GESTURE_LABELS: Record<GestureId, string> = {
  swipeLeft: 'Swipe left',
  swipeRight: 'Swipe right',
  doubleTap: 'Double-tap',
  longPress: 'Long press',
  tap: 'Tap',
};

export const GESTURE_HINTS: Record<GestureId, string> = {
  swipeLeft: 'Drag an email toward the left edge',
  swipeRight: 'Drag an email toward the right edge',
  doubleTap: 'Two quick taps on an email',
  longPress: 'Press and hold an email',
  tap: 'A single tap on an email',
};

export const ACTION_LABELS: Record<ActionId, string> = {
  archive: 'Archive',
  delete: 'Delete',
  reply: 'Reply',
  forward: 'Forward',
  star: 'Star',
  bookmark: 'Save for later',
  toggleRead: 'Mark read / unread',
  snooze: 'Snooze',
  select: 'Select',
  open: 'Open in Stream',
  menu: 'Show actions menu',
  none: 'Do nothing',
};

/** Ionicons glyph names; generic symbols, not any app's brand marks. */
export const ACTION_ICONS: Record<ActionId, string> = {
  archive: 'archive-outline',
  delete: 'trash-outline',
  reply: 'arrow-undo-outline',
  forward: 'arrow-redo-outline',
  star: 'star',
  bookmark: 'bookmark',
  toggleRead: 'mail-unread-outline',
  snooze: 'time-outline',
  select: 'checkmark-circle-outline',
  open: 'open-outline',
  menu: 'ellipsis-horizontal',
  none: 'remove-outline',
};

/** Actions that remove mail from view and therefore get an undo toast. */
export const DESTRUCTIVE: ActionId[] = ['archive', 'delete'];

export const REMAPPABLE: GestureId[] = ['swipeLeft', 'swipeRight', 'doubleTap', 'longPress'];

/** Gestures the user can remap on each surface. */
export const REMAPPABLE_ON: Record<Surface, GestureId[]> = {
  gallery: REMAPPABLE,
  stream: ['doubleTap', 'longPress'],
};

export const ASSIGNABLE_ACTIONS: ActionId[] = [
  'archive',
  'delete',
  'reply',
  'forward',
  'star',
  'bookmark',
  'toggleRead',
  'snooze',
  'select',
  'open',
  'menu',
  'none',
];

export const DEFAULT_GESTURES: Record<Surface, GestureMap> = {
  gallery: { tap: 'open', doubleTap: 'star', swipeLeft: 'archive', swipeRight: 'toggleRead', longPress: 'menu' },
  // In Stream these only apply to the header, never to message text. Sideways
  // swipes are reserved for navigation there (swipe left returns to Gallery).
  stream: { tap: 'none', doubleTap: 'star', swipeLeft: 'none', swipeRight: 'none', longPress: 'menu' },
};

export const SURFACE_LABELS: Record<Surface, string> = { gallery: 'Gallery cards', stream: 'Stream header' };

/** Defaults merged with the user's own remapping. */
export function useGestureMap(surface: Surface): GestureMap {
  const overrides = useSettings((s) => s.gestureOverrides[surface]);
  const map = { ...DEFAULT_GESTURES[surface], ...overrides };
  // Older saved remaps of Stream swipes are ignored now that swipes navigate.
  if (surface === 'stream') return { ...map, swipeLeft: 'none', swipeRight: 'none' };
  return map;
}
