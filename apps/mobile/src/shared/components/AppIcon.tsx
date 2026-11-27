import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import {
  House,
  BookOpen,
  Bot,
  User,
  Search,
  Upload,
  ArrowLeft,
  X,
  ChevronRight,
  Star,
  Trash,
  RotateCw,
  Copy,
  Check,
  ArrowUp,
  FileText,
  FileCheck,
  Layers,
  CircleQuestionMark,
  MessageSquare,
  Clock,
  TriangleExclamationPoint,
  WifiOff,
  Sun,
  Moon,
  Sparkles,
  Smartphone,
  type LucideIcon,
} from 'lucide-react-native';
import { useTheme } from '../theme';

export const APP_ICONS: Record<string, LucideIcon> = {
  home: House,
  library: BookOpen,
  tutor: Bot,
  profile: User,
  search: Search,
  upload: Upload,
  back: ArrowLeft,
  close: X,
  chevronRight: ChevronRight,
  star: Star,
  starOutline: Star,
  trash: Trash,
  refresh: RotateCw,
  copy: Copy,
  check: Check,
  send: ArrowUp,
  document: FileText,
  summary: FileCheck,
  flashcards: Layers,
  quiz: CircleQuestionMark,
  chat: MessageSquare,
  history: Clock,
  warning: TriangleExclamationPoint,
  offline: WifiOff,
  sun: Sun,
  moon: Moon,
  sparkles: Sparkles,
  system: Smartphone,
};

export type AppIconName = keyof typeof APP_ICONS;
export const APP_ICON_GLYPHS = APP_ICONS;

export interface AppIconProps {
  name: AppIconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function AppIcon({
  name,
  size = 18,
  color,
  strokeWidth = 2,
  style,
  testID,
}: AppIconProps) {
  const { theme } = useTheme();
  const resolvedColor = color ?? theme.colors.textPrimary;
  const IconComponent = APP_ICONS[name] ?? Sparkles;

  const isFilledStar = name === 'star';

  return (
    <View
      style={[styles.container, { width: size, height: size }, style]}
      accessibilityElementsHidden
      importantForAccessibility="no"
      testID={testID}
    >
      <IconComponent
        size={size}
        color={resolvedColor}
        strokeWidth={strokeWidth}
        fill={isFilledStar ? resolvedColor : 'none'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
