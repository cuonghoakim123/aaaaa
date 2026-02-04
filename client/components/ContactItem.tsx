import React from "react";
import { View, StyleSheet, Pressable } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { Avatar } from "@/components/Avatar";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { Contact } from "@/types";

interface ContactItemProps {
  contact: Contact;
  onPress: () => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function ContactItem({ contact, onPress }: ContactItemProps) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);
  const backgroundColor = useSharedValue(0);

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

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[styles.container, animatedStyle]}
      testID={`contact-${contact.id}`}
    >
      <Avatar
        source={
          contact.contactUser.avatar
            ? { uri: contact.contactUser.avatar }
            : null
        }
        size="medium"
        isOnline={contact.contactUser.isOnline}
        showOnlineStatus
      />

      <View style={styles.content}>
        <ThemedText type="body" style={styles.name} numberOfLines={1}>
          {contact.nickname || contact.contactUser.displayName}
        </ThemedText>
        <ThemedText
          type="small"
          style={[styles.phone, { color: theme.textSecondary }]}
        >
          {contact.contactUser.phoneNumber}
        </ThemedText>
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
  name: {
    fontWeight: "600",
    marginBottom: Spacing.xs,
  },
  phone: {},
});
