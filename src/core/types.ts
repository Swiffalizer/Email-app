// Core email domain types. These are provider-agnostic: the simulated data
// source and future Gmail / Outlook / IMAP adapters all produce these shapes.
// Gallery and Stream both render from exactly this data.

export type FolderId = 'inbox' | 'archive' | 'trash' | 'sent';

export type Contact = {
  name: string;
  email: string;
  /** Hue (0-360) used to draw an original initials avatar. */
  hue: number;
  /** Sender identity checked by the provider (for example via BIMI/DMARC later). */
  verified?: boolean;
};

/** Key into the local media registry (src/core/media.ts). Stored as a string so persisted mail survives app updates. */
export type MediaSource = string;

export type Caption = { start: number; end: number; text: string };

export type DocPage = { heading?: string; lines: string[] };

type AttachmentBase = { id: string; name: string; sizeKb: number };

export type Attachment =
  | (AttachmentBase & {
      kind: 'image';
      /** Real image file. Forwarded or user-sent images without a file fall back to hues. */
      src?: MediaSource;
      hues?: [number, number];
      /** Width / height. */
      aspect?: number;
      alt?: string;
    })
  | (AttachmentBase & {
      kind: 'video';
      src: MediaSource;
      poster: MediaSource;
      durationSec: number;
      aspect: number;
      captions?: Caption[];
    })
  | (AttachmentBase & { kind: 'pdf' | 'doc' | 'sheet' | 'other'; pages?: DocPage[] });

/** Simulated sanitized HTML. A real adapter converts provider HTML to these safe blocks. */
export type RichBlock =
  | { type: 'heading'; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'image'; alt: string; src?: MediaSource; aspect?: number; remote: true }
  | { type: 'button'; label: string; url: string }
  | { type: 'list'; items: string[] }
  | { type: 'divider' };

export type OrderInfo = {
  kind: 'shipping' | 'receipt';
  merchant: string;
  orderNo: string;
  items: { name: string; qty: number; price: number }[];
  total: number;
  currency: string;
  carrier?: string;
  tracking?: string;
  trackingUrl?: string;
  /** 0 ordered, 1 shipped, 2 out for delivery, 3 delivered */
  stage?: 0 | 1 | 2 | 3;
  eta?: string;
  paidWith?: string;
};

export type ExternalLink = { url: string; title: string; kind: 'video' | 'page' };

export type Message = {
  id: string;
  from: Contact;
  to: Contact[];
  cc?: Contact[];
  /** ISO timestamp */
  date: string;
  /** Plain-text body; always present so every email can be read as text. */
  body: string;
  /** Sanitized rich layout, when the original email was HTML. */
  rich?: RichBlock[];
  /** Number of tracking pixels removed when sanitizing. */
  trackersBlocked?: number;
  attachments?: Attachment[];
  order?: OrderInfo;
  links?: ExternalLink[];
};

export type Category = 'personal' | 'work' | 'promo' | 'update' | 'newsletter';

export type Thread = {
  id: string;
  subject: string;
  messages: Message[];
  folder: FolderId;
  unread: boolean;
  starred: boolean;
  bookmarked: boolean;
  important?: boolean;
  category: Category;
  /** ISO time the thread returns to the inbox. */
  snoozedUntil?: string;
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

export function isSnoozed(t: Thread, now = Date.now()) {
  return !!t.snoozedUntil && new Date(t.snoozedUntil).getTime() > now;
}

export function wordCount(text: string) {
  return text.split(/\s+/).filter(Boolean).length;
}
