import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import { HeaderButton } from "@react-navigation/elements";

import MainTabNavigator from "@/navigation/MainTabNavigator";
import AuthStackNavigator from "@/navigation/AuthStackNavigator";
import ChatScreen from "@/screens/ChatScreen";
import NewChatScreen from "@/screens/NewChatScreen";
import VoiceCallScreen from "@/screens/VoiceCallScreen";
import { Avatar } from "@/components/Avatar";
import { EncryptedBadge } from "@/components/EncryptedBadge";
import { ThemedText } from "@/components/ThemedText";
import { LoadingScreen } from "@/components/LoadingScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/hooks/useTheme";
import { Spacing } from "@/constants/theme";

export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  Chat: {
    conversationId: string;
    participantName: string;
    participantId: string;
  };
  NewChat: undefined;
  VoiceCall: {
    contactId: string;
    contactName: string;
    isIncoming: boolean;
  };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootStackNavigator() {
  const screenOptions = useScreenOptions();
  const { isLoading, isAuthenticated } = useAuth();
  const { theme } = useTheme();

  if (isLoading) {
    return <LoadingScreen message="Loading..." />;
  }

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      {isAuthenticated ? (
        <>
          <Stack.Screen
            name="Main"
            component={MainTabNavigator}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Chat"
            component={ChatScreen}
            options={({ route, navigation }) => ({
              headerTitle: () => (
                <Pressable
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                  }}
                >
                  <Avatar source={null} size="small" />
                  <ThemedText
                    type="body"
                    style={{
                      fontWeight: "600",
                      marginLeft: Spacing.sm,
                      marginRight: Spacing.xs,
                    }}
                  >
                    {route.params.participantName}
                  </ThemedText>
                  <EncryptedBadge size="small" animate={false} />
                </Pressable>
              ),
              headerRight: () => (
                <HeaderButton
                  onPress={() =>
                    navigation.navigate("VoiceCall", {
                      contactId: route.params.participantId,
                      contactName: route.params.participantName,
                      isIncoming: false,
                    })
                  }
                >
                  <Feather name="phone" size={20} color={theme.primary} />
                </HeaderButton>
              ),
            })}
          />
          <Stack.Screen
            name="NewChat"
            component={NewChatScreen}
            options={{
              headerTitle: "New Chat",
              presentation: "modal",
            }}
          />
          <Stack.Screen
            name="VoiceCall"
            component={VoiceCallScreen}
            options={{
              headerShown: false,
              presentation: "fullScreenModal",
              animation: "fade",
            }}
          />
        </>
      ) : (
        <Stack.Screen
          name="Auth"
          component={AuthStackNavigator}
          options={{ headerShown: false }}
        />
      )}
    </Stack.Navigator>
  );
}
