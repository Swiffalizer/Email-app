# Muscle Mail (working name): interactive prototype

An email app that adapts to the gestures people already know from social apps.
This prototype runs on simulated mail and has two interaction presets:

| Preset | Borrows habits from | Feel |
| --- | --- | --- |
| **Gallery** | photo-feed apps (Instagram-style) | Card feed, people row on top, double-tap to star, swipe cards, page sideways between emails |
| **Stream** | short-video apps (TikTok-style) | One email per screen, swipe up for next, action rail on the right, tap to read |

Both presets use their own original names, colours and layouts. No other company's logos, icons or artwork are used.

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
6. To get updates, run `git pull` and then `npx expo start` again. Shake the phone to open a menu with Reload.

Haptics only work on a real phone. `npx expo start --web` opens a browser preview without haptics.

## What to try (about 10 minutes)

1. Do the onboarding and pick the app you use most.
2. **Gallery:** double-tap a card to star it. Swipe a card left to archive it, then press Undo. Swipe right to save it. Long-press a card to open the menu. Tap someone in the people row to see only their mail. Pull down to refresh. Open an email and swipe sideways to the next one. Tap a photo, then pinch or double-tap to zoom.
3. **Stream:** swipe up through the emails. Double-tap to star. Use the right-side rail. Swipe left to archive. Tap to read the full conversation, then reply.
4. **Settings** (the person icon in Gallery, the sliders icon in Stream): switch presets and notice that nothing is lost. Remap gestures and try them on the test pad. Change the theme, haptics strength and motion.
5. Note anything that felt wrong or that your thumb expected to work differently.

## Architecture

```
src/
  app/            Expo Router screens: onboarding, inbox, thread/[id], compose, settings
  core/           Email domain. Types, simulated mailbox, mail and settings stores (zustand + AsyncStorage)
  interaction/    Gesture vocabulary, GestureSurface (gesture engine), actions, haptics, motion, undo toast
  presets/        definitions.ts (data: gestures, palette, spring) + screens.ts (Inbox and Reader per preset)
  components/     Shared views: ThreadView, ActionBar, AttachmentViewer, ActionSheetHost
```

- Presets never touch storage. Every gesture and button calls `performAction`, so haptics, undo and behaviour are the same everywhere.
- **Adding a preset:** add a definition in `presets/definitions.ts`, add its Inbox and Reader in `presets/screens.ts`, and extend `PresetId`. Nothing in `core/` changes.
- **Adding real email:** replace `core/mockData.ts` with a provider adapter that produces the same `Thread` / `Message` types, and replay mail-store actions to the provider. The UI stays the same.
- Destructive actions never delete permanently. Delete moves mail to Trash, and both archive and delete show Undo.
- Animations follow the phone's Reduce Motion setting unless the user overrides it.

Stack: Expo SDK 58, React Native, TypeScript, Expo Router, Reanimated 4, Gesture Handler 3, expo-haptics, zustand.

## Checks

```bash
npx tsc --noEmit
npx expo lint
```
