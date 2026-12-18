// Simulated but realistic mailbox. Everything here is fictional.
// The shape matches what a real provider adapter will produce later, so
// swapping this file for a Gmail or Outlook source changes no UI code.
import { Attachment, Category, Contact, ME, Message, Thread } from './types';

const c = (name: string, email: string, hue: number): Contact => ({ name, email, hue });

export const CONTACTS = {
  maya: c('Maya Okafor', 'maya.okafor@example.com', 12),
  leo: c('Leo Brandt', 'leo@brandt-studio.example', 200),
  priya: c('Priya Raman', 'priya.raman@example.com', 300),
  sam: c('Sam Whitfield', 'sam.w@northwind.example', 150),
  jules: c('Jules Moreau', 'jules@example.com', 40),
  mom: c('Mom', 'linda.family@example.com', 340),
  coach: c('Coach Dana', 'dana@riverside-fc.example', 100),
  landlord: c('Harbor Lane Properties', 'office@harborlane.example', 220),
  airline: c('Skyway Air', 'trips@skyway.example', 190),
  bank: c('Cedar Credit Union', 'alerts@cedarcu.example', 160),
  market: c('Fresh Basket', 'orders@freshbasket.example', 90),
  weekly: c('The Product Weekly', 'hello@productweekly.example', 260),
  design: c('Pixel Notes', 'digest@pixelnotes.example', 280),
  running: c('Trail Runners Club', 'club@trailrunners.example', 120),
  hr: c('Northwind People Team', 'people@northwind.example', 30),
  boss: c('Ana Lindqvist', 'ana.lindqvist@northwind.example', 240),
  dev: c('Kai Tanaka', 'kai.tanaka@northwind.example', 180),
  vet: c('Willow Vet Clinic', 'care@willowvet.example', 70),
  bookclub: c('Book Club', 'pages@bookclub.example', 320),
  shop: c('Loom & Thread', 'hello@loomthread.example', 20),
};

const K = CONTACTS;

const HOUR = 3600_000;

function at(hoursAgo: number, now: number) {
  return new Date(now - hoursAgo * HOUR).toISOString();
}

let attachmentSeq = 0;
const img = (name: string, a: number, b: number): Attachment => ({
  id: `att-${++attachmentSeq}`,
  name,
  kind: 'image',
  sizeKb: 800 + ((a * 7 + b) % 1800),
  hues: [a, b],
});
const file = (name: string, kind: Attachment['kind'], sizeKb: number): Attachment => ({
  id: `att-${++attachmentSeq}`,
  name,
  kind,
  sizeKb,
});

type Seed = {
  subject: string;
  category: Category;
  unread?: boolean;
  starred?: boolean;
  messages: { from: Contact; to?: Contact[]; hoursAgo: number; body: string; attachments?: Attachment[] }[];
};

