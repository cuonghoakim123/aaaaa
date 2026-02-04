import React from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { Avatar } from "@/components/Avatar";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { CallLog } from "@/types";

interface CallLogItemProps {
  callLog: CallLog;
  currentUserId: string;
  onPress: () => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function CallLogItem({ callLog, currentUserId, onPress }: CallLogItemProps) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);
  const backgroundColor = useSharedValue(0);

  const isOutgoing = callLog.callerId === currentUserId;
  const otherUser = isOutgoing ? callLog.receiver : callLog.caller;

  const getStatusIcon = () => {
    if (callLog.status === "missed") {
      return { name: "phone-missed" as const, color: theme.destructive };
    }
    if (callLog.status === "incoming") {
      return { name: "phone-incoming" as const, color: theme.success };
    }
    return { name: "phone-outgoing" as const, color: theme.primaryLight };
  };

  const formatDuration = (seconds: number) => {
    if (seconds === 0) return "Missed";
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const formatDate = (date: Date) => {
    const now = new Date();
    const callDate = new Date(date);
    const diffDays = Math.floor(
      (now.getTime() - callDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (diffDays === 0) {
      return callDate.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
    } else if (diffDays === 1) {
      return "Yesterday";
    } else if (diffDays < 7) {
      return callDate.toLocaleDateString([], { weekday: "short" });
    }
    return callDate.toLocaleDateString([], {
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

  const statusIcon = getStatusIcon();

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[styles.container, animatedStyle]}
      testID={`call-log-${callLog.id}`}
    >
      <Avatar
        source={otherUser.avatar ? { uri: otherUser.avatar } : null}
        size="medium"
      />

      <View style={styles.content}>
        <View style={styles.header}>
          <ThemedText type="body" style={styles.name} numberOfLines={1}>
            {otherUser.displayName}
          </ThemedText>
          <ThemedText
            type="small"
            style={[styles.time, { color: theme.textSecondary }]}
          >
            {formatDate(callLog.createdAt)}
          </ThemedText>
        </View>

        <View style={styles.footer}>
          <View style={styles.statusRow}>
            <Feather
              name={statusIcon.name}
              size={14}
              color={statusIcon.color}
            />
            <ThemedText
              type="small"
              style={[
                styles.status,
                {
                  color:
                    callLog.status === "missed"
                      ? theme.destructive
                      : theme.textSecondary,
                },
              ]}
            >
              {callLog.callType === "voice" ? "Voice call" : "Video call"} •{" "}
              {formatDuration(callLog.duration)}
            </ThemedText>
          </View>
          <Pressable
            style={[styles.callButton, { backgroundColor: theme.success }]}
            onPress={onPress}
          >
            <Feather name="phone" size={16} color="#FFFFFF" />
          </Pressable>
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
  name: {
    fontWeight: "600",
    flex: 1,
    marginRight: Spacing.sm,
  },
  time: {},
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  status: {
    marginLeft: Spacing.xs,
  },
  callButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
});
