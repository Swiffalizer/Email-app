// Stream's swipe-left-to-Gallery gesture must never fight with content that
// scrolls or scrubs sideways (photo carousels, video controls). Such content
// calls the handler from useBlockBackSwipe on touch start, which tells the
// back gesture to stand down for that touch.
import { createContext, useContext } from 'react';
import type { SharedValue } from 'react-native-reanimated';

export const BackSwipeBlock = createContext<SharedValue<boolean> | null>(null);

export function useBlockBackSwipe() {
  const block = useContext(BackSwipeBlock);
  return () => block?.set(true);
}
