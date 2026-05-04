const stripDevOnlyLocalNetworkPrivacy =
  process.env.EAS_BUILD_PROFILE === "production" ||
  process.env.EAS_BUILD_PROFILE === "preview" ||
  process.env.STORE_BUILD === "1";

const iosInfoPlistBase = {
  NSPhotoLibraryUsageDescription:
    "Next needs access to your photo library so you can choose motivation images.",
  NSCameraUsageDescription:
    "Next uses the camera only if you take a new photo when adding motivation images.",
};

const iosInfoPlist = stripDevOnlyLocalNetworkPrivacy
  ? { ...iosInfoPlistBase }
  : {
      ...iosInfoPlistBase,
      NSLocalNetworkUsageDescription:
        "Next uses your Wi‑Fi network to load JavaScript from your Mac while testing debug builds.",
      NSBonjourServices: ["_http._tcp"],
    };

module.exports = {
  expo: {
    name: "Next",
    slug: "remind-me",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/icon.png",
    userInterfaceStyle: "light",
    splash: {
      image: "./assets/splash-icon.png",
      resizeMode: "contain",
      backgroundColor: "#0f0f0f",
    },
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.anonymous.remindme",
      appleTeamId: "2JZ57K5CZY",
      disableNotifications: true,
      infoPlist: iosInfoPlist,
    },
    android: {
      adaptiveIcon: {
        backgroundColor: "#1a1a1a",
        foregroundImage: "./assets/android-icon-foreground.png",
        backgroundImage: "./assets/android-icon-background.png",
        monochromeImage: "./assets/android-icon-monochrome.png",
      },
      predictiveBackGestureEnabled: false,
      package: "com.anonymous.remindme",
      permissions: [
        "android.permission.FOREGROUND_SERVICE",
        "android.permission.POST_NOTIFICATIONS",
        "android.permission.READ_MEDIA_IMAGES",
        "android.permission.READ_EXTERNAL_STORAGE",
      ],
    },
    web: {
      favicon: "./assets/favicon.png",
    },
    plugins: [
      "./plugins/next-widget",
      [
        "expo-image-picker",
        {
          photosPermission:
            "Next needs access to your photo library so you can choose motivation images.",
          cameraPermission:
            "Next uses the camera only if you take a new photo when adding motivation images.",
        },
      ],
      [
        "expo-audio",
        {
          enableBackgroundPlayback: false,
        },
      ],
      "expo-notifications",
      [
        "expo-widgets",
        {
          groupIdentifier: "group.com.anonymous.remindme",
          frequentUpdates: true,
          widgets: [
            {
              name: "NextWidget",
              displayName: "Next",
              description: "Next task reminder",
              supportedFamilies: [
                "systemSmall",
                "systemMedium",
                "systemLarge",
                "accessoryRectangular",
                "accessoryInline",
              ],
            },
          ],
        },
      ],
      "./plugins/remove-push-entitlement",
    ],
  },
};
