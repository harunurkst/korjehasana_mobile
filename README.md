# Korje Hasana Mobile

React Native (Expo) app for branch owners of Korje Hasana — an interest-free
loan SaaS used by NGOs in Bangladesh.

See `../MOBILE_APP_PLAN.md` for the full plan, architecture, and roadmap.

## Quick start

```bash
# Install deps (Node 20+ required)
npm install

# Start Metro bundler
npm start

# Or run directly on a device
npm run android
npm run ios
```

Scan the QR code with the Expo Go app on your phone, or press `a` (Android emulator)
or `i` (iOS simulator) in the Metro terminal.

## Configuration

API URL is read from `app.json` (`extra.apiUrl`) or the `EXPO_PUBLIC_API_URL` env
var. Copy `.env.example` to `.env` to override locally.

## Project layout

```
src/
  api/         axios client + typed endpoint functions
  components/  shared UI primitives (BengaliKeypad, AmountInput, MemberPicker, ...)
  features/    feature modules (auth, home, members, deposit, ...)
  navigation/  React Navigation stacks
  store/       Zustand stores
  i18n/        bn-BD strings (canonical), en debug
  theme/       colors, spacing, typography
  utils/       Bengali numerals, date format, idempotency, ...
  hooks/       cross-cutting hooks
  types/       shared TS types
  assets/      fonts, images
```
