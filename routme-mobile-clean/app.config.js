import 'dotenv/config';

export default {
  expo: {
    name: "routme-mobile-clean",
    slug: "routme-mobile-clean",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/images/icon.png",
    scheme: "routmemobileclean",
    userInterfaceStyle: "automatic",
    newArchEnabled: true,
    splash: {
      image: "./assets/images/splash-icon.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff"
    },
    ios: {
      supportsTablet: true
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/images/adaptive-icon.png",
        backgroundColor: "#ffffff"
      },
      edgeToEdgeEnabled: true
    },
    web: {
      bundler: "metro",
      output: "static",
      favicon: "./assets/images/favicon.png"
    },
    plugins: [
      "expo-router",
      "expo-web-browser",
      "expo-notifications"
    ],
    experiments: {
      typedRoutes: true
    },
    extra: {
      GOOGLE_MAPS_API_KEY: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY,
      GOOGLE_GEOCODING_API_KEY: process.env.EXPO_PUBLIC_GOOGLE_GEOCODING_API_KEY,
      CHAT_SOCKET_URL: process.env.EXPO_PUBLIC_CHAT_SOCKET_URL,
      projectId: process.env.EXPO_PUBLIC_PROJECT_ID,
      eas: {
        projectId: process.env.EXPO_PUBLIC_PROJECT_ID
      }
    }
  }
};