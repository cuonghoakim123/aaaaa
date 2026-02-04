import React, { useState } from "react";
import { View, StyleSheet, Pressable, Switch, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";

import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { Avatar } from "@/components/Avatar";
import { Card } from "@/components/Card";
import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/context/AuthContext";
import { Spacing, BorderRadius } from "@/constants/theme";

interface SettingItemProps {
  icon: keyof typeof Feather.glyphMap;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  rightElement?: React.ReactNode;
  isDestructive?: boolean;
}

function SettingItem({
  icon,
  title,
  subtitle,
  onPress,
  rightElement,
  isDestructive,
}: SettingItemProps) {
  const { theme } = useTheme();

  return (
    <Pressable
      style={[styles.settingItem, { borderBottomColor: theme.border }]}
      onPress={onPress}
    >
      <View
        style={[
          styles.settingIconContainer,
          { backgroundColor: isDestructive ? theme.destructive : theme.primary },
        ]}
      >
        <Feather name={icon} size={18} color="#FFFFFF" />
      </View>
      <View style={styles.settingContent}>
        <ThemedText
          type="body"
          style={[
            styles.settingTitle,
            isDestructive && { color: theme.destructive },
          ]}
        >
          {title}
        </ThemedText>
        {subtitle ? (
          <ThemedText
            type="small"
            style={[styles.settingSubtitle, { color: theme.textSecondary }]}
          >
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {rightElement ? (
        rightElement
      ) : onPress ? (
        <Feather name="chevron-right" size={20} color={theme.textSecondary} />
      ) : null}
    </Pressable>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { user, logout } = useAuth();

  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  const handleToggleNotifications = async (value: boolean) => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setNotificationsEnabled(value);
  };

  const handleLogout = async () => {
    Alert.alert(
      "Log Out",
      "Are you sure you want to log out?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Log Out",
          style: "destructive",
          onPress: async () => {
            await Haptics.notificationAsync(
              Haptics.NotificationFeedbackType.Success
            );
            await logout();
          },
        },
      ]
    );
  };

  return (
    <KeyboardAwareScrollViewCompat
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: headerHeight + Spacing.xl,
          paddingBottom: tabBarHeight + Spacing["2xl"],
        },
      ]}
    >
      <Animated.View
        entering={FadeInDown.duration(400)}
        style={styles.profileSection}
      >
        <Pressable style={styles.avatarContainer}>
          <Avatar source={null} size="xlarge" />
          <View
            style={[
              styles.editAvatarButton,
              { backgroundColor: theme.primary },
            ]}
          >
            <Feather name="camera" size={16} color="#FFFFFF" />
          </View>
        </Pressable>

        <ThemedText type="h3" style={styles.displayName}>
          {user?.displayName || "User"}
        </ThemedText>
        <ThemedText
          type="body"
          style={[styles.phoneNumber, { color: theme.textSecondary }]}
        >
          {user?.phoneNumber || ""}
        </ThemedText>
      </Animated.View>

      <Animated.View
        entering={FadeInDown.duration(400).delay(100)}
        style={styles.section}
      >
        <ThemedText
          type="small"
          style={[styles.sectionTitle, { color: theme.textSecondary }]}
        >
          Settings
        </ThemedText>
        <Card elevation={1} style={styles.card}>
          <SettingItem
            icon="bell"
            title="Notifications"
            subtitle={notificationsEnabled ? "Enabled" : "Disabled"}
            rightElement={
              <Switch
                value={notificationsEnabled}
                onValueChange={handleToggleNotifications}
                trackColor={{
                  false: theme.backgroundSecondary,
                  true: theme.primary,
                }}
                thumbColor="#FFFFFF"
              />
            }
          />
          <SettingItem
            icon="shield"
            title="Privacy"
            subtitle="Manage your privacy settings"
            onPress={() => {}}
          />
          <SettingItem
            icon="key"
            title="Security"
            subtitle="Backup encryption keys"
            onPress={() => {}}
          />
        </Card>
      </Animated.View>

      <Animated.View
        entering={FadeInDown.duration(400).delay(200)}
        style={styles.section}
      >
        <ThemedText
          type="small"
          style={[styles.sectionTitle, { color: theme.textSecondary }]}
        >
          About
        </ThemedText>
        <Card elevation={1} style={styles.card}>
          <SettingItem
            icon="info"
            title="About SecureChat"
            subtitle="Version 1.0.0"
            onPress={() => {}}
          />
          <SettingItem
            icon="help-circle"
            title="Help & Support"
            onPress={() => {}}
          />
        </Card>
      </Animated.View>

      <Animated.View
        entering={FadeInDown.duration(400).delay(300)}
        style={styles.section}
      >
        <Card elevation={1} style={styles.card}>
          <SettingItem
            icon="log-out"
            title="Log Out"
            isDestructive
            onPress={handleLogout}
          />
        </Card>
      </Animated.View>
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.lg,
  },
  profileSection: {
    alignItems: "center",
    marginBottom: Spacing["3xl"],
  },
  avatarContainer: {
    marginBottom: Spacing.lg,
  },
  editAvatarButton: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#FFFFFF",
  },
  displayName: {
    marginBottom: Spacing.xs,
  },
  phoneNumber: {},
  section: {
    marginBottom: Spacing["2xl"],
  },
  sectionTitle: {
    marginBottom: Spacing.sm,
    marginLeft: Spacing.sm,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  card: {
    padding: 0,
    overflow: "hidden",
  },
  settingItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  settingIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  settingContent: {
    flex: 1,
  },
  settingTitle: {
    fontWeight: "500",
  },
  settingSubtitle: {
    marginTop: Spacing.xs / 2,
  },
});
