# Muscle Mail (working name): interactive prototype

One email app that brings familiar social-app habits into a single, original experience.
It has two core views that share the same mailbox:

- **Gallery** is where you browse: a grid of cards that show what each email really contains (photos, video, a document, a delivery, or just the words).
- **Stream** is where you read: tap a card and it opens full screen with the whole message ready. Swipe up from the end for the next email, or down from the top for the previous one.

The prototype runs on simulated mail. There are no real providers, AI, payments or paid services. No other company's logos, icons or artwork are used, and social networks are named in plain text only.

## Run it on your phone

1. On your phone, install **Expo Go** from the App Store or Google Play.
2. On your computer, install [Node.js LTS](https://nodejs.org) and [Git](https://git-scm.com/downloads).
3. In a terminal, run:

   ```bash
   git clone https://github.com/Swiffalizer/Email-app.git
   cd Email-app
   git checkout claude/project-thread-9xjwpi   # until this branch is merged
   npm install
   npx expo start
   ```

   **On Windows (PowerShell):** run `cd $HOME` first, so the clone doesn't try to write into a system folder. If you see "running scripts is disabled on this system", use `npm.cmd` and `npx.cmd` in place of `npm` and `npx`.

4. Scan the QR code. On an iPhone, use the Camera app. On Android, scan it from inside Expo Go.
5. Your phone and computer need to be on the same Wi-Fi. If it won't connect, run `npx expo start --tunnel`.
6. To get updates, run `git pull`, then `npm install` (new packages were added for video), then `npx expo start` again. Shake the phone to open a menu with Reload.

Haptics only work on a real phone. `npx expo start --web` opens a browser preview without haptics.

## What to try (about 10 minutes)

1. **Onboarding:** connect a pretend account (or use the sample mailbox), look at the permissions and the Gallery and Stream intro, pick notifications, then connect a pretend social account or tap **Skip for now**.
2. **Gallery:** scroll and notice how cards differ: photos, a vertical video, a document, a delivery status, a receipt, an offer, a newsletter with images blocked, a long read and plain messages. Double-tap a card to star it. Swipe left to archive, then Undo. Swipe right to mark read or unread. Long-press for the menu. Pull down to refresh (a new email arrives). Tap the check-circle icon to select several emails and archive them together.
3. **Stream:** tap a card. Read the whole email, then swipe up from the bottom for the next one. Scroll a long email (Pixel Notes) and notice that scrolling never jumps to another email until you swipe again at the end. Swipe down at the top to go back. Swipe left anywhere on the email (it follows your finger), press back, or use the Android back button to return: Gallery is where you left it. Swiping sideways on a photo carousel or the video still pages photos or scrubs the video instead.
4. **Media:** the trail video plays muted with captions (Wi-Fi only by default), and pauses when you move on. Try mute, captions and full screen. Swipe through Maya's photos and tap one to pinch-zoom. Open the PDF preview on the roadmap email. On the Product Weekly email tap **Show images**. Tap the video link in Priya's email and notice it asks first.
5. **Quick actions** at the bottom of Stream: reply, reply all, forward, star, archive, delete (both with Undo) and **More** for mark unread, snooze and save.
6. **Settings:** remap gestures for Gallery cards and the Stream header and try them on the test pad. Change video autoplay, captions, remote images, notifications, theme, haptics and motion.
7. Note anything that felt wrong or that your thumb expected to work differently.

## Architecture

```
src/
  app/          Expo Router screens: onboarding, inbox (Gallery + Stream), compose, settings
  core/         Shared email engine: types, content classifier, simulated mailbox, media registry, mail/settings/ui stores
  gallery/      Gallery renderer: masonry grid, adaptive cards, multi-select
  stream/       Stream renderer: overlay with card expansion, scroll-aware page navigation, quick actions
  content/      Media-adaptive content renderer: video, image carousel, documents, safe rich email, orders, links
  interaction/  Shared gesture and haptic system: gesture maps per surface, GestureSurface, actions, haptics, motion, undo toast, Stream/selection state
  social/       Optional modules: mail providers and mock social connections
  components/   Shared bits: avatars, attachment viewer, long-press menu
```

- Gallery and Stream read the same store, so a change in one shows in the other immediately. Stream sits on top of Gallery, so Gallery keeps its scroll position.
- `core/contentKind.ts` decides how an email is shown, from what is really in it. No stock or decorative images are added.
- Every gesture, button and menu calls `performAction`, so haptics, undo and behaviour are the same everywhere. Delete moves mail to Trash; archive, delete, snooze and bulk actions all have Undo.
- In Stream, double-tap and long press only apply to the header area, never to message text. Swipe left returns to Gallery; carousels and video controls opt out of it for their own touches (`stream/backSwipe.ts`). Moving between emails needs a fresh swipe that starts at the end or top of the message.
- HTML email is reduced to safe blocks. Remote images load only for verified senders (configurable), tracking pixels are always removed, and links show their real domain and ask before opening.
- **Adding real email:** replace `core/mockData.ts` with a provider adapter (OAuth 2.0, no stored passwords) that produces the same `Thread` / `Message` types. The UI stays the same.
- Animations follow the phone's Reduce Motion setting unless the user overrides it.

Stack: Expo SDK 58, React Native, TypeScript, Expo Router, Reanimated 4, Gesture Handler 3, expo-video, expo-haptics, expo-network, zustand.

## Checks

```bash
npx tsc --noEmit
npx expo lint
```
