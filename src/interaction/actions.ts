// Shared action dispatcher. Gestures, buttons and menus in every preset call
// performAction, so behavior, haptics and undo are identical everywhere.
import { router } from 'expo-router';
import { create } from 'zustand';
import { useMail } from '@/core/mailStore';
import type { ActionId } from './gestures';
import { haptics } from './haptics';
import { showToast } from './toast';

type SheetState = { threadId: string | null; open: (id: string) => void; close: () => void };
export const useActionSheet = create<SheetState>((set) => ({
  threadId: null,
  open: (threadId) => set({ threadId }),
  close: () => set({ threadId: null }),
}));

export type ActionSource = 'gesture' | 'button';

export function performAction(action: ActionId, threadId: string, source: ActionSource = 'button') {
  const mail = useMail.getState();
  const t = mail.threads.find((x) => x.id === threadId);
  if (!t) return;

  switch (action) {
    case 'archive': {
      const prev = t.folder;
      const to = prev === 'archive' ? 'inbox' : 'archive';
      mail.move(threadId, to);
      haptics.impact('medium');
      showToast({
        message: to === 'archive' ? 'Archived' : 'Moved to Inbox',
        icon: 'archive-outline',
        undo: () => useMail.getState().move(threadId, prev),
      });
      return;
    }
    case 'delete': {
      const prev = t.folder;
      if (prev === 'trash') {
        mail.move(threadId, 'inbox');
        haptics.impact('light');
        showToast({ message: 'Restored to Inbox', icon: 'refresh', undo: () => useMail.getState().move(threadId, 'trash') });
        return;
      }
      // Never a permanent delete: mail goes to Trash and can be undone.
      mail.move(threadId, 'trash');
      haptics.impact('heavy');
      showToast({
        message: 'Moved to Trash',
        icon: 'trash-outline',
        undo: () => useMail.getState().move(threadId, prev),
      });
      return;
    }
    case 'star': {
      mail.setStarred(threadId, !t.starred);
      haptics.impact(t.starred ? 'light' : 'medium');
      if (source === 'gesture' && t.starred) showToast({ message: 'Star removed', icon: 'star-outline' });
      return;
    }
    case 'bookmark': {
      mail.setBookmarked(threadId, !t.bookmarked);
      haptics.impact('light');
      showToast({
        message: t.bookmarked ? 'Removed from Saved' : 'Saved for later',
        icon: t.bookmarked ? 'bookmark-outline' : 'bookmark',
        undo: () => useMail.getState().setBookmarked(threadId, t.bookmarked),
      });
      return;
    }
    case 'toggleRead': {
      mail.setUnread(threadId, !t.unread);
      haptics.tick();
      showToast({ message: t.unread ? 'Marked as read' : 'Marked as unread', icon: 'mail-unread-outline' });
      return;
    }
    case 'reply':
      haptics.impact('light');
      router.push({ pathname: '/compose', params: { mode: 'reply', threadId } });
      return;
    case 'forward':
      haptics.impact('light');
      router.push({ pathname: '/compose', params: { mode: 'forward', threadId } });
      return;
    case 'open':
      if (t.unread) mail.setUnread(threadId, false);
      router.push({ pathname: '/thread/[id]', params: { id: threadId } });
      return;
    case 'menu':
      haptics.impact('medium');
      useActionSheet.getState().open(threadId);
      return;
    case 'none':
      return;
  }
}
