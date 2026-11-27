const path = require('path');

module.exports = {
  preset: '@react-native/jest-preset',
  setupFilesAfterEnv: ['<rootDir>/jest/setup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!(jest-)?react-native|@react-native(-community)?|@react-navigation|react-native-screens|react-native-svg|lucide-react-native)',
  ],
  moduleNameMapper: {
    '^lucide-react-native$': path.resolve(
      __dirname,
      '../../node_modules/lucide-react-native/dist/cjs/lucide-react-native.js',
    ),
  },
};
