import React from 'react';
import {
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { Citation, Message } from '@smartstudy/shared';
import { MarkdownView } from '../../../shared/components/MarkdownView';
import { useTheme } from '../../../shared/theme';
import { CitationPill } from './CitationPill';

export interface MessageBubbleProps {
  message: Message;
  onCitationPress?: (citation: Citation) => void;
}

function formatTime(isoString: string): string {
  try {
    const date = new Date(isoString);
    return date.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function MessageBubble({
  message,
  onCitationPress,
}: MessageBubbleProps) {
  const { theme } = useTheme();
  const { colors, radii } = theme;

  const isUser = message.role === 'USER';
  const hasCitations = !isUser && message.citations && message.citations.length > 0;

  const bubbleBg = isUser ? colors.primary : colors.surface;
  const bubbleBorderColor = isUser ? colors.primary : colors.border;
  const timestampColor = isUser ? colors.textOnPrimary : colors.textMuted;

  return (
    <View
      style={[
        styles.container,
        isUser ? styles.userContainer : styles.assistantContainer,
      ]}
      testID={`message-bubble-${message.id}`}
    >
      {!isUser && (
        <View style={styles.assistantHeader}>
          <Text style={[styles.assistantBadge, { color: colors.textSecondary }]}>
            🤖 AI Tutor
          </Text>
        </View>
      )}

      <View
        style={[
          styles.bubble,
          {
            backgroundColor: bubbleBg,
            borderColor: bubbleBorderColor,
            borderRadius: radii.lg,
          },
          isUser ? styles.userBubble : styles.assistantBubble,
        ]}
      >
        {isUser ? (
          <Text style={[styles.userText, { color: colors.textOnPrimary }]}>
            {message.content}
          </Text>
        ) : (
          <MarkdownView content={message.content} />
        )}

        {hasCitations && (
          <View
            style={[
              styles.citationsContainer,
              { borderTopColor: colors.border },
            ]}
          >
            <Text style={[styles.citationsLabel, { color: colors.textMuted }]}>
              Sources:
            </Text>
            <View style={styles.pillsRow}>
              {message.citations.map((citation, idx) => (
                <CitationPill
                  key={`${citation.chunkId}-${idx}`}
                  citation={citation}
                  onPress={onCitationPress}
                />
              ))}
            </View>
          </View>
        )}

        <Text
          style={[
            styles.timestamp,
            { color: timestampColor },
            isUser && styles.userTimestamp,
          ]}
        >
          {formatTime(message.createdAt)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 6,
    paddingHorizontal: 16,
    maxWidth: '88%',
  },
  userContainer: {
    alignSelf: 'flex-end',
  },
  assistantContainer: {
    alignSelf: 'flex-start',
  },
  assistantHeader: {
    marginBottom: 4,
    flexDirection: 'row',
    alignItems: 'center',
  },
  assistantBadge: {
    fontSize: 12,
    fontWeight: '600',
  },
  bubble: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  userBubble: {
    borderBottomRightRadius: 4,
  },
  assistantBubble: {
    borderWidth: 1,
    borderBottomLeftRadius: 4,
  },
  userText: {
    fontSize: 15,
    lineHeight: 22,
  },
  citationsContainer: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  citationsLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  timestamp: {
    fontSize: 10,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  userTimestamp: {
    opacity: 0.78,
  },
});
