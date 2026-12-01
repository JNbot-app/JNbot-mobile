const { getSentryExpoConfig } = require("@sentry/react-native/metro");

const config = getSentryExpoConfig(__dirname);

// The UI extension renderer is recursive by design (UiView <-> components),
// mirroring desktop. The cycle is only read at render time, so it is safe.
config.resolver.requireCycleIgnorePatterns = [
  ...config.resolver.requireCycleIgnorePatterns,
  /src[\/\\]components[\/\\]uiExtension[\/\\]/,
];

module.exports = config;
