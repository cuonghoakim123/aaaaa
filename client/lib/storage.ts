import AsyncStorage from "@react-native-async-storage/async-storage";
import type { User, Conversation, Message, Contact, CallLog, AuthState } from "@/types";

const KEYS = {
  AUTH: "@auth_state",
  USER: "@current_user",
  CONVERSATIONS: "@conversations",
  MESSAGES: "@messages",
  CONTACTS: "@contacts",
  CALL_LOGS: "@call_logs",
};

// Auth Storage
export async function saveAuthState(auth: AuthState): Promise<void> {
  await AsyncStorage.setItem(KEYS.AUTH, JSON.stringify(auth));
}

export async function getAuthState(): Promise<AuthState | null> {
  const data = await AsyncStorage.getItem(KEYS.AUTH);
  if (!data) return null;
  return JSON.parse(data);
}

export async function clearAuthState(): Promise<void> {
  await AsyncStorage.removeItem(KEYS.AUTH);
}

// User Storage
export async function saveCurrentUser(user: User): Promise<void> {
  await AsyncStorage.setItem(KEYS.USER, JSON.stringify(user));
}

export async function getCurrentUser(): Promise<User | null> {
  const data = await AsyncStorage.getItem(KEYS.USER);
  if (!data) return null;
  return JSON.parse(data);
}

// Conversations Storage
export async function saveConversations(conversations: Conversation[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.CONVERSATIONS, JSON.stringify(conversations));
}

export async function getConversations(): Promise<Conversation[]> {
  const data = await AsyncStorage.getItem(KEYS.CONVERSATIONS);
  if (!data) return [];
  return JSON.parse(data);
}

export async function saveConversation(conversation: Conversation): Promise<void> {
  const conversations = await getConversations();
  const index = conversations.findIndex(c => c.id === conversation.id);
  if (index >= 0) {
    conversations[index] = conversation;
  } else {
    conversations.unshift(conversation);
  }
  await saveConversations(conversations);
}

// Messages Storage
export async function saveMessages(conversationId: string, messages: Message[]): Promise<void> {
  const allMessages = await getAllMessages();
  allMessages[conversationId] = messages;
  await AsyncStorage.setItem(KEYS.MESSAGES, JSON.stringify(allMessages));
}

export async function getAllMessages(): Promise<Record<string, Message[]>> {
  const data = await AsyncStorage.getItem(KEYS.MESSAGES);
  if (!data) return {};
  return JSON.parse(data);
}

export async function getMessages(conversationId: string): Promise<Message[]> {
  const allMessages = await getAllMessages();
  return allMessages[conversationId] || [];
}

export async function addMessage(message: Message): Promise<void> {
  const messages = await getMessages(message.conversationId);
  messages.push(message);
  await saveMessages(message.conversationId, messages);
}

// Contacts Storage
export async function saveContacts(contacts: Contact[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.CONTACTS, JSON.stringify(contacts));
}

export async function getContacts(): Promise<Contact[]> {
  const data = await AsyncStorage.getItem(KEYS.CONTACTS);
  if (!data) return [];
  return JSON.parse(data);
}

export async function addContact(contact: Contact): Promise<void> {
  const contacts = await getContacts();
  contacts.push(contact);
  await saveContacts(contacts);
}

// Call Logs Storage
export async function saveCallLogs(callLogs: CallLog[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.CALL_LOGS, JSON.stringify(callLogs));
}

export async function getCallLogs(): Promise<CallLog[]> {
  const data = await AsyncStorage.getItem(KEYS.CALL_LOGS);
  if (!data) return [];
  return JSON.parse(data);
}

export async function addCallLog(callLog: CallLog): Promise<void> {
  const callLogs = await getCallLogs();
  callLogs.unshift(callLog);
  await saveCallLogs(callLogs);
}

// Clear all data
export async function clearAllData(): Promise<void> {
  await AsyncStorage.multiRemove([
    KEYS.AUTH,
    KEYS.USER,
    KEYS.CONVERSATIONS,
    KEYS.MESSAGES,
    KEYS.CONTACTS,
    KEYS.CALL_LOGS,
  ]);
}

// Generate unique ID
export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2);
}
