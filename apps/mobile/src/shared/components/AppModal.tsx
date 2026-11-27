import React, { type ReactNode } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../theme';
import { AppIconButton } from './AppIconButton';

export type AppModalVariant = 'center' | 'sheet';

export interface AppModalProps {
  visible: boolean;
  onClose?: () => void;
  title?: string;
  subtitle?: string;
  variant?: AppModalVariant;
  dismissOnBackdropPress?: boolean;
  children: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

export function AppModal({
  visible,
  onClose,
  title,
  subtitle,
  variant = 'center',
  dismissOnBackdropPress = true,
  children,
  contentStyle,
  testID,
}: AppModalProps) {
  const { theme } = useTheme();
  const { colors, radii, spacing, typography } = theme;
  const isSheet = variant === 'sheet';

  return (
    <Modal
      visible={visible}
      transparent
      animationType={isSheet ? 'slide' : 'fade'}
      onRequestClose={onClose}
      testID={testID}
    >
      <View
        style={[
          styles.overlay,
          isSheet ? styles.overlaySheet : styles.overlayCenter,
          { backgroundColor: colors.overlay },
          !isSheet ? { padding: spacing.xl } : null,
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={dismissOnBackdropPress && onClose ? onClose : undefined}
          accessibilityRole="button"
          accessibilityLabel="Close dialog"
          testID={testID ? `${testID}-backdrop` : 'app-modal-backdrop'}
        />

        <View
          style={[
            styles.surface,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderTopLeftRadius: radii.xl,
              borderTopRightRadius: radii.xl,
              padding: spacing.xl,
            },
            !isSheet
              ? {
                  borderBottomLeftRadius: radii.xl,
                  borderBottomRightRadius: radii.xl,
                }
              : null,
            contentStyle,
          ]}
        >
          {isSheet ? (
            <View
              style={[
                styles.sheetHandle,
                {
                  backgroundColor: colors.borderStrong,
                  marginBottom: spacing.md,
                },
              ]}
            />
          ) : null}

          {title || onClose ? (
            <View
              style={[styles.headerRow, { marginBottom: spacing.md }]}
            >
              <View style={styles.titleBlock}>
                {title ? (
                  <Text
                    style={[
                      typography.sectionTitle,
                      { color: colors.textPrimary },
                    ]}
                  >
                    {title}
                  </Text>
                ) : null}
                {subtitle ? (
                  <Text
                    style={[
                      typography.supporting,
                      styles.subtitle,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {subtitle}
                  </Text>
                ) : null}
              </View>

              {onClose ? (
                <AppIconButton
                  icon="close"
                  onPress={onClose}
                  accessibilityLabel="Close"
                  testID={testID ? `${testID}-close` : 'app-modal-close'}
                />
              ) : null}
            </View>
          ) : null}

          {children}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
  },
  overlaySheet: {
    justifyContent: 'flex-end',
  },
  overlayCenter: {
    justifyContent: 'center',
  },
  surface: {
    width: '100%',
    borderWidth: 1,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleBlock: {
    flex: 1,
  },
  subtitle: {
    marginTop: 2,
  },
});
