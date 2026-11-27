import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme, type SpacingScale } from '../theme';

export interface AppDividerProps {
  spacingVertical?: keyof SpacingScale;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function AppDivider({
  spacingVertical = 'md',
  style,
  testID,
}: AppDividerProps) {
  const { theme } = useTheme();
  const margin = theme.spacing[spacingVertical];

  return (
    <View
      style={[
        styles.divider,
        {
          backgroundColor: theme.colors.border,
          marginVertical: margin,
        },
        style,
      ]}
      testID={testID}
    />
  );
}

const styles = StyleSheet.create({
  divider: {
    height: 1,
    width: '100%',
  },
});
