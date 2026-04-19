# BLR Auto Meter

A universal Expo app for estimating Bangalore auto rickshaw fares from a map route.

## Environment

Create `.env` from `.env.example`:

```bash
EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN=<your_public_mapbox_token>
# Optional for older Mapbox native dependency downloads only:
RNMAPBOX_MAPS_DOWNLOAD_TOKEN=<your_downloads_read_token>
```

`EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN` is used by the web and native apps at runtime. Current Mapbox native Android downloads do not require a download token, but `RNMAPBOX_MAPS_DOWNLOAD_TOKEN` is still supported if your environment needs it.

## Run Locally

```bash
npm install
npm run web
```

Native Mapbox maps require custom native code, so Expo Go is not enough for iOS/Android:

```bash
npm run ios
npm run android
```

For Android, enable USB debugging, connect the phone, accept the device prompt, then run:

```bash
npm run android
```

Use the npm scripts instead of direct `npx expo ...` commands on non-APFS/external drives. They remove macOS AppleDouble `._*` metadata files before starting Expo, prebuild, test, lint, and native build commands.

The Android npm scripts also patch the generated Gradle project before each native build so Gradle/CMake outputs are written under the system temp directory instead of the external drive. This avoids `._*` files being created while Gradle is still compiling.

Android builds should use JDK 17. The npm Android scripts automatically prefer Homebrew's OpenJDK 17 path when it exists:

```bash
brew install openjdk@17
npm run android
```

The Android scripts also default `ANDROID_HOME` to `~/Library/Android/sdk` and add `platform-tools` to `PATH`, so `adb` can be found when Android Studio installed the SDK in the default location.

Useful Android commands:

```bash
npm run prebuild:android
npm run android
npm run android:debug
npm run android:release
```

`npm run prebuild:android` runs Expo prebuild from a temporary local copy, then syncs the generated `android/` folder back into this project. `npm run android:debug` builds the debug APK without installing it.

To make an APK you can copy to an Android phone and install directly:

```bash
npm run android:release
```

The APK is written to `android/app/build/outputs/apk/release/app-release.apk`. Transfer that file to the phone, open it, and allow installs from that source when Android prompts. This local release is signed with the generated debug keystore, which is fine for personal installs. Use a private release keystore before distributing the app broadly or uploading it to the Play Store.

`npm run android:release` builds only Android phone ABIs (`armeabi-v7a` and `arm64-v8a`) to avoid spending time and disk space on emulator-only x86 variants.

## Verify

```bash
npm test
npm run typecheck
npm run lint
npm run export:web
```

## Fare Rules

Rates live in `data/rates.json`:

```text
₹36 minimum for the first 2 km
₹18/km for every subsequent kilometer, pro-rated by route meters
1x, 1.5x, and 2x fare display
```

## Vercel

Use these settings:

```text
Root directory: mobile
Build command: npx expo export --platform web
Output directory: dist
Environment: EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN
```

## Service Area

The app validates that source and destination are within a 100 km radius of the Bengaluru city center coordinate in `data/city.json`. The search bounding box in that file covers the same radius so places outside BBMP limits, such as airport-area locations, can still be selected.
