import React from "react";
import { View, StyleSheet, Image, ImageSourcePropType } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";

interface AvatarProps {
  source?: ImageSourcePropType | null;
  size?: "small" | "medium" | "large" | "xlarge";
  isOnline?: boolean;
  showOnlineStatus?: boolean;
}

const defaultAvatars = [
  require("../../assets/images/avatar-default-1.png"),
  require("../../assets/images/avatar-default-2.png"),
  require("../../assets/images/avatar-default-3.png"),
];

export function Avatar({ 
  source, 
  size = "medium", 
  isOnline = false,
  showOnlineStatus = false 
}: AvatarProps) {
  const { theme } = useTheme();

  const sizeMap = {
    small: Spacing.avatarSmall,
    medium: Spacing.avatarMedium,
    large: Spacing.avatarLarge,
    xlarge: Spacing.avatarXLarge,
  };

  const statusSizeMap = {
    small: 10,
    medium: 14,
    large: 18,
    xlarge: 24,
  };

  const avatarSize = sizeMap[size];
  const statusSize = statusSizeMap[size];

  const imageSource = source || defaultAvatars[0];

  return (
    <View style={[styles.container, { width: avatarSize, height: avatarSize }]}>
      {source ? (
        <Image
          source={imageSource}
          style={[
            styles.image,
            { width: avatarSize, height: avatarSize, borderRadius: avatarSize / 2 },
          ]}
        />
      ) : (
        <View
          style={[
            styles.placeholder,
            {
              width: avatarSize,
              height: avatarSize,
              borderRadius: avatarSize / 2,
              backgroundColor: theme.backgroundSecondary,
            },
          ]}
        >
          <Feather 
            name="user" 
            size={avatarSize * 0.5} 
            color={theme.textSecondary} 
          />
        </View>
      )}
      {showOnlineStatus ? (
        <View
          style={[
            styles.statusDot,
            {
              width: statusSize,
              height: statusSize,
              borderRadius: statusSize / 2,
              backgroundColor: isOnline ? theme.success : theme.textSecondary,
              borderColor: theme.backgroundRoot,
              borderWidth: 2,
            },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "relative",
  },
  image: {
    resizeMode: "cover",
  },
  placeholder: {
    alignItems: "center",
    justifyContent: "center",
  },
  statusDot: {
    position: "absolute",
    bottom: 0,
    right: 0,
  },
});
