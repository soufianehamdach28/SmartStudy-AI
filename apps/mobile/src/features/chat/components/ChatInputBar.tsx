import React, { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme } from '../../../shared/theme';

export interface ChatInputBarProps {
  onSend: (text: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

export function ChatInputBar({
  onSend,
  disabled = false,
  placeholder = 'Ask a question about this course...',
}: ChatInputBarProps) {
  const { theme } = useTheme();
  const { colors } = theme;
  const [text, setText] = useState('');

  const canSend = text.trim().length > 0 && !disabled;
  const sendBtnBg = canSend ? colors.primary : colors.borderStrong;

  const handleSend = () => {
    if (!canSend) return;
    const content = text.trim();
    setText('');
    onSend(content);
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
      ]}
    >
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: colors.surfaceSecondary,
            color: colors.textPrimary,
          },
        ]}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        value={text}
        onChangeText={setText}
        multiline
        maxLength={2000}
        editable={!disabled}
        testID="chat-input"
      />

      <TouchableOpacity
        style={[styles.sendButton, { backgroundColor: sendBtnBg }]}
        onPress={handleSend}
        disabled={!canSend}
        accessibilityRole="button"
        accessibilityLabel="Send message"
        testID="send-message-button"
      >
        {disabled ? (
          <ActivityIndicator size="small" color={colors.textOnPrimary} />
        ) : (
          <Text
            style={[styles.sendButtonText, { color: colors.textOnPrimary }]}
          >
            ➤
          </Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 110,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    fontSize: 15,
    marginRight: 8,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 2,
  },
});
