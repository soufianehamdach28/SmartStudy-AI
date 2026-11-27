/* eslint-env jest */

// In-memory store for react-native-keychain mock
let mockKeychainStore = {};

jest.mock('react-native-keychain', () => {
  return {
    SECURITY_LEVEL: {
      ANY: 'ANY',
      SECURE_SOFTWARE: 'SECURE_SOFTWARE',
      SECURE_HARDWARE: 'SECURE_HARDWARE',
    },
    ACCESSIBLE: {
      WHEN_UNLOCKED: 'AccessibleWhenUnlocked',
      AFTER_FIRST_UNLOCK: 'AccessibleAfterFirstUnlock',
      ALWAYS: 'AccessibleAlways',
      WHEN_PASSCODE_SET_THIS_DEVICE_ONLY: 'AccessibleWhenPasscodeSetThisDeviceOnly',
      WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'AccessibleWhenUnlockedThisDeviceOnly',
      AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 'AccessibleAfterFirstUnlockThisDeviceOnly',
      ALWAYS_THIS_DEVICE_ONLY: 'AccessibleAlwaysThisDeviceOnly',
    },
    ACCESS_CONTROL: {
      USER_PRESENCE: 'UserPresence',
      BIOMETRY_ANY: 'BiometryAny',
      BIOMETRY_CURRENT_SET: 'BiometryCurrentSet',
      DEVICE_PASSCODE: 'DevicePasscode',
      APPLICATION_PASSWORD: 'ApplicationPassword',
      BIOMETRY_ANY_OR_DEVICE_PASSCODE: 'BiometryAnyOrDevicePasscode',
      BIOMETRY_CURRENT_SET_OR_DEVICE_PASSCODE: 'BiometryCurrentSetOrDevicePasscode',
    },
    AUTHENTICATION_TYPE: {
      DEVICE_PASSCODE_OR_BIOMETRICS: 'AuthenticationTypeDevicePasscodeOrBiometrics',
      BIOMETRICS: 'AuthenticationTypeBiometrics',
    },
    setGenericPassword: jest.fn(async (username, password, options = {}) => {
      const service = options.service || 'default';
      mockKeychainStore[service] = { username, password, service };
      return { service, storage: 'mock' };
    }),
    getGenericPassword: jest.fn(async (options = {}) => {
      const service = options.service || 'default';
      if (!mockKeychainStore[service]) {
        return false;
      }
      return { ...mockKeychainStore[service] };
    }),
    resetGenericPassword: jest.fn(async (options = {}) => {
      const service = options.service || 'default';
      delete mockKeychainStore[service];
      return true;
    }),
    hasGenericPassword: jest.fn(async (options = {}) => {
      const service = options.service || 'default';
      return Boolean(mockKeychainStore[service]);
    }),
    // Test helper to clear store between tests
    __resetMockKeychain: () => {
      mockKeychainStore = {};
    },
  };
});

jest.mock('react-native-safe-area-context', () => {
  const mock = require('react-native-safe-area-context/jest/mock');
  return mock.default || mock;
});

// Mock @react-native-documents/picker
jest.mock('@react-native-documents/picker', () => {
  return {
    pick: jest.fn(),
    types: {
      allFiles: '*/*',
      pdf: 'application/pdf',
      plainText: 'text/plain',
      images: 'image/*',
    },
    errorCodes: {
      OPERATION_CANCELED: 'OPERATION_CANCELED',
      IN_PROGRESS: 'ASYNC_OP_IN_PROGRESS',
      UNABLE_TO_OPEN_FILE_TYPE: 'UNABLE_TO_OPEN_FILE_TYPE',
    },
    isErrorWithCode: (err) => Boolean(err && typeof err === 'object' && 'code' in err),
    keepLocalCopy: jest.fn(),
    isKnownType: jest.fn(),
    releaseSecureAccess: jest.fn(),
  };
});

// Mock @react-native-community/netinfo
jest.mock('@react-native-community/netinfo', () =>
  require('@react-native-community/netinfo/jest/netinfo-mock.js'),
);

// Mock react-native-svg
jest.mock('react-native-svg', () => {
  const React = require('react');
  const View = require('react-native').View;
  const MockSvg = (props) => React.createElement(View, props, props.children);
  return {
    __esModule: true,
    default: MockSvg,
    Svg: MockSvg,
    Circle: MockSvg,
    Ellipse: MockSvg,
    G: MockSvg,
    Text: MockSvg,
    TSpan: MockSvg,
    TextPath: MockSvg,
    Path: MockSvg,
    Polygon: MockSvg,
    Polyline: MockSvg,
    Line: MockSvg,
    Rect: MockSvg,
    Use: MockSvg,
    Image: MockSvg,
    Symbol: MockSvg,
    Defs: MockSvg,
    LinearGradient: MockSvg,
    RadialGradient: MockSvg,
    Stop: MockSvg,
    ClipPath: MockSvg,
    Pattern: MockSvg,
    Mask: MockSvg,
  };
});

// Disable looped animations in tests
const { AccessibilityInfo } = require('react-native');
if (AccessibilityInfo) {
  AccessibilityInfo.isReduceMotionEnabled = jest.fn(() => Promise.resolve(true));
}
