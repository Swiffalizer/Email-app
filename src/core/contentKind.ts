// Decides how an email is presented. Gallery cards and Stream pages both use
// this, so an email always looks like the same kind of thing in both views.
// The decision comes only from what is really in the email: no stock images
// or decorative thumbnails are ever added.
import { lastMessage, threadAttachments, wordCount, type Attachment, type Thread } from './types';

export type ContentKind = 'video' | 'photos' | 'document' | 'shipping' | 'receipt' | 'promo' | 'newsletter' | 'longform' | 'text';

export function contentKind(t: Thread): ContentKind {
  const m = lastMessage(t);
  const atts = threadAttachments(t);
  if (m.order) return m.order.kind;
  if (atts.some((a) => a.kind === 'video')) return 'video';
  if (atts.some((a) => a.kind === 'image')) return 'photos';
  if (atts.some((a) => a.kind === 'pdf' || a.kind === 'doc' || a.kind === 'sheet')) return 'document';
  if (t.category === 'promo') return 'promo';
  if (m.rich) return 'newsletter';
  if (wordCount(m.body) > 220) return 'longform';
  return 'text';
}

export const KIND_LABELS: Record<ContentKind, string> = {
  video: 'Video',
  photos: 'Photos',
  document: 'Document',
  shipping: 'Shipping',
  receipt: 'Receipt',
  promo: 'Offer',
  newsletter: 'Newsletter',
  longform: 'Long read',
  text: 'Message',
};

export const KIND_ICONS: Record<ContentKind, string> = {
  video: 'play-circle-outline',
  photos: 'images-outline',
  document: 'document-text-outline',
  shipping: 'cube-outline',
  receipt: 'receipt-outline',
  promo: 'pricetag-outline',
  newsletter: 'newspaper-outline',
  longform: 'reader-outline',
  text: 'chatbubble-ellipses-outline',
};

export function readMinutes(text: string) {
  return Math.max(1, Math.round(wordCount(text) / 220));
}

export function firstOfKind<K extends Attachment['kind']>(t: Thread, kind: K) {
  return threadAttachments(t).find((a) => a.kind === kind) as Extract<Attachment, { kind: K }> | undefined;
}

/** The email's own hero image (sender-provided), if it has one. Never a stand-in. */
export function heroImage(t: Thread) {
  const m = lastMessage(t);
  const block = m.rich?.find((b) => b.type === 'image');
  return block && block.type === 'image' ? block : undefined;
}

export function formatMoney(n: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(n);
  } catch {
    return `${currency} ${n.toFixed(2)}`;
  }
}

export function formatDuration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}
