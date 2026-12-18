// Single source of truth for mail data. Gallery and Stream both read from
// here, so a change made in one view shows up in the other immediately.
// Writes are local-first; a future sync engine will replay them to the provider.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createMailbox, incomingMail } from './mockData';
import { Contact, FolderId, isSnoozed, ME, Message, Thread, threadDate } from './types';

export type MailView = 'inbox' | 'starred' | 'saved' | 'snoozed' | 'archive' | 'trash' | 'sent';

type ComposeInput = {
  to: Contact[];
  subject: string;
  body: string;
};

type MailState = {
  threads: Thread[];
  move: (id: string, folder: FolderId) => void;
  setStarred: (id: string, value: boolean) => void;
  setBookmarked: (id: string, value: boolean) => void;
  setUnread: (id: string, value: boolean) => void;
  snooze: (id: string, until: string | undefined) => void;
  /** Apply one change to many threads (multi-select). */
  bulk: (ids: string[], fn: (t: Thread) => Partial<Thread>) => void;
  /** Restore exact earlier copies of threads (undo for bulk actions). */
  restore: (copies: Thread[]) => void;
  /** Simulated fetch for pull to refresh. Returns how many new emails arrived. */
  refresh: () => Promise<number>;
  received: number;
  sendNew: (input: ComposeInput) => string;
  sendReply: (threadId: string, body: string, replyAll: boolean) => void;
  sendForward: (threadId: string, input: ComposeInput) => string;
  reset: () => void;
};

let localSeq = 0;
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(++localSeq).toString(36)}`;

function patch(threads: Thread[], id: string, fn: (t: Thread) => Thread): Thread[] {
  return threads.map((t) => (t.id === id ? fn(t) : t));
}

export const useMail = create<MailState>()(
  persist(
    (set, get) => ({
      threads: createMailbox(),
      move: (id, folder) => set((s) => ({ threads: patch(s.threads, id, (t) => ({ ...t, folder })) })),
      setStarred: (id, value) => set((s) => ({ threads: patch(s.threads, id, (t) => ({ ...t, starred: value })) })),
      setBookmarked: (id, value) => set((s) => ({ threads: patch(s.threads, id, (t) => ({ ...t, bookmarked: value })) })),
      setUnread: (id, value) => set((s) => ({ threads: patch(s.threads, id, (t) => ({ ...t, unread: value })) })),
      snooze: (id, until) => set((s) => ({ threads: patch(s.threads, id, (t) => ({ ...t, snoozedUntil: until })) })),
      bulk: (ids, fn) => set((s) => ({ threads: s.threads.map((t) => (ids.includes(t.id) ? { ...t, ...fn(t) } : t)) })),
      restore: (copies) => set((s) => ({ threads: s.threads.map((t) => copies.find((c) => c.id === t.id) ?? t) })),
      received: 0,
      refresh: async () => {
        await new Promise((r) => setTimeout(r, 900));
        const next = incomingMail(get().received);
        if (!next) return 0;
        set((s) => ({ threads: [next, ...s.threads], received: s.received + 1 }));
        return 1;
      },
      sendNew: ({ to, subject, body }) => {
        const id = newId('t');
        const message: Message = { id: newId('m'), from: ME, to, date: new Date().toISOString(), body };
        const thread: Thread = {
          id,
          subject: subject.trim() || '(no subject)',
          messages: [message],
          folder: 'sent',
          unread: false,
          starred: false,
          bookmarked: false,
          category: 'personal',
        };
        set((s) => ({ threads: [thread, ...s.threads] }));
        return id;
      },
      sendReply: (threadId, body, replyAll) => {
        const t = get().threads.find((x) => x.id === threadId);
        if (!t) return;
        const others = new Map<string, Contact>();
        const last = t.messages[t.messages.length - 1];
        const lastSender = last.from.email === ME.email ? last.to[0] : last.from;
        if (lastSender) others.set(lastSender.email, lastSender);
        if (replyAll) {
          for (const m of t.messages) {
            for (const p of [m.from, ...m.to, ...(m.cc ?? [])]) {
              if (p.email !== ME.email) others.set(p.email, p);
            }
          }
        }
        const message: Message = {
          id: newId('m'),
          from: ME,
          to: [...others.values()],
          date: new Date().toISOString(),
          body,
        };
        set((s) => ({
          threads: patch(s.threads, threadId, (x) => ({
            ...x,
            messages: [...x.messages, message],
            folder: x.folder === 'trash' ? 'inbox' : x.folder,
            unread: false,
          })),
        }));
      },
      sendForward: (threadId, { to, subject, body }) => {
        const t = get().threads.find((x) => x.id === threadId);
        const id = newId('t');
        const attachments = t?.messages.flatMap((m) => m.attachments ?? []);
        const message: Message = {
          id: newId('m'),
          from: ME,
          to,
          date: new Date().toISOString(),
          body,
          attachments: attachments?.length ? attachments : undefined,
        };
        const thread: Thread = {
          id,
          subject,
          messages: [message],
          folder: 'sent',
          unread: false,
          starred: false,
          bookmarked: false,
          category: t?.category ?? 'personal',
        };
        set((s) => ({ threads: [thread, ...s.threads] }));
        return id;
      },
      reset: () => set({ threads: createMailbox(), received: 0 }),
    }),
    {
      name: 'mail-v2',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);

export function selectView(threads: Thread[], view: MailView, now = Date.now()): Thread[] {
  const list = threads.filter((t) => {
    switch (view) {
      case 'inbox':
        return t.folder === 'inbox' && !isSnoozed(t, now);
      case 'snoozed':
        return t.folder === 'inbox' && isSnoozed(t, now);
      case 'starred':
        return t.starred && t.folder !== 'trash';
      case 'saved':
        return t.bookmarked && t.folder !== 'trash';
      default:
        return t.folder === view;
    }
  });
  return list.sort((a, b) => threadDate(b) - threadDate(a));
}

export function useThread(id: string | undefined): Thread | undefined {
  return useMail((s) => s.threads.find((t) => t.id === id));
}

export const VIEW_LABELS: Record<MailView, string> = {
  inbox: 'Inbox',
  starred: 'Starred',
  saved: 'Saved',
  snoozed: 'Snoozed',
  archive: 'Archive',
  trash: 'Trash',
  sent: 'Sent',
};
