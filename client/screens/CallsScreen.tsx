import React, { useState, useEffect, useCallback } from "react";
import { View, StyleSheet, FlatList, RefreshControl } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import Animated, { FadeInDown } from "react-native-reanimated";

import { CallLogItem } from "@/components/CallLogItem";
import { EmptyState } from "@/components/EmptyState";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/context/AuthContext";
import { Spacing } from "@/constants/theme";
import { getCallLogs, saveCallLogs } from "@/lib/storage";
import { generateSampleUsers, generateSampleCallLogs } from "@/lib/mockData";
import type { CallLog } from "@/types";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

type CallsScreenNavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function CallsScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const navigation = useNavigation<CallsScreenNavigationProp>();
  const { theme } = useTheme();
  const { user } = useAuth();

  const [callLogs, setCallLogs] = useState<CallLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadCallLogs = useCallback(async () => {
    try {
      let logs = await getCallLogs();
      if (logs.length === 0 && user) {
        const sampleUsers = generateSampleUsers(6);
        logs = generateSampleCallLogs(sampleUsers, user);
        await saveCallLogs(logs);
      }
      // Sort by date descending
      logs.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setCallLogs(logs);
    } catch (error) {
      console.error("Failed to load call logs:", error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    loadCallLogs();
  }, [loadCallLogs]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadCallLogs();
  };

  const handleCallPress = (callLog: CallLog) => {
    const otherUser =
      callLog.callerId === user?.id ? callLog.receiver : callLog.caller;
    navigation.navigate("VoiceCall", {
      contactId: otherUser.id,
      contactName: otherUser.displayName,
      isIncoming: false,
    });
  };

  const renderItem = ({ item, index }: { item: CallLog; index: number }) => (
    <Animated.View entering={FadeInDown.duration(300).delay(index * 50)}>
      <CallLogItem
        callLog={item}
        currentUserId={user?.id || ""}
        onPress={() => handleCallPress(item)}
      />
    </Animated.View>
  );

  const renderEmpty = () => (
    <EmptyState
      image={require("../../assets/images/empty-calls.png")}
      title="No call history"
      description="Your calls will appear here"
    />
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <FlatList
        data={callLogs}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={[
          styles.listContent,
          {
            paddingTop: headerHeight + Spacing.md,
            paddingBottom: tabBarHeight + Spacing["2xl"],
          },
          callLogs.length === 0 && styles.emptyContainer,
        ]}
        ListEmptyComponent={isLoading ? null : renderEmpty}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={theme.primary}
            progressViewOffset={headerHeight}
          />
        }
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: Spacing.sm,
  },
  emptyContainer: {
    flexGrow: 1,
  },
});
