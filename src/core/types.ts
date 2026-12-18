// Core email domain types. These are provider-agnostic: the simulated data
// source and future Gmail / Outlook / IMAP adapters all produce these shapes,
// and no UI preset ever depends on anything below this layer.

export type FolderId = 'inbox' | 'archive' | 'trash' | 'sent';

export type Contact = {
  name: string;
  email: string;
  /** Hue (0-360) used to draw an original avatar; no photos needed. */
  hue: number;
};

export type Attachment = {
  id: string;
  name: string;
  kind: 'image' | 'pdf' | 'doc' | 'sheet' | 'other';
  sizeKb: number;
  /** For simulated images: a hue pair used to paint a gradient "photo". */
  hues?: [number, number];
};

export type Message = {
  id: string;
  from: Contact;
  to: Contact[];
  cc?: Contact[];
  /** ISO timestamp */
  date: string;
  body: string;
  attachments?: Attachment[];
};

export type Category = 'personal' | 'work' | 'newsletter' | 'receipt' | 'travel' | 'social';

export type Thread = {
  id: string;
  subject: string;
  messages: Message[];
  folder: FolderId;
  unread: boolean;
  starred: boolean;
  bookmarked: boolean;
  category: Category;
};

export const ME: Contact = { name: 'You', email: 'you@example.com', hue: 210 };

export function lastMessage(t: Thread): Message {
  return t.messages[t.messages.length - 1];
}

export function threadDate(t: Thread): number {
  return new Date(lastMessage(t).date).getTime();
}

export function threadAttachments(t: Thread): Attachment[] {
  return t.messages.flatMap((m) => m.attachments ?? []);
}

export function snippet(body: string, max = 140): string {
  const flat = body.replace(/\s+/g, ' ').trim();
  return flat.length > max ? flat.slice(0, max - 1) + '…' : flat;
}

/** The person on the other side of a conversation. */
export function counterpart(t: Thread): Contact {
  for (let i = t.messages.length - 1; i >= 0; i--) {
    const m = t.messages[i];
    if (m.from.email !== ME.email) return m.from;
  }
  return t.messages[0].to[0] ?? ME;
}
