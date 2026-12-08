# Lia Library

One React Native codebase for **iOS, Android, web, and desktop** (Windows/macOS/Linux),
backed by **Supabase**.

| Platform | How it runs |
| --- | --- |
| iOS / Android | Expo (React Native) — Expo Go for development, EAS Build for store builds |
| Web | `react-native-web`, exported as a single-page app (`dist/`) |
| Desktop | Electron shell (`desktop/`) that loads the web export |

## Setup

```bash
npm install
cp .env.example .env   # then paste your publishable key into .env
```

## Run

```bash
npm start              # dev server; press i (iOS), a (Android), w (web), or scan the QR with Expo Go
npm run web            # browser only
```

Desktop:

```bash
cd desktop && npm install && cd ..
npm run desktop        # builds the web export and opens it in Electron
npm run desktop:dev    # live reload: run `npm run web` in another terminal first
npm run desktop:dist   # installers (.dmg / .exe / .AppImage) in desktop/dist
```

Store builds for iOS/Android: `npx eas-cli@latest build --platform all` (no Mac needed for iOS).

## Project layout

```
app/              Expo Router screens (every file is a route)
  _layout.tsx     root navigator
  (tabs)/         Library tab
lib/supabase.ts   Supabase client
desktop/          Electron wrapper
```

## Supabase notes

- Only the **publishable** key belongs in the app. Never ship the secret / service_role key.
- There is no sign-in yet (personal use). That means anyone who has the app (or this repo's
  publishable key) can read and write the tables it uses. Keep the key out of git (.env is ignored), and don't publish
  the web build publicly until auth is added.
