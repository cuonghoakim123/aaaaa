import React, { useState, useEffect, useCallback } from "react";
import { View, StyleSheet, FlatList, TextInput, Pressable, Alert, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";

import { ContactItem } from "@/components/ContactItem";
import { EmptyState } from "@/components/EmptyState";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/context/AuthContext";
import { Spacing, BorderRadius } from "@/constants/theme";
import { api } from "@/lib/api";
import type { Contact, User } from "@/types";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

type NewChatScreenNavigationProp = NativeStackNavigationProp<RootStackParamList>;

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

export default function NewChatScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<NewChatScreenNavigationProp>();
  const { theme } = useTheme();
  const { user } = useAuth();

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [filteredContacts, setFilteredContacts] = useState<Contact[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<User[]>([]);

  const loadContacts = useCallback(async () => {
    try {
      const apiContacts = await api.getContacts();
      const contactList = apiContacts.map(mapApiContact);
      setContacts(contactList);
      setFilteredContacts(contactList);
    } catch (error) {
      console.error("Failed to load contacts:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadContacts();
  }, [loadContacts]);

  useEffect(() => {
    if (searchQuery.trim()) {
      const filtered = contacts.filter(
        (contact) =>
          contact.contactUser.displayName
            .toLowerCase()
            .includes(searchQuery.toLowerCase()) ||
          contact.contactUser.phoneNumber.includes(searchQuery)
      );
      setFilteredContacts(filtered);

      const isPhoneNumber = /^\d{10,}$/.test(searchQuery.replace(/\D/g, ""));
      if (isPhoneNumber) {
        searchForUsers(searchQuery);
      } else {
        setSearchResults([]);
      }
    } else {
      setFilteredContacts(contacts);
      setSearchResults([]);
    }
  }, [searchQuery, contacts]);

  const searchForUsers = async (phone: string) => {
    setIsSearching(true);
    try {
      const results = await api.searchUsers(phone);
      const existingContactIds = contacts.map((c) => c.contactUserId);
      const newUsers = results.filter((u: any) => !existingContactIds.includes(u.id));
      setSearchResults(
        newUsers.map((u: any) => ({
          id: u.id,
          phoneNumber: u.phone,
          displayName: u.name,
          avatar: u.avatar,
          isOnline: false,
          lastSeen: new Date(),
          createdAt: new Date(),
        }))
      );
    } catch (error) {
      console.error("Failed to search users:", error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleContactPress = async (contact: Contact) => {
    if (!user) return;

    try {
      const conversation = await api.startDirectConversation(contact.contactUserId);

      navigation.replace("Chat", {
        conversationId: conversation.id,
        participantName: contact.contactUser.displayName,
        participantId: contact.contactUserId,
      });
    } catch (error) {
      console.error("Failed to start conversation:", error);
    }
  };

  const handleAddAndChat = async (newUser: User) => {
    if (!user) return;

    try {
      await api.addContact(newUser.phoneNumber);
      
      const conversation = await api.startDirectConversation(newUser.id);

      navigation.replace("Chat", {
        conversationId: conversation.id,
        participantName: newUser.displayName,
        participantId: newUser.id,
      });
    } catch (error: any) {
      console.error("Failed to add contact:", error);
      Alert.alert("Error", error.message || "Failed to add contact");
    }
  };

  const renderItem = ({ item, index }: { item: Contact; index: number }) => (
    <Animated.View entering={FadeInDown.duration(300).delay(index * 50)}>
      <ContactItem contact={item} onPress={() => handleContactPress(item)} />
    </Animated.View>
  );

  const renderSearchResult = ({ item, index }: { item: User; index: number }) => (
    <Animated.View entering={FadeInDown.duration(300).delay(index * 50)}>
      <Pressable
        style={[styles.searchResultItem, { backgroundColor: theme.backgroundElevated }]}
        onPress={() => handleAddAndChat(item)}
      >
        <View style={[styles.avatarPlaceholder, { backgroundColor: theme.primary }]}>
          <ThemedText style={styles.avatarText}>
            {item.displayName.charAt(0).toUpperCase()}
          </ThemedText>
        </View>
        <View style={styles.searchResultInfo}>
          <ThemedText type="default" style={{ fontWeight: "600" }}>
            {item.displayName}
          </ThemedText>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            {item.phoneNumber}
          </ThemedText>
        </View>
        <Feather name="user-plus" size={20} color={theme.primary} />
      </Pressable>
    </Animated.View>
  );

  const renderEmpty = () => (
    <EmptyState
      image={require("../../assets/images/empty-contacts.png")}
      title="No contacts found"
      description={
        searchQuery ? "Try searching by phone number to find new users" : "Add contacts to start chatting"
      }
    />
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <View
        style={[
          styles.searchContainer,
          {
            paddingTop: headerHeight + Spacing.md,
            backgroundColor: theme.backgroundRoot,
          },
        ]}
      >
        <View
          style={[
            styles.searchInputContainer,
            {
              backgroundColor: theme.inputBackground,
              borderColor: theme.border,
            },
          ]}
        >
          <Feather name="search" size={20} color={theme.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Search contacts or enter phone number..."
            placeholderTextColor={theme.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            keyboardType="default"
            testID="input-search"
          />
          {isSearching ? (
            <ActivityIndicator size="small" color={theme.primary} />
          ) : null}
        </View>
      </View>

      {searchResults.length > 0 ? (
        <View style={styles.sectionContainer}>
          <ThemedText type="small" style={[styles.sectionTitle, { color: theme.textSecondary }]}>
            Found Users
          </ThemedText>
          <FlatList
            data={searchResults}
            keyExtractor={(item) => item.id}
            renderItem={renderSearchResult}
            contentContainerStyle={styles.searchResultsList}
            showsVerticalScrollIndicator={false}
          />
        </View>
      ) : null}

      <View style={styles.sectionContainer}>
        {contacts.length > 0 ? (
          <ThemedText type="small" style={[styles.sectionTitle, { color: theme.textSecondary }]}>
            Your Contacts
          </ThemedText>
        ) : null}
        <FlatList
          data={filteredContacts}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={[
            styles.listContent,
            {
              paddingBottom: insets.bottom + Spacing["2xl"],
            },
            filteredContacts.length === 0 && styles.emptyContainer,
          ]}
          ListEmptyComponent={isLoading ? null : renderEmpty}
          showsVerticalScrollIndicator={false}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  searchInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    height: Spacing.inputHeight,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    marginLeft: Spacing.sm,
    fontSize: 16,
  },
  sectionContainer: {
    flex: 1,
  },
  sectionTitle: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    fontWeight: "600",
  },
  searchResultsList: {
    paddingHorizontal: Spacing.sm,
  },
  searchResultItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    marginHorizontal: Spacing.sm,
    marginBottom: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  avatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "600",
  },
  searchResultInfo: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  listContent: {
    paddingHorizontal: Spacing.sm,
  },
  emptyContainer: {
    flexGrow: 1,
  },
});
