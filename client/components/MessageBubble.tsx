import React from "react";
import { View, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { Message } from "@/types";

interface MessageBubbleProps {
  message: Message;
  isFromMe: boolean;
}

export function MessageBubble({ message, isFromMe }: MessageBubbleProps) {
  const { theme } = useTheme();

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <View
      style={[
        styles.container,
        isFromMe ? styles.containerRight : styles.containerLeft,
      ]}
    >
      <View
        style={[
          styles.bubble,
          isFromMe
            ? [styles.bubbleRight, { backgroundColor: theme.senderBubble }]
            : [styles.bubbleLeft, { backgroundColor: theme.receiverBubble }],
        ]}
      >
        <ThemedText
          type="body"
          style={[
            styles.content,
            { color: isFromMe ? "#FFFFFF" : theme.text },
          ]}
        >
          {message.content}
        </ThemedText>
        <View style={styles.footer}>
          {message.isEncrypted ? (
            <Feather
              name="lock"
              size={10}
              color={isFromMe ? "rgba(255,255,255,0.6)" : theme.success}
              style={styles.lockIcon}
            />
          ) : null}
          <ThemedText
            type="small"
            style={[
              styles.time,
              {
                color: isFromMe
                  ? "rgba(255,255,255,0.7)"
                  : theme.textSecondary,
              },
            ]}
          >
            {formatTime(message.createdAt)}
          </ThemedText>
          {isFromMe ? (
            <Feather
              name={message.isRead ? "check-circle" : "check"}
              size={12}
              color={
                message.isRead
                  ? "rgba(255,255,255,0.9)"
                  : "rgba(255,255,255,0.6)"
              }
              style={styles.checkIcon}
            />
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: Spacing.xs,
    paddingHorizontal: Spacing.lg,
  },
  containerLeft: {
    alignItems: "flex-start",
  },
  containerRight: {
    alignItems: "flex-end",
  },
  bubble: {
    maxWidth: "80%",
    padding: Spacing.md,
  },
  bubbleLeft: {
    borderTopLeftRadius: BorderRadius.xs,
    borderTopRightRadius: BorderRadius.md,
    borderBottomRightRadius: BorderRadius.md,
    borderBottomLeftRadius: BorderRadius.md,
  },
  bubbleRight: {
    borderTopLeftRadius: BorderRadius.md,
    borderTopRightRadius: BorderRadius.xs,
    borderBottomRightRadius: BorderRadius.md,
    borderBottomLeftRadius: BorderRadius.md,
  },
  content: {
    marginBottom: Spacing.xs,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  lockIcon: {
    marginRight: Spacing.xs,
  },
  time: {
    fontSize: 11,
  },
  checkIcon: {
    marginLeft: Spacing.xs,
  },
});
