# Korje Hasana Mobile — Quickstart

## Prerequisites

- Node 20+ (we set up nvm with Node 24 LTS)
- An Android phone with Expo Go installed on the **same Wi-Fi network** as
  your dev machine (or Android Studio for an emulator)
- The backend running locally — see `../korjehasana_backend/`

## Step 1 — Run the backend

```bash
cd korjehasana_backend
venv/bin/python manage.py migrate              # one time
venv/bin/python seed_dev.py                    # one time, idempotent
venv/bin/python manage.py runserver 0.0.0.0:8000
```

This starts Django at `http://0.0.0.0:8000/`.

**Default credentials**: username `rahim`, password `password`.

## Step 2 — Configure the mobile app

The `.env` file points the app at your backend. The default value is the LAN IP
of the dev machine where this project was scaffolded. **If your IP differs**,
edit `.env` to use your machine's actual LAN IP:

```bash
# In korjehasana_mobile/.env
EXPO_PUBLIC_API_URL=http://<YOUR_LAN_IP>:8000/api/v1
EXPO_PUBLIC_MOCK_MODE=0
```

Find your LAN IP:

```bash
hostname -I | awk '{print $1}'        # Linux
ipconfig getifaddr en0                # macOS
```

Use this IP (not `localhost`/`127.0.0.1`) so the phone can reach your machine.

If you also adjusted the IP, add it to Django's `ALLOWED_HOSTS` (in
`korjehasana_backend/korjo_soft/settings.py` or via the `ALLOWED_HOSTS` env var).

## Step 3 — Run the mobile app

```bash
cd korjehasana_mobile
npx expo start
```

In the Metro terminal:

- Press `a` for Android emulator
- Press `i` for iOS simulator (macOS only)
- Or scan the QR code with **Expo Go** on your phone

Login with **rahim / password** to enter the app.

## Toggling mock mode

Mock mode (no backend, seeded test data) is useful when:

- You're working on UI without the backend running
- You want predictable data for screenshots / demos

Toggle it via `.env`:

```bash
EXPO_PUBLIC_MOCK_MODE=1   # use mock data — login with anything
EXPO_PUBLIC_MOCK_MODE=0   # hit the real backend (default)
```

You'll see a yellow `🧪 ডেমো মোড` banner on the login screen when mock is on.

## Troubleshooting

**App says "Network Error" on login** — the phone can't reach your machine.
Check:
1. Phone and laptop on the same Wi-Fi.
2. `EXPO_PUBLIC_API_URL` uses your LAN IP, not `localhost`.
3. Django is bound to `0.0.0.0:8000`, not `127.0.0.1:8000`.
4. Your machine's firewall isn't blocking port 8000 (`sudo ufw allow 8000` on Ubuntu).
5. Curl the URL from your laptop: `curl http://<LAN_IP>:8000/api/v1/auth/login/ -X POST`.

**App says "Bad credentials"** — make sure you ran `seed_dev.py` after migrations.

**Old mock JWT keeps being used** — log out from Account tab, then log in fresh.
The PIN-locked state can persist between mock and real-API runs; if confused,
clear app data in Expo Go (long-press the app entry → Delete).

**Bengali characters render as boxes** — the Noto Sans Bengali font may not
have loaded. Restart the Metro bundler with `--clear`.

## What works right now

| Feature | Backend | Status |
| --- | --- | --- |
| Login (JWT) + `/auth/me/` | ✅ | works |
| Home dashboard (cash-in-hand, today's totals) | ✅ via `/report/branch-summary/` | works |
| Teams list + create | ✅ | works |
| Member list + filter (q, has_active_loan) + detail + create | ✅ | works |
| Deposit (single + meeting bulk) | ✅ | works |
| Installment (single + meeting bulk) | ✅ | works |
| Loan disbursement | ✅ | works |
| Income / Expense list + create | ✅ | works |
| Reports tab (KPIs, charts, top borrowers, top savers) | ✅ | works |

## Folder layout

```
app/                     Expo Router routes (file-based)
src/api/                 axios client + mock layer + endpoint wrappers
src/components/          reusable UI primitives
src/hooks/               cross-cutting hooks
src/i18n/                bn.json (canonical), en.json
src/store/               zustand auth store, query client
src/theme/               colors / spacing / typography
src/types/               shared TS types
src/utils/               bengaliNumerals, dateFormat, idempotency, fmt
```

## Building an APK

See `BUILD.md` for full instructions. TL;DR:

```bash
npx eas-cli@latest login                    # one-time
npx eas-cli@latest init                     # one-time per project
npm run build:apk                           # produces APK with prod URL
```

The `eas.json` profiles bake `EXPO_PUBLIC_API_URL=https://korjehasana.com/api/v1`
into the build, regardless of what's in your local `.env`.

## Next phases

See `../MOBILE_APP_PLAN.md`:

- **Phase 2 leftover** — Receipt sheet + WhatsApp share, offline outbox, sync indicator
- **Phase 3** — Biometric, push notifications, SMS to member, Sentry, PostHog
