import React, { useState, useCallback } from "react";
import { View, StyleSheet, SectionList, RefreshControl } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import Animated, { FadeInDown } from "react-native-reanimated";

import { ContactItem } from "@/components/ContactItem";
import { EmptyState } from "@/components/EmptyState";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/context/AuthContext";
import { Spacing } from "@/constants/theme";
import { api } from "@/lib/api";
import type { Contact, User } from "@/types";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

type ContactsScreenNavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface ContactSection {
  title: string;
  data: Contact[];
}

interface ApiContact {
  id: string;
  userId: string;
  contactUserId: string;
  nickname: string | null;
  createdAt: string;
  contactUser: {
    id: string;
    phone: string;
    name: string;
    avatar: string | null;
    isOnline: boolean;
    lastSeen: string;
  };
}

function mapApiContact(apiContact: ApiContact): Contact {
  const contactUser: User = {
    id: apiContact.contactUser.id,
    phoneNumber: apiContact.contactUser.phone,
    displayName: apiContact.contactUser.name,
    avatar: apiContact.contactUser.avatar,
    isOnline: apiContact.contactUser.isOnline,
    lastSeen: new Date(apiContact.contactUser.lastSeen),
    createdAt: new Date(),
  };

  return {
    id: apiContact.id,
    userId: apiContact.userId,
    contactUserId: apiContact.contactUserId,
    nickname: apiContact.nickname || undefined,
    contactUser,
    createdAt: new Date(apiContact.createdAt),
  };
}

export default function ContactsScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const navigation = useNavigation<ContactsScreenNavigationProp>();
  const { theme } = useTheme();
  const { user } = useAuth();

  const [sections, setSections] = useState<ContactSection[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const organizeContacts = (contacts: Contact[]): ContactSection[] => {
    const grouped: Record<string, Contact[]> = {};

    contacts.forEach((contact) => {
      const firstLetter = contact.contactUser.displayName
        .charAt(0)
        .toUpperCase();
      if (!grouped[firstLetter]) {
        grouped[firstLetter] = [];
      }
      grouped[firstLetter].push(contact);
    });

    return Object.keys(grouped)
      .sort()
      .map((letter) => ({
        title: letter,
        data: grouped[letter].sort((a, b) =>
          a.contactUser.displayName.localeCompare(b.contactUser.displayName)
        ),
      }));
  };

  const loadContacts = useCallback(async () => {
    try {
      const apiContacts = await api.getContacts();
      const contacts = apiContacts.map(mapApiContact);
      setSections(organizeContacts(contacts));
    } catch (error) {
      console.error("Failed to load contacts:", error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadContacts();
    }, [loadContacts])
  );

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadContacts();
  };

  const handleContactPress = async (contact: Contact) => {
    if (!user) return;

    try {
      const conversation = await api.startDirectConversation(contact.contactUserId);

      navigation.navigate("Chat", {
        conversationId: conversation.id,
        participantName: contact.contactUser.displayName,
        participantId: contact.contactUserId,
      });
    } catch (error) {
      console.error("Failed to start conversation:", error);
    }
  };

  const renderItem = ({ item, index }: { item: Contact; index: number }) => (
    <Animated.View entering={FadeInDown.duration(300).delay(index * 30)}>
      <ContactItem contact={item} onPress={() => handleContactPress(item)} />
    </Animated.View>
  );

  const renderSectionHeader = ({ section }: { section: ContactSection }) => (
    <View
      style={[
        styles.sectionHeader,
        { backgroundColor: theme.backgroundRoot },
      ]}
    >
      <ThemedText type="small" style={[styles.sectionTitle, { color: theme.textSecondary }]}>
        {section.title}
      </ThemedText>
    </View>
  );

  const renderEmpty = () => (
    <EmptyState
      image={require("../../assets/images/empty-contacts.png")}
      title="No contacts yet"
      description="Add contacts by searching their phone number"
    />
  );

  const totalContacts = sections.reduce((acc, s) => acc + s.data.length, 0);

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        renderSectionHeader={renderSectionHeader}
        contentContainerStyle={[
          styles.listContent,
          {
            paddingTop: headerHeight + Spacing.md,
            paddingBottom: tabBarHeight + Spacing["2xl"],
          },
          totalContacts === 0 && styles.emptyContainer,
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
        stickySectionHeadersEnabled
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
  sectionHeader: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  sectionTitle: {
    fontWeight: "600",
  },
});
