// Shared action dispatcher. Gestures, buttons and menus in Gallery and Stream
// all call performAction, so behavior, haptics and undo are identical everywhere.
import { router } from 'expo-router';
import { create } from 'zustand';
import { useMail } from '@/core/mailStore';
import type { Thread } from '@/core/types';
import type { ActionId } from './gestures';
import { haptics } from './haptics';
import { openStream, useSelection } from './stream';
import { showToast } from './toast';

type SheetState = {
  threadId: string | null;
  mode: 'actions' | 'snooze';
  open: (id: string, mode?: 'actions' | 'snooze') => void;
  close: () => void;
};
export const useActionSheet = create<SheetState>((set) => ({
  threadId: null,
  mode: 'actions',
  open: (threadId, mode = 'actions') => set({ threadId, mode }),
  close: () => set({ threadId: null }),
}));

export type ActionSource = 'gesture' | 'button';

export type SnoozeOption = { id: string; label: string; detail: string; until: () => Date };

function nextAt(hour: number, addDays: number) {
  const d = new Date();
  d.setDate(d.getDate() + addDays);
  d.setHours(hour, 0, 0, 0);
  return d;
}

export const SNOOZE_OPTIONS: SnoozeOption[] = [
  { id: 'later', label: 'Later today', detail: 'In 3 hours', until: () => new Date(Date.now() + 3 * 3600_000) },
  { id: 'tomorrow', label: 'Tomorrow morning', detail: '8:00 AM', until: () => nextAt(8, 1) },
  { id: 'weekend', label: 'This weekend', detail: 'Saturday, 9:00 AM', until: () => nextAt(9, (6 - new Date().getDay() + 7) % 7 || 7) },
  { id: 'week', label: 'Next week', detail: 'Monday, 8:00 AM', until: () => nextAt(8, (8 - new Date().getDay()) % 7 || 7) },
];

export function snoozeThread(threadId: string, option: SnoozeOption) {
  const mail = useMail.getState();
  const prev = mail.threads.find((t) => t.id === threadId)?.snoozedUntil;
  mail.snooze(threadId, option.until().toISOString());
  haptics.impact('medium');
  showToast({
    message: `Snoozed until ${option.label.toLowerCase()}`,
    icon: 'time-outline',
    undo: () => useMail.getState().snooze(threadId, prev),
  });
}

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
    case 'snooze':
      haptics.impact('light');
      useActionSheet.getState().open(threadId, 'snooze');
      return;
    case 'select':
      haptics.impact('medium');
      useSelection.getState().start(threadId);
      return;
    case 'reply':
      haptics.impact('light');
      router.push({ pathname: '/compose', params: { mode: 'reply', threadId } });
      return;
    case 'forward':
      haptics.impact('light');
      router.push({ pathname: '/compose', params: { mode: 'forward', threadId } });
      return;
    case 'open':
      openStream(threadId);
      return;
    case 'menu':
      haptics.impact('medium');
      useActionSheet.getState().open(threadId);
      return;
    case 'none':
      return;
  }
}

/** Multi-select actions. One toast with one Undo covers the whole batch. */
export function performBulk(action: 'archive' | 'delete' | 'star' | 'read' | 'unread', ids: string[]) {
  if (!ids.length) return;
  const mail = useMail.getState();
  const before: Thread[] = mail.threads.filter((t) => ids.includes(t.id));
  const n = ids.length;
  const noun = n === 1 ? 'email' : 'emails';
  const undo = () => useMail.getState().restore(before);
  switch (action) {
    case 'archive':
      mail.bulk(ids, () => ({ folder: 'archive' }));
      haptics.impact('medium');
      showToast({ message: `Archived ${n} ${noun}`, icon: 'archive-outline', undo });
      break;
    case 'delete':
      mail.bulk(ids, () => ({ folder: 'trash' }));
      haptics.impact('heavy');
      showToast({ message: `Moved ${n} ${noun} to Trash`, icon: 'trash-outline', undo });
      break;
    case 'star': {
      const all = before.every((t) => t.starred);
      mail.bulk(ids, () => ({ starred: !all }));
      haptics.impact('medium');
      showToast({ message: all ? `Removed ${n} stars` : `Starred ${n} ${noun}`, icon: 'star', undo });
      break;
    }
    case 'read':
    case 'unread':
      mail.bulk(ids, () => ({ unread: action === 'unread' }));
      haptics.tick();
      showToast({ message: `Marked ${n} as ${action}`, icon: 'mail-unread-outline', undo });
      break;
  }
}