const SEEDS: Seed[] = [
  {
    subject: 'Photos from Saturday 🌊',
    category: 'personal',
    unread: true,
    messages: [
      {
        from: K.maya,
        hoursAgo: 0.4,
        body: "Finally pulled these off my camera! The one of you trying to stand up on the paddleboard is my new favorite. Let me know which ones you want full res and I'll send them over.\n\nAlso, same time next month?",
        attachments: [img('beach-01.jpg', 190, 220), img('beach-02.jpg', 30, 200), img('paddle.jpg', 200, 160), img('sunset.jpg', 20, 330)],
      },
    ],
  },
  {
    subject: 'Q3 roadmap review moved to Thursday',
    category: 'work',
    unread: true,
    messages: [
      {
        from: K.boss,
        to: [ME, K.dev, K.sam],
        hoursAgo: 5,
        body: 'Hi all, the roadmap review is moving to Thursday at 2pm because the leadership offsite ran long. Please have your one-page summaries in the shared folder by Wednesday noon.',
      },
      {
        from: K.dev,
        to: [K.boss, ME, K.sam],
        hoursAgo: 3,
        body: 'Works for me. I will add the API latency numbers to my page. Do we want the mobile metrics in the same doc or separate?',
      },
      {
        from: K.boss,
        to: [K.dev, ME, K.sam],
        hoursAgo: 1.2,
        body: 'Same doc please, keep it to one page. Thanks Kai!',
        attachments: [file('Q3-roadmap-template.pdf', 'pdf', 240)],
      },
    ],
  },
  {
    subject: 'Your trip to Lisbon is confirmed',
    category: 'travel',
    starred: true,
    messages: [
      {
        from: K.airline,
        hoursAgo: 9,
        body: 'Booking reference: QX7P2L\n\nOutbound: Fri 14 Mar, 08:35, Seat 14A\nReturn: Mon 17 Mar, 19:10, Seat 12C\n\nOnline check-in opens 24 hours before departure. Carry-on: 1 bag up to 10 kg.',
        attachments: [file('boarding-info.pdf', 'pdf', 132)],
      },
    ],
  },
  {
    subject: 'Dinner Sunday?',
    category: 'personal',
    unread: true,
    messages: [
      {
        from: K.mom,
        hoursAgo: 2,
        body: "Your dad is making his lasagna on Sunday. Come around 6? Bring that friend you mentioned if you like. Love you!",
      },
    ],
  },
  {
    subject: 'Logo concepts, round 2',
    category: 'work',
    unread: true,
    messages: [
      {
        from: K.leo,
        hoursAgo: 26,
        body: "Here's round one based on the brief. I leaned into rounded shapes and a warmer palette.",
        attachments: [img('concept-a.png', 280, 320), img('concept-b.png', 40, 10)],
      },
      {
        from: ME,
        to: [K.leo],
        hoursAgo: 20,
        body: 'Love the direction of B. Could we try it with a little more contrast and a version without the outline?',
      },
      {
        from: K.leo,
        hoursAgo: 4,
        body: 'Round two attached. B2 has more contrast, B3 drops the outline entirely. My vote is B3 for small sizes.',
        attachments: [img('concept-b2.png', 30, 350), img('concept-b3.png', 50, 0), img('mockup-phone.png', 220, 260)],
      },
    ],
  },
  {
    subject: 'Practice moved to the north field',
    category: 'personal',
    messages: [
      {
        from: K.coach,
        hoursAgo: 30,
        body: 'Heads up: the south field is being reseeded, so Wednesday practice is on the north field. Same time, 6:15. Bring water, it is going to be warm.',
      },
    ],
  },
  {
    subject: 'Issue 214: Shipping small, learning fast',
    category: 'newsletter',
    messages: [
      {
        from: K.weekly,
        hoursAgo: 14,
        body: "This week: why the best teams ship smaller than you think, a teardown of three onboarding flows, and a short interview with a PM who killed her own feature.\n\n1. Ship small, learn fast\nSmall releases reduce the cost of being wrong...\n\n2. Onboarding teardown\nWe looked at three apps that get people to value in under a minute...",
        attachments: [img('cover-214.png', 260, 200)],
      },
    ],
  },
  {
    subject: 'Your order is on its way',
    category: 'receipt',
    messages: [
      {
        from: K.market,
        hoursAgo: 7,
        body: 'Order #48213 is out for delivery and should arrive between 5 and 6pm.\n\nItems: oat milk (2), sourdough loaf, blueberries, coffee beans (1 kg).\nTotal: $38.40',
      },
    ],
  },
  {
    subject: 'Rent receipt for this month',
    category: 'receipt',
    messages: [
      {
        from: K.landlord,
        hoursAgo: 50,
        body: 'Thank you, your payment of $1,850.00 was received. Your receipt is attached. Reminder: the building water will be off Tuesday 9am to 12pm for maintenance.',
        attachments: [file('receipt.pdf', 'pdf', 64)],
      },
    ],
  },
  {
    subject: 'Code review: offline sync queue',
    category: 'work',
    unread: true,
    messages: [
      {
        from: K.dev,
        hoursAgo: 6,
        body: 'Opened the PR for the offline queue. Main question: should retries back off per item or per account? I went with per item for now. Would love your eyes before standup.',
      },
    ],
  },
  {
    subject: 'Sunrise trail run this weekend',
    category: 'social',
    messages: [
      {
        from: K.running,
        hoursAgo: 40,
        body: 'Join us Saturday 6:30am at the Ridge trailhead for an easy 8 km. Coffee after at the usual spot. Reply if you want a spot in the carpool.',
        attachments: [img('trail-map.png', 110, 70)],
      },
    ],
  },
  {
    subject: 'Benefits enrollment closes Friday',
    category: 'work',
    messages: [
      {
        from: K.hr,
        hoursAgo: 60,
        body: 'Reminder that open enrollment for health and dental closes this Friday at 5pm. If you do nothing, your current elections roll over. Questions? Reply to this email.',
        attachments: [file('benefits-guide-2027.pdf', 'pdf', 1820)],
      },
    ],
  },
  {
    subject: 'Biscuit is due for his checkup',
    category: 'personal',
    messages: [
      {
        from: K.vet,
        hoursAgo: 72,
        body: "Biscuit is due for his annual checkup and vaccines. Book online or reply with a few times that work and we'll find a slot.",
      },
    ],
  },
  {
    subject: 'Next pick: something short?',
    category: 'social',
    unread: true,
    messages: [
      {
        from: K.priya,
        to: [ME, K.jules],
        hoursAgo: 18,
        body: 'Last one was 600 pages and I think we all suffered. Can we pick something under 250 for next month? Nominations please!',
      },
      {
        from: K.jules,
        to: [K.priya, ME],
        hoursAgo: 12,
        body: 'Seconding short. I nominate a novella. Also I will host, I have a new couch.',
      },
    ],
  },
  {
    subject: 'Card ending 4821: new sign-in',
    category: 'receipt',
    messages: [
      {
        from: K.bank,
        hoursAgo: 22,
        body: 'We noticed a new sign-in to online banking from an iPhone in your area. If this was you, no action is needed. If not, call the number on the back of your card.',
      },
    ],
  },
  {
    subject: 'Color in small interfaces',
    category: 'newsletter',
    messages: [
      {
        from: K.design,
        hoursAgo: 34,
        body: 'This issue: picking accent colors that survive dark mode, a gallery of tiny icons, and why your gray is probably too light.',
        attachments: [img('palette.png', 300, 40), img('icons.png', 180, 220)],
      },
    ],
  },
  {
    subject: 'Freelance invoice #0042',
    category: 'work',
    messages: [
      {
        from: K.leo,
        hoursAgo: 80,
        body: 'Attaching the invoice for the first round of logo work. Net 30 as discussed. Thanks for a fun project!',
        attachments: [file('invoice-0042.pdf', 'pdf', 88)],
      },
    ],
  },
  {
    subject: 'Moving boxes, free to a good home',
    category: 'personal',
    messages: [
      {
        from: K.sam,
        hoursAgo: 96,
        body: 'We have about 20 sturdy boxes left over from the move. Yours if you want them for the spring clean-out. Can drop them off Thursday.',
      },
    ],
  },
  {
    subject: 'Your weekly spending summary',
    category: 'receipt',
    messages: [
      {
        from: K.bank,
        hoursAgo: 110,
        body: 'You spent $412 this week, 8% less than last week. Top categories: groceries ($126), transport ($64), dining ($58).',
      },
    ],
  },
  {
    subject: 'New spring collection is here',
    category: 'newsletter',
    messages: [
      {
        from: K.shop,
        hoursAgo: 48,
        body: 'Linen shirts, lighter knits and a new colorway we are calling Fog. Members get early access through Sunday.',
        attachments: [img('spring-1.jpg', 30, 60), img('spring-2.jpg', 200, 30), img('spring-3.jpg', 150, 50)],
      },
    ],
  },
  {
    subject: 'Quick favor: proofread my talk?',
    category: 'personal',
    unread: true,
    messages: [
      {
        from: K.jules,
        hoursAgo: 11,
        body: 'I am giving a 10 minute talk at the meetup next week. Would you skim the slides and tell me if the middle drags? No pressure if you are slammed.',
        attachments: [file('meetup-talk.pdf', 'pdf', 3400)],
      },
    ],
  },
  {
    subject: 'Standup notes',
    category: 'work',
    messages: [
      {
        from: K.sam,
        to: [ME, K.dev, K.boss],
        hoursAgo: 28,
        body: 'Yesterday: finished the settings screen. Today: haptics polish and the undo toast. Blockers: none.',
      },
    ],
  },
  {
    subject: 'Hotel suggestions for Lisbon',
    category: 'travel',
    messages: [
      {
        from: K.priya,
        hoursAgo: 44,
        body: 'Heard you are going to Lisbon! Stay in Príncipe Real if you can, it is quiet but close to everything. And go to the pastry place on the corner by the garden, trust me.',
        attachments: [img('lisbon-street.jpg', 40, 190), img('pastries.jpg', 35, 15)],
      },
    ],
  },
  {
    subject: 'Thanks for coming last night!',
    category: 'social',
    messages: [
      {
        from: K.maya,
        hoursAgo: 120,
        body: 'It was so good to have everyone together. Leftover cake is in my fridge if anyone wants to claim it.',
      },
    ],
  },
];

let seq = 0;
export function createMailbox(now = Date.now()): Thread[] {
  seq = 0;
  return SEEDS.map((s) => {
    const id = `t${++seq}`;
    const messages: Message[] = s.messages.map((m, i) => ({
      id: `${id}-m${i + 1}`,
      from: m.from,
      to: m.to ?? [ME],
      date: at(m.hoursAgo, now),
      body: m.body,
      attachments: m.attachments,
    }));
    return {
      id,
      subject: s.subject,
      messages,
      folder: 'inbox',
      unread: !!s.unread,
      starred: !!s.starred,
      bookmarked: false,
      category: s.category,
    };
  });
}
