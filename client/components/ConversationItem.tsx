import React from "react";
import { View, StyleSheet, Pressable } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { Avatar } from "@/components/Avatar";
import { EncryptedBadge } from "@/components/EncryptedBadge";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { Conversation } from "@/types";

interface ConversationItemProps {
  conversation: Conversation;
  currentUserId: string;
  onPress: () => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function ConversationItem({
  conversation,
  currentUserId,
  onPress,
}: ConversationItemProps) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);
  const backgroundColor = useSharedValue(0);

  const otherParticipant = conversation.participants.find(
    (p) => p.id !== currentUserId
  );

  const formatTime = (date: Date) => {
    const now = new Date();
    const messageDate = new Date(date);
    const diffDays = Math.floor(
      (now.getTime() - messageDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (diffDays === 0) {
      return messageDate.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
    } else if (diffDays === 1) {
      return "Yesterday";
    } else if (diffDays < 7) {
      return messageDate.toLocaleDateString([], { weekday: "short" });
    }
    return messageDate.toLocaleDateString([], {
      month: "short",
      day: "numeric",
    });
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    backgroundColor:
      backgroundColor.value === 1
        ? theme.backgroundSecondary
        : "transparent",
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.98, { damping: 15, stiffness: 150 });
    backgroundColor.value = 1;
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 150 });
    backgroundColor.value = 0;
  };

  const lastMessagePreview = conversation.lastMessage
    ? conversation.lastMessage.senderId === currentUserId
      ? `You: ${conversation.lastMessage.content}`
      : conversation.lastMessage.content
    : "Start a conversation";

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[styles.container, animatedStyle]}
      testID={`conversation-${conversation.id}`}
    >
      <Avatar
        source={otherParticipant?.avatar ? { uri: otherParticipant.avatar } : null}
        size="medium"
        isOnline={otherParticipant?.isOnline}
        showOnlineStatus
      />

      <View style={styles.content}>
        <View style={styles.header}>
          <View style={styles.nameRow}>
            <ThemedText type="body" style={styles.name} numberOfLines={1}>
              {otherParticipant?.displayName || "Unknown"}
            </ThemedText>
            {conversation.isEncrypted ? (
              <EncryptedBadge size="small" animate={false} />
            ) : null}
          </View>
          <ThemedText
            type="small"
            style={[styles.time, { color: theme.textSecondary }]}
          >
            {conversation.lastMessage
              ? formatTime(conversation.lastMessage.createdAt)
              : ""}
          </ThemedText>
        </View>

        <View style={styles.footer}>
          <ThemedText
            type="small"
            style={[styles.preview, { color: theme.textSecondary }]}
            numberOfLines={1}
          >
            {lastMessagePreview}
          </ThemedText>
          {conversation.unreadCount > 0 ? (
            <View
              style={[styles.badge, { backgroundColor: theme.primary }]}
            >
              <ThemedText
                type="small"
                style={[styles.badgeText, { color: "#FFFFFF" }]}
              >
                {conversation.unreadCount > 99 ? "99+" : conversation.unreadCount}
              </ThemedText>
            </View>
          ) : null}
        </View>
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  content: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.xs,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: Spacing.sm,
  },
  name: {
    fontWeight: "600",
    marginRight: Spacing.xs,
  },
  time: {},
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  preview: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.xs,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "600",
  },
});
