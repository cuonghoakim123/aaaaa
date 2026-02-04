import React, { useState, useEffect, useCallback } from "react";
import { FlatList, RefreshControl, View, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import Animated, { FadeInDown } from "react-native-reanimated";

import { ConversationItem } from "@/components/ConversationItem";
import { EmptyState } from "@/components/EmptyState";
import { FloatingActionButton } from "@/components/FloatingActionButton";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/context/AuthContext";
import { Spacing } from "@/constants/theme";
import { api } from "@/lib/api";
import type { Conversation, User } from "@/types";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

type ChatsScreenNavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface ApiConversation {
  id: string;
  type: string;
  participants: Array<{
    id: string;
    phone: string;
    name: string;
    avatar: string | null;
    isOnline: boolean;
    lastSeen: string;
  }>;
  lastMessage?: {
    id: string;
    content: string;
    type: string;
    createdAt: string;
    senderId: string;
  };
  unreadCount: number;
  updatedAt: string;
}

function mapApiConversation(apiConv: ApiConversation, userId: string): Conversation {
  const participants: User[] = apiConv.participants.map((p) => ({
    id: p.id,
    phoneNumber: p.phone,
    displayName: p.name,
    avatar: p.avatar,
    isOnline: p.isOnline,
    lastSeen: new Date(p.lastSeen),
    createdAt: new Date(),
  }));

  return {
    id: apiConv.id,
    participantIds: apiConv.participants.map((p) => p.id),
    participants,
    lastMessage: apiConv.lastMessage
      ? {
          id: apiConv.lastMessage.id,
          conversationId: apiConv.id,
          senderId: apiConv.lastMessage.senderId,
          content: apiConv.lastMessage.content,
          contentType: apiConv.lastMessage.type as any,
          isEncrypted: true,
          isRead: false,
          createdAt: new Date(apiConv.lastMessage.createdAt),
        }
      : undefined,
    unreadCount: apiConv.unreadCount,
    isEncrypted: true,
    createdAt: new Date(apiConv.updatedAt),
    updatedAt: new Date(apiConv.updatedAt),
  };
}

export default function ChatsScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const navigation = useNavigation<ChatsScreenNavigationProp>();
  const { theme } = useTheme();
  const { user } = useAuth();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadConversations = useCallback(async () => {
    try {
      const apiConvos = await api.getConversations();
      const convos = apiConvos.map((c) => mapApiConversation(c, user?.id || ""));
      setConversations(convos);
    } catch (error) {
      console.error("Failed to load conversations:", error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadConversations();
    }, [loadConversations])
  );

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadConversations();
  };

  const handleConversationPress = (conversation: Conversation) => {
    const otherParticipant = conversation.participants.find(
      (p) => p.id !== user?.id
    );
    navigation.navigate("Chat", {
      conversationId: conversation.id,
      participantName: otherParticipant?.displayName || "Chat",
      participantId: otherParticipant?.id || "",
    });
  };

  const handleNewChat = () => {
    navigation.navigate("NewChat");
  };

  const renderItem = ({ item, index }: { item: Conversation; index: number }) => (
    <Animated.View entering={FadeInDown.duration(300).delay(index * 50)}>
      <ConversationItem
        conversation={item}
        currentUserId={user?.id || ""}
        onPress={() => handleConversationPress(item)}
      />
    </Animated.View>
  );

  const renderEmpty = () => (
    <EmptyState
      image={require("../../assets/images/empty-chats.png")}
      title="No conversations yet"
      description="Start a new chat by tapping the button below"
    />
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <FlatList
        data={conversations}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={[
          styles.listContent,
          {
            paddingTop: headerHeight + Spacing.md,
            paddingBottom: tabBarHeight + Spacing["6xl"],
          },
          conversations.length === 0 && styles.emptyContainer,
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
      <FloatingActionButton
        icon="edit-3"
        onPress={handleNewChat}
        bottom={tabBarHeight + Spacing["2xl"]}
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
