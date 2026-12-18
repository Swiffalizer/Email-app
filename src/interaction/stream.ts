// Shared navigation state between Gallery and Stream. Stream is drawn on top
// of Gallery (Gallery stays mounted), so the grid keeps its scroll position
// and the opening animation can grow out of the card that was tapped.
import { create } from 'zustand';
import { useMail } from '@/core/mailStore';

export type Rect = { x: number; y: number; width: number; height: number };

type StreamState = {
  /** The email shown in Stream, or null when Gallery is in front. */
  openId: string | null;
  origin: Rect | null;
  open: (id: string, origin: Rect | null) => void;
  setId: (id: string) => void;
  close: () => void;
};

export const useStream = create<StreamState>((set) => ({
  openId: null,
  origin: null,
  open: (openId, origin) => set({ openId, origin }),
  setId: (openId) => set({ openId }),
  close: () => set({ openId: null }),
}));

// Gallery cards register a measure function so Stream can expand from, and
// collapse back into, the right card.
type Measure = () => Promise<Rect | null>;
const cards = new Map<string, Measure>();

export function registerCard(id: string, measure: Measure) {
  cards.set(id, measure);
  return () => {
    if (cards.get(id) === measure) cards.delete(id);
  };
}

export async function measureCard(id: string): Promise<Rect | null> {
  const m = cards.get(id);
  if (!m) return null;
  try {
    return await m();
  } catch {
    return null;
  }
}

/** Open an email in Stream, expanding from its Gallery card when it is on screen. */
export async function openStream(id: string) {
  const mail = useMail.getState();
  const t = mail.threads.find((x) => x.id === id);
  if (t?.unread) mail.setUnread(id, false);
  const rect = await measureCard(id);
  useStream.getState().open(id, rect);
}

type SelectionState = {
  active: boolean;
  ids: string[];
  start: (id?: string) => void;
  toggle: (id: string) => void;
  setAll: (ids: string[]) => void;
  clear: () => void;
};

export const useSelection = create<SelectionState>((set) => ({
  active: false,
  ids: [],
  start: (id) => set({ active: true, ids: id ? [id] : [] }),
  toggle: (id) => set((s) => ({ ids: s.ids.includes(id) ? s.ids.filter((x) => x !== id) : [...s.ids, id] })),
  setAll: (ids) => set({ ids }),
  clear: () => set({ active: false, ids: [] }),
}));
