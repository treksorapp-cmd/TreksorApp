const isIphoneDev = process.env.EAS_BUILD_PROFILE ? ["iphone-dev", "iphone-preview"].includes(process.env.EAS_BUILD_PROFILE) : process.env.TREKSOR_IPHONE_DEV === "1";

export default {
  expo: {
    name: isIphoneDev ? "Treksor Dev" : "Treksor",
    slug: isIphoneDev ? "treksorapp" : "treksor-production",
    owner: "treksorapps-team",
    version: "1.2.0",
    orientation: "portrait",
    icon: "./assets/images/appicon-treksor.png",
    scheme: isIphoneDev ? "treksor-dev" : "treksorapp",
    userInterfaceStyle: "dark",
    newArchEnabled: true,
    splash: {
      image: "./assets/images/splash-treksor.png",
      resizeMode: "cover",
      backgroundColor: "#02050C",
    },
    ios: {
      supportsTablet: true,
      entitlements: { "com.apple.developer.healthkit": true },
      bundleIdentifier: isIphoneDev ? "com.treksor.dev" : "com.treksor.prod",
      googleServicesFile: process.env.GOOGLE_SERVICES_INFOPLIST,
      buildNumber: "15",
      infoPlist: {
        ITSAppUsesNonExemptEncryption: false,
        NSAlarmKitUsageDescription: "Schedule the wake-up time and sound you choose, including system alerts on a paired Apple Watch.",
        NSHealthUpdateUsageDescription: "Treksor requests permission to save workouts you choose to record to Apple Health. Your health data is only updated with your permission.",
        NSHealthShareUsageDescription: "Read workouts, optional sleep records and optional cardio fitness (VO2 max) from Apple Health. Workout and sleep imports are saved to your private Treksor account only after confirmation. Optional steps, active calories, heart rate and cardio fitness readings stay on your iPhone.",
        NSPhotoLibraryUsageDescription:
          "This app needs access to your photo library to let you pick and upload images.",
        NSCameraUsageDescription:
          "The app needs access to your camera to let you upload/change your profile picture.",
        SKAdNetworkItems: [], // if you want, for ad tracking
      },
      usesAppleSignIn: true,
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/images/adaptive-icon.png",
        backgroundColor: "#ffffff",
      },
      edgeToEdgeEnabled: true,
      package: "com.treksor.app",
      googleServicesFile: process.env.GOOGLE_SERVICES_JSON,
    },
    web: {
      bundler: "metro",
      output: "static",
      favicon: "./assets/images/favicon.png",
    },
    plugins: [
      ["@bacons/apple-targets", {root:"./watch", match:"Companion", appleTeamId:"ABUM4S9VHY"}],
      "expo-router",
      ["expo-notifications", {sounds: Array.from({length:15},(_,i)=>`./assets/audio/wake/wake_${String(i+1).padStart(2,"0")}.wav`)}],
      "expo-web-browser",
      ["expo-location", {locationWhenInUsePermission: "Use your current city to find Community activities when you choose Use my current location.", isIosBackgroundLocationEnabled: false, isAndroidBackgroundLocationEnabled: false}],
      "expo-apple-authentication",
      [
        "expo-image-picker",
        {
          photosPermission:
            "Choose photos for your profile and private Life moments calendar. Photos are shared only when you choose to publish them.",
        },
      ],
      // [
      //   "expo-video",
      //   {
      //     supportsBackgroundPlayback: true,
      //     supportsPictureInPicture: true,
      //   },
      // ],
      ["@react-native-google-signin/google-signin"],
      [
        "expo-font",
        {
          fonts: ["assets/fonts/Nunito-Regular.ttf"],
          android: {
            fonts: [ 
              {
                fontFamily: "Nunito-Regular",
                fontDefinitions: [
                  {
                    path: "assets/fonts/Nunito-Regular.ttf",
                    weight: 800,
                  },
                ],
              },
            ],
          },
        },
      ],
    ],
    experiments: {
      typedRoutes: true,
    },
    extra: {
      router: {},
      eas: {
        projectId: isIphoneDev ? "14f7500b-1aba-4cea-9c2b-ded2c67821e2" : "fff5ba02-2ec6-45e0-99b6-7daf868561f4"
      }
    },
  },
};
