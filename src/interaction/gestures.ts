// Gesture vocabulary and the actions they can trigger. Presets ship a default
// map; the user can override any remappable gesture per preset.

export type GestureId = 'swipeLeft' | 'swipeRight' | 'doubleTap' | 'longPress' | 'tap';

export type ActionId =
  | 'archive'
  | 'delete'
  | 'reply'
  | 'forward'
  | 'star'
  | 'bookmark'
  | 'toggleRead'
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
  open: 'Open email',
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
  open: 'open-outline',
  menu: 'ellipsis-horizontal',
  none: 'remove-outline',
};

/** Actions that remove mail from view and therefore get an undo toast. */
export const DESTRUCTIVE: ActionId[] = ['archive', 'delete'];

export const REMAPPABLE: GestureId[] = ['swipeLeft', 'swipeRight', 'doubleTap', 'longPress'];

export const ASSIGNABLE_ACTIONS: ActionId[] = [
  'archive',
  'delete',
  'reply',
  'forward',
  'star',
  'bookmark',
  'toggleRead',
  'open',
  'menu',
  'none',
];
