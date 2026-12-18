import { create } from 'zustand';
import type { MailView } from './mailStore';

type UiState = {
  view: MailView;
  /** Optional sender filter (Gallery's people row). */
  sender: string | null;
  setView: (v: MailView) => void;
  setSender: (email: string | null) => void;
};

export const useUi = create<UiState>((set) => ({
  view: 'inbox',
  sender: null,
  setView: (view) => set({ view, sender: null }),
  setSender: (sender) => set({ sender }),
}));
