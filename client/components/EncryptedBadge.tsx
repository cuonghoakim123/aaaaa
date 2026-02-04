import React, { useEffect } from "react";
import { View, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
} from "react-native-reanimated";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing } from "@/constants/theme";

interface EncryptedBadgeProps {
  size?: "small" | "medium" | "large";
  showText?: boolean;
  animate?: boolean;
}

export function EncryptedBadge({ 
  size = "small", 
  showText = false,
  animate = true 
}: EncryptedBadgeProps) {
  const { theme } = useTheme();
  const opacity = useSharedValue(1);

  const sizeMap = {
    small: 12,
    medium: 16,
    large: 20,
  };

  const iconSize = sizeMap[size];

  useEffect(() => {
    if (animate) {
      opacity.value = withRepeat(
        withSequence(
          withDelay(2000, withTiming(0.5, { duration: 500 })),
          withTiming(1, { duration: 500 })
        ),
        -1,
        false
      );
    }
  }, [animate]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.iconContainer, animatedStyle]}>
        <Feather name="lock" size={iconSize} color={theme.success} />
      </Animated.View>
      {showText ? (
        <ThemedText
          type="small"
          style={[styles.text, { color: theme.success }]}
        >
          End-to-end encrypted
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconContainer: {},
  text: {
    marginLeft: Spacing.xs,
  },
});
