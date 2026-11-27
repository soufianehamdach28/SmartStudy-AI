import React from 'react';
import {
  Text,
  type TextProps,
  type TextStyle,
} from 'react-native';
import { useTheme, type TypographyScale } from '../theme';

export type AppTextVariant = keyof TypographyScale;

export interface AppTextProps extends TextProps {
  variant?: AppTextVariant;
  color?: string;
  align?: TextStyle['textAlign'];
}

export function AppText({
  variant = 'body',
  color,
  align,
  style,
  children,
  ...rest
}: AppTextProps) {
  const { theme } = useTheme();
  const variantStyle = theme.typography[variant];
  const resolvedColor = color ?? theme.colors.textPrimary;

  return (
    <Text
      style={[
        variantStyle,
        { color: resolvedColor },
        align ? { textAlign: align } : null,
        style,
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
}
