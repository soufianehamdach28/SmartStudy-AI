import { Platform, type TextStyle } from 'react-native';

export interface TypographyScale {
  screenTitle: TextStyle;
  sectionTitle: TextStyle;
  cardTitle: TextStyle;
  body: TextStyle;
  bodyMedium: TextStyle;
  supporting: TextStyle;
  metadata: TextStyle;
}

const fontFamily = Platform.select({
  ios: 'System',
  android: 'sans-serif',
  default: undefined,
});

export const typography: TypographyScale = {
  screenTitle: {
    fontFamily,
    fontSize: 26,
    fontWeight: '700',
    lineHeight: 32,
    letterSpacing: -0.4,
  },
  sectionTitle: {
    fontFamily,
    fontSize: 19,
    fontWeight: '600',
    lineHeight: 26,
    letterSpacing: -0.2,
  },
  cardTitle: {
    fontFamily,
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
  },
  body: {
    fontFamily,
    fontSize: 15,
    fontWeight: '400',
    lineHeight: 22,
  },
  bodyMedium: {
    fontFamily,
    fontSize: 15,
    fontWeight: '500',
    lineHeight: 22,
  },
  supporting: {
    fontFamily,
    fontSize: 13,
    fontWeight: '400',
    lineHeight: 18,
  },
  metadata: {
    fontFamily,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
    letterSpacing: 0.2,
  },
};
