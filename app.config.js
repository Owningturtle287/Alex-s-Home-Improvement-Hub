const version = require('./package.json').version;
const baseUrl = process.env.EXPO_PUBLIC_BASE_URL;

module.exports = {
  name: 'Home Improvement Hub',
  slug: 'home-improvement-hub',
  version,
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  scheme: 'homeimprovementhub',
  ios: {
    bundleIdentifier: 'com.owningturtle287.homeimprovementhub',
    supportsTablet: true,
  },
  android: {
    package: 'com.owningturtle287.homeimprovementhub',
    permissions: ['android.permission.SCHEDULE_EXACT_ALARM'],
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#A9D9F6',
    },
  },
  web: {
    favicon: './assets/favicon.png',
    bundler: 'metro',
  },
  plugins: [
    ['expo-notifications', {color: '#397CAD', defaultChannel: 'home-reminders'}],
    ['expo-splash-screen', {image: './assets/favicon.png', imageWidth: 80, backgroundColor: '#F7F6F1', dark: {backgroundColor: '#141D17'}}],
  ],
  experiments: baseUrl ? {baseUrl} : {},
};
