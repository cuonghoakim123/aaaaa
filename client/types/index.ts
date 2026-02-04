export interface User {
  id: string;
  phoneNumber: string;
  displayName: string;
  avatar: string | null;
  publicKey: string;
  isOnline: boolean;
  lastSeen: Date;
  createdAt: Date;
}

export interface Contact {
  id: string;
  userId: string;
  contactUserId: string;
  contactUser: User;
  nickname?: string;
  createdAt: Date;
}

export interface Conversation {
  id: string;
  participantIds: string[];
  participants: User[];
  lastMessage?: Message;
  unreadCount: number;
  isEncrypted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  contentType: "text" | "image" | "file" | "emoji";
  isEncrypted: boolean;
  isRead: boolean;
  createdAt: Date;
}

export interface CallLog {
  id: string;
  callerId: string;
  receiverId: string;
  caller: User;
  receiver: User;
  callType: "voice" | "video";
  status: "incoming" | "outgoing" | "missed";
  duration: number; // seconds
  isEncrypted: boolean;
  createdAt: Date;
}

export interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
  accessToken: string | null;
}
