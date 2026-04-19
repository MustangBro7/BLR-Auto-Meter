import type { ConfigContext, ExpoConfig } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "BLR Auto Meter",
  slug: "blr-auto-meter",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/images/icon.png",
  scheme: "blrautometer",
  userInterfaceStyle: "automatic",
  newArchEnabled: true,
  ios: {
    ...config.ios,
    supportsTablet: true,
    bundleIdentifier: "com.blrautometer.app",
  },
  android: {
    ...config.android,
    package: "com.blrautometer.app",
    adaptiveIcon: {
      backgroundColor: "#f5c84b",
      foregroundImage: "./assets/images/android-icon-foreground.png",
      backgroundImage: "./assets/images/android-icon-background.png",
      monochromeImage: "./assets/images/android-icon-monochrome.png",
    },
    edgeToEdgeEnabled: true,
    predictiveBackGestureEnabled: false,
  },
  web: {
    ...config.web,
    output: "static",
    favicon: "./assets/images/favicon.png",
  },
  plugins: [
    "expo-router",
    [
      "expo-splash-screen",
      {
        image: "./assets/images/splash-icon.png",
        imageWidth: 200,
        resizeMode: "contain",
        backgroundColor: "#fffaf0",
        dark: {
          backgroundColor: "#141414",
        },
      },
    ],
    [
      "@rnmapbox/maps",
      {
        RNMapboxMapsImpl: "mapbox",
      },
    ],
    [
      "expo-location",
      {
        locationWhenInUsePermission:
          "Allow BLR Auto Meter to use your location as the trip source.",
      },
    ],
  ],
  experiments: {
    ...config.experiments,
    typedRoutes: true,
    reactCompiler: true,
  },
});
