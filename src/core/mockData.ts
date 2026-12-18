// Simulated but realistic mailbox. Everything here is fictional, and every
// image or video shown for an email is that email's own content.
// The shape matches what a real provider adapter will produce later, so
// swapping this file for a Gmail or Outlook source changes no UI code.
import type { Attachment, Caption, Category, Contact, DocPage, ExternalLink, Message, OrderInfo, RichBlock, Thread } from './types';
import { ME } from './types';

const c = (name: string, email: string, hue: number, verified = false): Contact => ({ name, email, hue, verified });

export const CONTACTS = {
  maya: c('Maya Okafor', 'maya.okafor@example.com', 12),
  leo: c('Leo Brandt', 'leo@brandt-studio.example', 200),
  priya: c('Priya Raman', 'priya.raman@example.com', 300),
  sam: c('Sam Whitfield', 'sam.w@northwind.example', 150),
  jules: c('Jules Moreau', 'jules@example.com', 40),
  mom: c('Mom', 'linda.family@example.com', 340),
  coach: c('Coach Dana', 'dana@riverside-fc.example', 100),
  landlord: c('Harbor Lane Properties', 'office@harborlane.example', 220, true),
  airline: c('Skyway Air', 'trips@skyway.example', 190, true),
  bank: c('Cedar Credit Union', 'alerts@cedarcu.example', 160, true),
  market: c('Fresh Basket', 'orders@freshbasket.example', 90, true),
  weekly: c('The Product Weekly', 'hello@productweekly.example', 260),
  design: c('Pixel Notes', 'digest@pixelnotes.example', 280),
  running: c('Trail Runners Club', 'club@trailrunners.example', 120),
  hr: c('Northwind People Team', 'people@northwind.example', 30, true),
  boss: c('Ana Lindqvist', 'ana.lindqvist@northwind.example', 240),
  dev: c('Kai Tanaka', 'kai.tanaka@northwind.example', 180),
  vet: c('Willow Vet Clinic', 'care@willowvet.example', 70),
  shop: c('Loom & Thread', 'hello@loomthread.example', 20, true),
};

const K = CONTACTS;
const HOUR = 3600_000;
const at = (hoursAgo: number, now: number) => new Date(now - hoursAgo * HOUR).toISOString();

let attSeq = 0;
const photo = (name: string, src: string, alt: string, aspect = 0.8, sizeKb = 1400): Attachment => ({
  id: `att-${++attSeq}`,
  name,
  kind: 'image',
  src,
  alt,
  aspect,
  sizeKb,
});
const video = (name: string, src: string, durationSec: number, aspect: number, sizeKb: number, captions: Caption[]): Attachment => ({
  id: `att-${++attSeq}`,
  name,
  kind: 'video',
  src,
  poster: `${src}-poster`,
  durationSec,
  aspect,
  sizeKb,
  captions,
});
const doc = (name: string, kind: 'pdf' | 'doc' | 'sheet', sizeKb: number, pages: DocPage[]): Attachment => ({
  id: `att-${++attSeq}`,
  name,
  kind,
  sizeKb,
  pages,
});

type Seed = {
  subject: string;
  category: Category;
  unread?: boolean;
  starred?: boolean;
  important?: boolean;
  messages: {
    from: Contact;
    to?: Contact[];
    cc?: Contact[];
    hoursAgo: number;
    body: string;
    rich?: RichBlock[];
    trackersBlocked?: number;
    attachments?: Attachment[];
    order?: OrderInfo;
    links?: ExternalLink[];
  }[];
};

