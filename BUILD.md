# Building the APK

Two paths:

| Path | When to use | Need |
| --- | --- | --- |
| **EAS Build (cloud)** — recommended | First build, sharing with testers, Play Store | Free Expo account |
| **Local build** | No internet, full control, no Expo account | Java 17 + Android SDK + Gradle |

---

## Path 1 — EAS Build (cloud) — recommended

EAS is Expo's hosted build service. Free tier gives 30 builds/month.

### One-time setup

```bash
cd korjehasana_mobile
npx eas-cli@latest login              # creates / signs in to Expo account
npx eas-cli@latest init                # links the project (writes "extra.eas.projectId" to app.json)
```

The first `init` will ask whether to use a remote keystore — say **yes**.
EAS generates and securely stores a signing keystore for you. Same keystore
is used for every future build, so installs over the previous APK update
in place.

### Build a production APK

```bash
npm run build:apk
# (equivalent to: eas build --platform android --profile preview)
```

This:

1. Uploads your source to EAS
2. Builds with `EXPO_PUBLIC_API_URL=https://korjehasana.com/api/v1` and
   `EXPO_PUBLIC_MOCK_MODE=0` (set in `eas.json`)
3. Outputs a downloadable APK URL (also visible at https://expo.dev/accounts/<you>/projects/korjehasana-mobile/builds)

Build takes ~10 minutes. When done, share the URL or download the `.apk`
and install on Android: `adb install app.apk` or open the URL on the device.

### Build for Play Store (AAB)

```bash
npm run build:aab
# eas build --platform android --profile production
```

Produces an Android App Bundle (`.aab`) — Play Store requires this.

### Build profiles in `eas.json`

| Profile | Output | API URL | Use case |
| --- | --- | --- | --- |
| `development` | APK + dev client | `http://10.206.159.241:8000/api/v1` | On-device dev with breakpoints |
| `preview` | APK | `https://korjehasana.com/api/v1` | Share with testers, internal QA |
| `production` | AAB | `https://korjehasana.com/api/v1` | Play Store release |

Edit `eas.json` to change URLs or add platform-specific config.

### Updating existing testers without re-installing

For JS-only changes (most of your work), use **EAS Update**:

```bash
npx eas-cli@latest update --branch preview --message "Fix kpi card label"
```

The next time the tester opens the app, it pulls the new JS bundle
automatically. No reinstall needed.

---

## Path 2 — Local build (no Expo account)

You need:

- Java 17 (`sudo apt install openjdk-17-jdk` on Ubuntu)
- Android Studio + Android SDK (Platform 34 or higher)
- `ANDROID_HOME` env var set to the SDK location
- ~5 GB free disk space

### Steps

```bash
cd korjehasana_mobile

# Generate native android/ folder
EXPO_PUBLIC_API_URL=https://korjehasana.com/api/v1 \
EXPO_PUBLIC_MOCK_MODE=0 \
npx expo prebuild --platform android --clean

# Generate a release keystore (one-time)
keytool -genkeypair -v \
  -storetype PKCS12 \
  -keystore android/app/release.keystore \
  -alias korjehasana \
  -keyalg RSA -keysize 2048 -validity 10000

# Add to android/gradle.properties:
#   MYAPP_RELEASE_STORE_FILE=release.keystore
#   MYAPP_RELEASE_KEY_ALIAS=korjehasana
#   MYAPP_RELEASE_STORE_PASSWORD=<store-password>
#   MYAPP_RELEASE_KEY_PASSWORD=<key-password>
# (Reference these in android/app/build.gradle's signingConfigs.release block.)

# Build the APK
cd android
./gradlew assembleRelease

# Output: android/app/build/outputs/apk/release/app-release.apk
```

**Important**: keep `release.keystore` safe — losing it means future updates
must be a different app (Play Store rejects mismatched signing keys).

---

## Verify the APK uses the production URL

Before sharing, install on a device and:

1. Confirm the login screen does **not** show the yellow "🧪 ডেমো মোড" banner
2. Try logging in with `rahim` / `password` — should fail (those creds only
   exist locally), proving it's pointing at production
3. Try with valid production creds — should succeed

If the demo banner appears, the build picked up `.env` instead of
`eas.json`'s env section. Make sure `.env` doesn't override the prod URL,
or delete it before building.

---

## Common issues

**"Invalid project ID"**
Run `eas init` once before the first build to register the project.

**Build fails on "expo-doctor" check**
Run `npx expo-doctor` locally first, fix any issues it reports.

**APK installs but crashes on launch with "Network Error"**
The app can reach https://korjehasana.com but the server returned an error.
Check Sentry / server logs.

**APK shows old data even after update**
Tap-and-hold the app icon → App info → Storage → Clear data. Or uninstall
and reinstall.

---

## What gets baked into the build

The following come from `eas.json`'s `env` block at build time and are baked
into the JS bundle (you can't change them without rebuilding):

- `EXPO_PUBLIC_API_URL` — backend URL
- `EXPO_PUBLIC_MOCK_MODE` — `0` for real API, `1` for mock data

The following come from `app.json` and are baked in:

- App name (`কর্জে হাসানা`)
- Bundle id (`com.korjehasana.mobile`)
- Version (`0.1.0`) — bump this in `app.json` for each release
- Splash background color (`#0F766E`)
