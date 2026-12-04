/** Description: This file (jest.setup.js) contains the implementation for its respective feature. */
// Mock oficial do AsyncStorage em memória para testes.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// Reanimated 4 + Worklets não têm runtime nativo no Jest: usar os mocks oficiais.
jest.mock('react-native-reanimated/src/css/native', () => ({
  setCSSEventHandler: jest.fn(),
  setViewStyle: jest.fn(),
  markNodeAsRemovable: jest.fn(),
  unmarkNodeAsRemovable: jest.fn(),
  registerCSSKeyframes: jest.fn(),
  unregisterCSSKeyframes: jest.fn(),
  applyCSSAnimations: jest.fn(),
  unregisterCSSAnimations: jest.fn(),
  runCSSTransition: jest.fn(),
  unregisterCSSTransition: jest.fn(),
  registerPseudoStyles: jest.fn(),
  unregisterPseudoStyles: jest.fn(),
  cssCallbacksRegistry: { dispatch: jest.fn() },
}));

jest.mock('react-native-worklets', () => require('react-native-worklets/lib/module/mock'));
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));

// Mock do expo-font e vector-icons
jest.mock('expo-font', () => ({
  isLoaded: jest.fn(() => true),
  loadAsync: jest.fn(() => Promise.resolve()),
}));

// Mock do Expo Router
jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
    push: jest.fn(),
    replace: jest.fn(),
  },
  useRouter: () => ({
    back: jest.fn(),
    push: jest.fn(),
    replace: jest.fn(),
  }),
  useFocusEffect: (cb: any) => {
    const React = require('react');
    React.useEffect(() => {
      return cb();
    }, [cb]);
  },
  useSegments: () => ['(app)'],
  Link: ({ children }: any) => children,
  Stack: Object.assign(({ children }: any) => children, {
    Screen: ({ children }: any) => children ?? null,
    Protected: ({ guard, children }: any) => (guard ? children : null),
  }),
}));

// Mock do expo-image-manipulator
jest.mock(
  'expo-image-manipulator',
  () => ({
    SaveFormat: { JPEG: 'jpeg', PNG: 'png', WEBP: 'webp' },
    manipulateAsync: jest.fn(async (uri: string) => ({ uri, width: 1080, height: 1080 })),
  }),
  { virtual: true }
);

// Mock do expo-secure-store
jest.mock('expo-secure-store', () => {
  let store: Record<string, string> = {};
  return {
    getItemAsync: jest.fn(async (key: string) => store[key] ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      store[key] = value;
    }),
    deleteItemAsync: jest.fn(async (key: string) => {
      delete store[key];
    }),
  };
});

// Mock do expo-sqlite para ambiente de teste hermético
jest.mock(
  'expo-sqlite',
  () => ({
    openDatabaseAsync: jest.fn(async () => ({
      execAsync: jest.fn(async () => {}),
      runAsync: jest.fn(async () => ({ lastInsertRowId: 1, changes: 1 })),
      getAllAsync: jest.fn(async () => []),
      getFirstAsync: jest.fn(async () => null),
      withTransactionAsync: jest.fn(async (cb) => cb()),
    })),
  }),
  { virtual: true }
);

// Mock do expo-notifications para ambiente de teste hermético
jest.mock(
  'expo-notifications',
  () => ({
    AndroidImportance: { LOW: 2, DEFAULT: 3, HIGH: 4 },
    AndroidNotificationPriority: { LOW: 'low', DEFAULT: 'default', HIGH: 'high' },
    AndroidNotificationVisibility: { PUBLIC: 1 },
    SchedulableTriggerInputTypes: { TIME_INTERVAL: 'timeInterval', DAILY: 'daily', DATE: 'date' },
    setNotificationHandler: jest.fn(),
    setNotificationChannelAsync: jest.fn(async () => {}),
    getPermissionsAsync: jest.fn(async () => ({ granted: true, status: 'granted', canAskAgain: true })),
    requestPermissionsAsync: jest.fn(async () => ({ granted: true, status: 'granted', canAskAgain: true })),
    scheduleNotificationAsync: jest.fn(async () => 'mock-notif-id'),
    dismissNotificationAsync: jest.fn(async () => {}),
    cancelScheduledNotificationAsync: jest.fn(async () => {}),
    getLastNotificationResponseAsync: jest.fn(async () => null),
    addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  }),
  { virtual: true }
);