const LONG_ESSAY = `Open almost any app in dark mode and look at the secondary text. Nine times out of ten it is a gray that looked perfectly fine on a white artboard and quietly falls apart on a near-black background. This issue is about why that happens and three habits that fix it.

The first problem is that we pick grays by eye on one background and then reuse them everywhere. Perceived contrast is not symmetric. A mid gray that sits comfortably on white can feel washed out on black, and the opposite is true for the dark-on-light case. If you only test one direction, you are only testing half of your interface.

The second problem is scale. Small text needs more contrast than large text, and the interfaces we build are full of small text: timestamps, captions, labels on buttons, the tiny line under a contact name. Accessibility guidelines put a number on it, but the practical rule is simpler. If a piece of text is small and you care whether it gets read, it should not be your lightest gray.

The third problem is that we treat gray as neutral. It almost never is. A cool gray next to a warm accent color reads as slightly blue; a warm gray next to a cool accent reads as slightly brown. Neither is wrong, but you should choose on purpose. We now tint every gray a few degrees toward the accent hue, which makes the whole palette feel like it belongs together.

So here are the habits. One: define grays per theme, not once for both. Your dark theme deserves its own secondary text color, tested on its own background. Two: check the smallest text first. If the timestamp passes, the body copy almost certainly does. Three: tint your neutrals deliberately and keep a note of why.

None of this is new, but it is easy to forget when the deadline is close and the mockup looks fine on a bright monitor. Put your phone on the lowest brightness, open your app at night, and read every label out loud. Anything you squint at is a gray that needs to get darker.

Next issue: icon sizes that survive both a dense list and a large accessibility text setting. As always, reply with questions and I will answer the best ones.`;

