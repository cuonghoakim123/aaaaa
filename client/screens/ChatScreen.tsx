import React, { useState, useEffect, useCallback, useRef } from "react";
import { View, StyleSheet, FlatList, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { RouteProp } from "@react-navigation/native";
import * as Haptics from "expo-haptics";

import { MessageBubble } from "@/components/MessageBubble";
import { ChatInput } from "@/components/ChatInput";
import { EmptyState } from "@/components/EmptyState";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/context/AuthContext";
import { Spacing } from "@/constants/theme";
import { api } from "@/lib/api";
import type { Message } from "@/types";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

type ChatScreenProps = {
  route: RouteProp<RootStackParamList, "Chat">;
};

interface ApiMessage {
  id: string;
  conversationId: string;
  senderId: string;
  content: string | null;
  type: string;
  fileUrl: string | null;
  fileName: string | null;
  isEncrypted: boolean;
  createdAt: string;
  readAt: string | null;
  sender: {
    id: string;
    name: string;
    avatar: string | null;
  };
}

function mapApiMessage(apiMsg: ApiMessage): Message {
  return {
    id: apiMsg.id,
    conversationId: apiMsg.conversationId,
    senderId: apiMsg.senderId,
    content: apiMsg.content || "",
    contentType: apiMsg.type as any,
    fileUrl: apiMsg.fileUrl || undefined,
    fileName: apiMsg.fileName || undefined,
    isEncrypted: apiMsg.isEncrypted,
    isRead: !!apiMsg.readAt,
    createdAt: new Date(apiMsg.createdAt),
  };
}

export default function ChatScreen({ route }: ChatScreenProps) {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const { user } = useAuth();
  const { conversationId, participantId } = route.params;
  const pollingRef = useRef<NodeJS.Timeout | null>(null);

  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadMessages = useCallback(async () => {
    try {
      const apiMessages = await api.getMessages(conversationId);
      const msgs = apiMessages.map(mapApiMessage);
      setMessages(msgs);
      
      await api.markAsRead(conversationId);
    } catch (error) {
      console.error("Failed to load messages:", error);
    } finally {
      setIsLoading(false);
    }
  }, [conversationId]);

  useEffect(() => {
    loadMessages();

    pollingRef.current = setInterval(() => {
      loadMessages();
    }, 3000);

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }
    };
  }, [loadMessages]);

  const handleSendMessage = async (text: string) => {
    if (!user) return;

    try {
      const newMessage = await api.sendMessage(conversationId, {
        content: text,
        type: "text",
      });

      const mappedMessage = mapApiMessage(newMessage);
      setMessages((prev) => [...prev, mappedMessage]);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (error) {
      console.error("Failed to send message:", error);
    }
  };

  const renderMessage = ({ item }: { item: Message }) => (
    <MessageBubble message={item} isFromMe={item.senderId === user?.id} />
  );

  const renderEmpty = () => (
    <View style={styles.emptyWrapper}>
      <EmptyState
        image={require("../../assets/images/empty-chats.png")}
        title="No messages yet"
        description="Start the conversation by sending a message"
      />
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      behavior="padding"
      keyboardVerticalOffset={0}
    >
      <FlatList
        data={messages.length > 0 ? messages.toReversed() : messages}
        keyExtractor={(item) => item.id}
        renderItem={renderMessage}
        inverted={messages.length > 0}
        contentContainerStyle={[
          styles.listContent,
          {
            paddingTop: Spacing.md,
            paddingBottom: headerHeight + Spacing.md,
          },
          messages.length === 0 && styles.emptyContainer,
        ]}
        ListEmptyComponent={isLoading ? null : renderEmpty}
        showsVerticalScrollIndicator={false}
      />
      <View style={[styles.inputWrapper, { paddingBottom: insets.bottom }]}>
        <ChatInput onSend={handleSendMessage} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {},
  emptyContainer: {
    flexGrow: 1,
  },
  emptyWrapper: {
    transform: [{ scaleY: -1 }],
  },
  inputWrapper: {},
});
