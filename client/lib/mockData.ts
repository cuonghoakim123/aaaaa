import type { User, Conversation, Message, Contact, CallLog } from "@/types";
import { generateId } from "./storage";

// Default avatars
const avatars = [
  require("../../assets/images/avatar-default-1.png"),
  require("../../assets/images/avatar-default-2.png"),
  require("../../assets/images/avatar-default-3.png"),
];

export function getRandomAvatar(): any {
  return avatars[Math.floor(Math.random() * avatars.length)];
}

export function createMockUser(overrides?: Partial<User>): User {
  const id = generateId();
  return {
    id,
    phoneNumber: `+84${Math.floor(100000000 + Math.random() * 900000000)}`,
    displayName: `User ${id.substring(0, 4)}`,
    avatar: null,
    publicKey: `pk_${id}`,
    isOnline: Math.random() > 0.5,
    lastSeen: new Date(),
    createdAt: new Date(),
    ...overrides,
  };
}

export function createMockConversation(participants: User[], lastMessage?: Message): Conversation {
  return {
    id: generateId(),
    participantIds: participants.map(p => p.id),
    participants,
    lastMessage,
    unreadCount: Math.floor(Math.random() * 5),
    isEncrypted: true,
    createdAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000),
    updatedAt: new Date(),
  };
}

export function createMockMessage(
  conversationId: string,
  senderId: string,
  content: string,
  createdAt?: Date
): Message {
  return {
    id: generateId(),
    conversationId,
    senderId,
    content,
    contentType: "text",
    isEncrypted: true,
    isRead: Math.random() > 0.3,
    createdAt: createdAt || new Date(),
  };
}

export function createMockContact(userId: string, contactUser: User): Contact {
  return {
    id: generateId(),
    userId,
    contactUserId: contactUser.id,
    contactUser,
    createdAt: new Date(),
  };
}

export function createMockCallLog(
  caller: User,
  receiver: User,
  status: "incoming" | "outgoing" | "missed"
): CallLog {
  return {
    id: generateId(),
    callerId: caller.id,
    receiverId: receiver.id,
    caller,
    receiver,
    callType: "voice",
    status,
    duration: status === "missed" ? 0 : Math.floor(Math.random() * 600),
    isEncrypted: true,
    createdAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000),
  };
}

// Sample data generators
const sampleNames = [
  "Nguyen Van A",
  "Tran Thi B",
  "Le Van C",
  "Pham Thi D",
  "Hoang Van E",
  "Vu Thi F",
  "Dang Van G",
  "Bui Thi H",
];

const sampleMessages = [
  "Xin chao!",
  "Ban khoe khong?",
  "Hen gap lai sau nhe",
  "OK, minh hieu roi",
  "Cam on ban nhieu!",
  "Chuc mot ngay tot lanh!",
  "Minh se goi lai sau",
  "Duoc, khong van de gi",
];

export function generateSampleUsers(count: number = 8): User[] {
  return sampleNames.slice(0, count).map((name, index) => 
    createMockUser({
      displayName: name,
      isOnline: index < 3,
    })
  );
}

export function generateSampleConversations(users: User[], currentUserId: string): Conversation[] {
  return users.slice(0, 5).map((user, index) => {
    const lastMessage = createMockMessage(
      generateId(),
      Math.random() > 0.5 ? currentUserId : user.id,
      sampleMessages[index % sampleMessages.length],
      new Date(Date.now() - index * 3600000)
    );
    return createMockConversation([user], lastMessage);
  });
}

export function generateSampleMessages(
  conversationId: string,
  currentUserId: string,
  otherUserId: string,
  count: number = 20
): Message[] {
  const messages: Message[] = [];
  const now = Date.now();
  
  for (let i = 0; i < count; i++) {
    const isFromMe = Math.random() > 0.4;
    messages.push(
      createMockMessage(
        conversationId,
        isFromMe ? currentUserId : otherUserId,
        sampleMessages[i % sampleMessages.length],
        new Date(now - (count - i) * 60000)
      )
    );
  }
  
  return messages;
}

export function generateSampleContacts(users: User[], currentUserId: string): Contact[] {
  return users.map(user => createMockContact(currentUserId, user));
}

export function generateSampleCallLogs(users: User[], currentUser: User): CallLog[] {
  const statuses: Array<"incoming" | "outgoing" | "missed"> = ["incoming", "outgoing", "missed"];
  return users.slice(0, 6).map((user, index) => {
    const status = statuses[index % 3];
    return createMockCallLog(
      status === "outgoing" ? currentUser : user,
      status === "outgoing" ? user : currentUser,
      status
    );
  });
}