const SEEDS: Seed[] = [
  {
    subject: 'Photos from Saturday',
    category: 'personal',
    unread: true,
    messages: [
      {
        from: K.maya,
        hoursAgo: 0.4,
        body: "Finally pulled these off my camera! The one of you trying to stand up on the paddleboard is my new favorite. Let me know which ones you want full res and I'll send them over.\n\nAlso, same time next month?",
        attachments: [
          photo('paddle.jpg', 'paddle', 'A person balancing on a paddleboard on a calm sea'),
          photo('boat.jpg', 'beach-01', 'A small sailboat on blue water under a bright sun'),
          photo('morning-swim.jpg', 'beach-02', 'Open sea and distant hills on a clear morning'),
          photo('sunset.jpg', 'sunset', 'The sun setting over the water in purple and orange'),
        ],
      },
    ],
  },
  {
    subject: 'Sunrise trail recap',
    category: 'personal',
    unread: true,
    messages: [
      {
        from: K.running,
        hoursAgo: 1.5,
        body: 'Thanks to everyone who made it out at 6:30! Here is a short clip from the ridge. Next run is Saturday, same trailhead, and coffee is on the club this time.\n\nReply if you want a spot in the carpool.',
        attachments: [
          video('ridge-loop.mp4', 'trail-recap', 8, 9 / 16, 157, [
            { start: 0, end: 2.6, text: 'Ridge loop, 6:40 in the morning' },
            { start: 2.6, end: 5.4, text: 'Eight kilometers, one big hill' },
            { start: 5.4, end: 8, text: 'See you Saturday!' },
          ]),
        ],
      },
    ],
  },
  {
    subject: 'Q3 roadmap review moved to Thursday',
    category: 'work',
    unread: true,
    important: true,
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
        body: 'Same doc please, keep it to one page. Template attached so we all use the same headings. Thanks Kai!',
        attachments: [
          doc('Q3-roadmap-template.pdf', 'pdf', 240, [
            { heading: 'Q3 roadmap summary', lines: ['Team:', 'Owner:', 'One sentence goal for the quarter:'] },
            {
              heading: 'What shipped',
              lines: ['List up to three launches with one metric each.', 'Link to the launch notes, not the spec.'],
            },
            { heading: 'What is next', lines: ['Top three bets for Q4 and why.', 'Risks and what would change the plan.'] },
          ]),
        ],
      },
    ],
  },
  {
    subject: 'Logo motion test',
    category: 'work',
    unread: true,
    messages: [
      {
        from: K.leo,
        hoursAgo: 3.5,
        body: 'Quick motion test for B3 so you can see how it animates in the app intro. It is six seconds, no sound worth hearing. If you like the timing I will export the final at 2x.',
        attachments: [
          video('b3-motion-test.mp4', 'logo-motion', 6, 16 / 9, 125, [
            { start: 0, end: 3, text: 'B3 draws in from the center' },
            { start: 3, end: 6, text: 'Then settles into the wordmark' },
          ]),
        ],
      },
    ],
  },
  {
    subject: 'Logo concepts, round 2',
    category: 'work',
    messages: [
      {
        from: K.leo,
        hoursAgo: 26,
        body: "Here's round one based on the brief. I leaned into rounded shapes and a warmer palette. Let me know which direction feels right.",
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
        attachments: [
          photo('concept-b2.jpg', 'concept-b2', 'Logo concept B2: an orange rounded square with a dark outline', 1),
          photo('concept-b3.jpg', 'concept-b3', 'Logo concept B3: an orange rounded square with no outline', 1),
        ],
      },
    ],
  },
  {
    subject: 'Winter knits: 30% off through Sunday',
    category: 'promo',
    messages: [
      {
        from: K.shop,
        hoursAgo: 2.5,
        body: 'Winter knits are 30% off through Sunday. Our merino crew, the chunky cardigan and every scarf in four new colors. Members get free shipping on every order.',
        trackersBlocked: 2,
        rich: [
          {
            type: 'image',
            remote: true,
            src: 'promo-winter',
            aspect: 1200 / 640,
            alt: 'Winter knits, 30% off everything through Sunday, with four rolled sweaters in rust, mustard, green and navy',
          },
          { type: 'heading', text: 'Cozy season is here' },
          {
            type: 'paragraph',
            text: 'Our merino crew, the chunky cardigan and every scarf now come in four new colors. Everything knit is 30% off through Sunday at midnight.',
          },
          { type: 'list', items: ['Merino crew, now in Rust and Fog', 'Chunky cardigan, two new lengths', 'Scarves in four colors'] },
          { type: 'button', label: 'Shop the sale', url: 'https://loomthread.example/sale' },
          { type: 'divider' },
          { type: 'paragraph', text: 'You are getting this because you joined Loom & Thread membership. Unsubscribe any time.' },
        ],
      },
    ],
  },
  {
    subject: 'Your order is out for delivery',
    category: 'update',
    unread: true,
    messages: [
      {
        from: K.market,
        hoursAgo: 0.9,
        body: 'Order #48213 is out for delivery and should arrive between 5 and 6pm today. Your driver will leave it at the front door if you are not home.',
        order: {
          kind: 'shipping',
          merchant: 'Fresh Basket',
          orderNo: '48213',
          items: [
            { name: 'Oat milk', qty: 2, price: 4.2 },
            { name: 'Sourdough loaf', qty: 1, price: 6.5 },
            { name: 'Blueberries', qty: 1, price: 5.0 },
            { name: 'Coffee beans, 1 kg', qty: 1, price: 18.5 },
          ],
          total: 38.4,
          currency: 'USD',
          carrier: 'Fresh Basket delivery',
          stage: 2,
          eta: 'Today, 5 to 6pm',
        },
      },
    ],
  },
  {
    subject: 'Your Loom & Thread order has shipped',
    category: 'update',
    messages: [
      {
        from: K.shop,
        hoursAgo: 30,
        body: 'Good news: order LT-20931 has shipped with Parcelway. Tracking number PW 7782 1190 3345. Expected delivery Friday.',
        order: {
          kind: 'shipping',
          merchant: 'Loom & Thread',
          orderNo: 'LT-20931',
          items: [{ name: 'Merino crew, Fog, size M', qty: 1, price: 68 }],
          total: 68,
          currency: 'USD',
          carrier: 'Parcelway',
          tracking: 'PW 7782 1190 3345',
          trackingUrl: 'https://parcelway.example/track/PW778211903345',
          stage: 1,
          eta: 'Friday',
        },
      },
    ],
  },
  {
    subject: 'Receipt for order #47790',
    category: 'update',
    messages: [
      {
        from: K.market,
        hoursAgo: 75,
        body: 'Thanks for shopping with Fresh Basket. Here is your receipt for order #47790, delivered on Monday.',
        order: {
          kind: 'receipt',
          merchant: 'Fresh Basket',
          orderNo: '47790',
          items: [
            { name: 'Free-range eggs, dozen', qty: 1, price: 5.8 },
            { name: 'Spinach', qty: 2, price: 3.25 },
            { name: 'Greek yogurt', qty: 3, price: 1.9 },
            { name: 'Delivery', qty: 1, price: 0 },
          ],
          total: 18.0,
          currency: 'USD',
          paidWith: 'Card ending 4821',
        },
      },
    ],
  },
  {
    subject: 'Tomatoes are finally in!',
    category: 'personal',
    unread: true,
    messages: [
      {
        from: K.mom,
        hoursAgo: 2,
        body: "Look at the garden! Your dad says the yellow ones are his. Come by Sunday for dinner, he's making lasagna. Around 6? Bring that friend you mentioned if you like. Love you!",
        attachments: [
          photo('garden-red.jpg', 'garden-01', 'Tomato plants with ripe red tomatoes'),
          photo('garden-yellow.jpg', 'garden-02', 'Tomato plants with yellow tomatoes'),
        ],
      },
    ],
  },
  {
    subject: 'Your trip to Lisbon is confirmed',
    category: 'update',
    starred: true,
    messages: [
      {
        from: K.airline,
        hoursAgo: 9,
        body: 'Booking reference: QX7P2L\n\nOutbound: Fri 14 Mar, 08:35, Seat 14A\nReturn: Mon 17 Mar, 19:10, Seat 12C\n\nOnline check-in opens 24 hours before departure. Carry-on: 1 bag up to 10 kg.',
        attachments: [
          doc('itinerary-QX7P2L.pdf', 'pdf', 132, [
            {
              heading: 'Itinerary · QX7P2L',
              lines: ['Passenger: You', 'Outbound SW 218 · Fri 14 Mar · 08:35 · Seat 14A', 'Return SW 219 · Mon 17 Mar · 19:10 · Seat 12C'],
            },
            { heading: 'Baggage', lines: ['Carry-on: 1 bag, 10 kg', 'Checked: not included'] },
          ]),
        ],
      },
    ],
  },
  {
    subject: 'Issue 142: Shipping smaller, learning faster',
    category: 'newsletter',
    messages: [
      {
        from: K.weekly,
        hoursAgo: 14,
        body: 'This week: why the best teams ship smaller than you think, a teardown of three onboarding flows, and a short interview with a PM who removed her own feature.',
        trackersBlocked: 3,
        rich: [
          {
            type: 'image',
            remote: true,
            src: 'weekly-hero',
            aspect: 1200 / 560,
            alt: 'Issue 142 banner: Shipping smaller, learning faster',
          },
          { type: 'heading', text: '1. Ship small, learn fast' },
          {
            type: 'paragraph',
            text: 'Small releases reduce the cost of being wrong. The teams we talked to cut their average change size in half and found bugs a week earlier.',
          },
          { type: 'heading', text: '2. Onboarding teardown' },
          {
            type: 'paragraph',
            text: 'We looked at three apps that get people to value in under a minute. The common thread: they ask one question at a time and skip anything optional.',
          },
          {
            type: 'list',
            items: ['Ask for permissions when they are needed', 'Show a sample before asking for data', 'Always offer a way to skip'],
          },
          { type: 'heading', text: '3. Five questions for a PM' },
          { type: 'paragraph', text: '"The best thing I shipped last year was removing a feature. Usage of everything else went up."' },
          { type: 'button', label: 'Read on the web', url: 'https://productweekly.example/142' },
        ],
      },
    ],
  },
  {
    subject: 'Why your gray is probably too light',
    category: 'newsletter',
    messages: [{ from: K.design, hoursAgo: 34, body: LONG_ESSAY }],
  },
  {
    subject: 'You have to watch this talk',
    category: 'personal',
    messages: [
      {
        from: K.priya,
        hoursAgo: 16,
        body: 'Remember our argument about whether onboarding should ask questions up front? This talk settles it (I was right). It is about 20 minutes. Watch it before book club and we can fight about it in person.',
        links: [{ url: 'https://videos.example.com/watch/onboarding-talk', title: 'Designing first-run experiences', kind: 'video' }],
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
    subject: 'Next pick: something short?',
    category: 'personal',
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
      {
        from: K.priya,
        to: [ME, K.jules],
        hoursAgo: 8,
        body: 'Novella it is. Jules hosts. You bring snacks, since you missed the last two.',
      },
    ],
  },
  {
    subject: 'New sign-in to online banking',
    category: 'update',
    important: true,
    messages: [
      {
        from: K.bank,
        hoursAgo: 22,
        body: 'We noticed a new sign-in to online banking from an iPhone in your area. If this was you, no action is needed. If not, call the number on the back of your card. We will never ask for your password by email.',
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
        body: 'Reminder that open enrollment for health and dental closes this Friday at 5pm. If you do nothing, your current elections roll over. The full guide is attached. Questions? Reply to this email.',
        attachments: [
          doc('benefits-guide-2027.pdf', 'pdf', 1820, [
            { heading: 'Benefits guide 2027', lines: ['Open enrollment closes Friday at 5pm.', 'Elections roll over if you do nothing.'] },
            { heading: 'Medical plans', lines: ['Standard PPO', 'High-deductible plan with HSA'] },
            { heading: 'Dental and vision', lines: ['Dental: basic or plus', 'Vision: one plan, optional'] },
          ]),
        ],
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
        attachments: [
          doc('invoice-0042.pdf', 'pdf', 88, [
            {
              heading: 'Invoice #0042 · Brandt Studio',
              lines: ['Logo exploration, round 1 · 12 h', 'Logo refinement, round 2 · 6 h', 'Total due: $1,620.00 · Net 30'],
            },
          ]),
        ],
      },
    ],
  },
  {
    subject: 'Quick favor: proofread my talk?',
    category: 'personal',
    messages: [
      {
        from: K.jules,
        hoursAgo: 11,
        body: 'I am giving a 10 minute talk at the meetup next week. Would you skim the slides and tell me if the middle drags? No pressure if you are slammed.',
        attachments: [
          doc('meetup-talk.pdf', 'pdf', 3400, [
            { heading: 'Small teams, big releases', lines: ['Jules Moreau · Local dev meetup'] },
            { heading: 'Why small batches win', lines: ['Less to review', 'Faster feedback', 'Easier rollbacks'] },
            { heading: 'What we changed', lines: ['Feature flags for everything', 'Daily releases', 'One owner per change'] },
            { heading: 'Questions?', lines: ['jules@example.com'] },
          ]),
        ],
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
    subject: 'Thanks for coming last night!',
    category: 'personal',
    messages: [
      {
        from: K.maya,
        hoursAgo: 120,
        body: 'It was so good to have everyone together. Leftover cake is in my fridge if anyone wants to claim it.',
      },
    ],
  },
];

/** Emails that "arrive" on pull to refresh, one at a time. */
const INCOMING: Seed[] = [
  {
    subject: 'Are you around this afternoon?',
    category: 'personal',
    unread: true,
    messages: [{ from: K.jules, hoursAgo: 0, body: 'Want to grab a coffee around 3? I need a break from slides.' }],
  },
  {
    subject: 'Your rent payment was received',
    category: 'update',
    unread: true,
    messages: [
      {
        from: K.landlord,
        hoursAgo: 0,
        body: 'Thank you, your payment of $1,850.00 was received. Reminder: the building water will be off Tuesday 9am to 12pm for maintenance.',
        order: {
          kind: 'receipt',
          merchant: 'Harbor Lane Properties',
          orderNo: 'RENT-1226',
          items: [{ name: 'Rent, unit 4B', qty: 1, price: 1850 }],
          total: 1850,
          currency: 'USD',
          paidWith: 'Bank transfer',
        },
      },
    ],
  },
  {
    subject: 'Carpool for Saturday',
    category: 'personal',
    unread: true,
    messages: [
      { from: K.running, hoursAgo: 0, body: 'We have two seats left in the carpool from the library at 6:00. Reply to claim one.' },
    ],
  },
];

function build(s: Seed, id: string, now: number): Thread {
  const messages: Message[] = s.messages.map((m, i) => ({
    id: `${id}-m${i + 1}`,
    from: m.from,
    to: m.to ?? [ME],
    cc: m.cc,
    date: at(m.hoursAgo, now),
    body: m.body,
    rich: m.rich,
    trackersBlocked: m.trackersBlocked,
    attachments: m.attachments,
    order: m.order,
    links: m.links,
  }));
  return {
    id,
    subject: s.subject,
    messages,
    folder: 'inbox',
    unread: !!s.unread,
    starred: !!s.starred,
    bookmarked: false,
    important: s.important,
    category: s.category,
  };
}

export function createMailbox(now = Date.now()): Thread[] {
  return SEEDS.map((s, i) => build(s, `t${i + 1}`, now));
}

/** The n-th simulated incoming email, or undefined when the demo pool is used up. */
export function incomingMail(n: number, now = Date.now()): Thread | undefined {
  const s = INCOMING[n];
  return s ? build(s, `in${n + 1}-${now.toString(36)}`, now) : undefined;
}
