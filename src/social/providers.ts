// Mail providers and optional social networks, named in plain text only (no
// logos or brand art). Mail sign-in will use each provider's OAuth flow;
// social connections are optional modules and mocked in the prototype.

export type MailProvider = { id: string; name: string; icon: string; method: string; sampleAddress: string };

export const MAIL_PROVIDERS: MailProvider[] = [
  { id: 'google', name: 'Gmail', icon: 'mail-outline', method: 'Google sign-in (OAuth 2.0)', sampleAddress: 'you@gmail.example' },
  { id: 'microsoft', name: 'Outlook', icon: 'mail-outline', method: 'Microsoft sign-in (OAuth 2.0)', sampleAddress: 'you@outlook.example' },
  { id: 'yahoo', name: 'Yahoo Mail', icon: 'mail-outline', method: 'Yahoo sign-in (OAuth 2.0)', sampleAddress: 'you@yahoo.example' },
  {
    id: 'icloud',
    name: 'iCloud Mail',
    icon: 'mail-outline',
    method: 'App-specific password stored in the device keychain',
    sampleAddress: 'you@icloud.example',
  },
  {
    id: 'imap',
    name: 'Other (IMAP)',
    icon: 'server-outline',
    method: 'Server sign-in, credentials kept in the device keychain',
    sampleAddress: 'you@yourdomain.example',
  },
];

export type SocialNetwork = { id: string; name: string };

export const SOCIAL_NETWORKS: SocialNetwork[] = [
  { id: 'instagram', name: 'Instagram' },
  { id: 'tiktok', name: 'TikTok' },
  { id: 'x', name: 'X' },
  { id: 'reddit', name: 'Reddit' },
  { id: 'facebook', name: 'Facebook' },
  { id: 'snapchat', name: 'Snapchat' },
  { id: 'threads', name: 'Threads' },
];
