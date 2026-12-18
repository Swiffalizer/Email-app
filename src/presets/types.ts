import type { ComponentType } from 'react';
import type { GestureMap } from '@/interaction/gestures';
import type { Palette } from '@/theme/palette';

export type PresetId = 'gallery' | 'stream';

/**
 * The data half of a preset: names, gesture defaults, motion and palette.
 * A preset never touches mail storage directly; it calls shared actions,
 * so adding a preset never changes the email core.
 */
export type PresetDefinition = {
  id: PresetId;
  name: string;
  tagline: string;
  /** Plain-text description of the habits it borrows; no brand assets. */
  inspiredBy: string;
  browse: 'list' | 'one-at-a-time';
  gestures: GestureMap;
  /** Spring used for cards and transitions. */
  spring: { damping: number; stiffness: number; mass: number };
  palette: { light: Palette; dark: Palette };
};

/** The view half: the screens a preset renders on top of the shared core. */
export type PresetScreens = {
  Inbox: ComponentType;
  Reader: ComponentType<{ threadId: string }>;
};
