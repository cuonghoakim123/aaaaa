import { 
  users, 
  contacts, 
  conversations, 
  conversationParticipants, 
  messages, 
  callLogs, 
  otpCodes, 
  sessions,
  type User, 
  type InsertUser,
  type Message,
  type InsertMessage,
  type Contact,
  type InsertContact,
  type Conversation,
  type CallLog,
  type Session,
  type OtpCode,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, or, desc, sql, gt, asc } from "drizzle-orm";
import { randomBytes } from "crypto";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByPhone(phone: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, data: Partial<User>): Promise<User | undefined>;
  
  // OTP
  createOtp(phone: string): Promise<OtpCode>;
  verifyOtp(phone: string, code: string): Promise<boolean>;
  
  // Sessions
  createSession(userId: string): Promise<Session>;
  getSession(token: string): Promise<Session | undefined>;
  deleteSession(token: string): Promise<void>;
  
  // Contacts
  getContacts(userId: string): Promise<(Contact & { contactUser: User })[]>;
  addContact(userId: string, data: InsertContact): Promise<Contact>;
  removeContact(userId: string, contactUserId: string): Promise<void>;
  
  // Conversations
  getConversations(userId: string): Promise<any[]>;
  getOrCreateDirectConversation(userId1: string, userId2: string): Promise<Conversation>;
  getConversation(id: string, userId: string): Promise<any>;
  
  // Messages
  getMessages(conversationId: string, limit?: number, before?: string): Promise<(Message & { sender: User })[]>;
  createMessage(senderId: string, data: InsertMessage): Promise<Message>;
  markMessagesAsRead(conversationId: string, userId: string): Promise<void>;
  
  // Call logs
  getCallLogs(userId: string): Promise<CallLog[]>;
  createCallLog(data: Partial<CallLog>): Promise<CallLog>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByPhone(phone: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.phone, phone));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: string, data: Partial<User>): Promise<User | undefined> {
    const [user] = await db.update(users).set(data).where(eq(users.id, id)).returning();
    return user || undefined;
  }

  // OTP
  async createOtp(phone: string): Promise<OtpCode> {
    // Generate 6-digit code
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
    
    const [otp] = await db.insert(otpCodes).values({
      phone,
      code,
      expiresAt,
    }).returning();
    
    return otp;
  }

  async verifyOtp(phone: string, code: string): Promise<boolean> {
    const [otp] = await db
      .select()
      .from(otpCodes)
      .where(
        and(
          eq(otpCodes.phone, phone),
          eq(otpCodes.code, code),
          eq(otpCodes.verified, false),
          gt(otpCodes.expiresAt, new Date())
        )
      )
      .orderBy(desc(otpCodes.createdAt))
      .limit(1);

    if (!otp) return false;

    await db.update(otpCodes).set({ verified: true }).where(eq(otpCodes.id, otp.id));
    return true;
  }

  // Sessions
  async createSession(userId: string): Promise<Session> {
    const token = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days
    
    const [session] = await db.insert(sessions).values({
      userId,
      token,
      expiresAt,
    }).returning();
    
    // Update user online status
    await db.update(users).set({ isOnline: true, lastSeen: new Date() }).where(eq(users.id, userId));
    
    return session;
  }

  async getSession(token: string): Promise<Session | undefined> {
    const [session] = await db
      .select()
      .from(sessions)
      .where(
        and(
          eq(sessions.token, token),
          gt(sessions.expiresAt, new Date())
        )
      );
    return session || undefined;
  }

  async deleteSession(token: string): Promise<void> {
    const [session] = await db.select().from(sessions).where(eq(sessions.token, token));
    if (session) {
      await db.update(users).set({ isOnline: false, lastSeen: new Date() }).where(eq(users.id, session.userId));
      await db.delete(sessions).where(eq(sessions.token, token));
    }
  }

  // Contacts
  async getContacts(userId: string): Promise<(Contact & { contactUser: User })[]> {
    const result = await db
      .select({
        contact: contacts,
        contactUser: users,
      })
      .from(contacts)
      .innerJoin(users, eq(contacts.contactUserId, users.id))
      .where(eq(contacts.userId, userId))
      .orderBy(asc(users.name));

    return result.map(r => ({ ...r.contact, contactUser: r.contactUser }));
  }

  async addContact(userId: string, data: InsertContact): Promise<Contact> {
    const [contact] = await db.insert(contacts).values({
      userId,
      ...data,
    }).returning();
    return contact;
  }

  async removeContact(userId: string, contactUserId: string): Promise<void> {
    await db.delete(contacts).where(
      and(
        eq(contacts.userId, userId),
        eq(contacts.contactUserId, contactUserId)
      )
    );
  }

  // Conversations
  async getConversations(userId: string): Promise<any[]> {
    // Get all conversations user is part of
    const participantRecords = await db
      .select()
      .from(conversationParticipants)
      .where(eq(conversationParticipants.userId, userId));

    const conversationIds = participantRecords.map(p => p.conversationId);
    
    if (conversationIds.length === 0) return [];

    const results = [];
    
    for (const convId of conversationIds) {
      const [conv] = await db.select().from(conversations).where(eq(conversations.id, convId));
      if (!conv) continue;

      // Get other participants
      const otherParticipants = await db
        .select({ user: users })
        .from(conversationParticipants)
        .innerJoin(users, eq(conversationParticipants.userId, users.id))
        .where(
          and(
            eq(conversationParticipants.conversationId, convId),
            sql`${conversationParticipants.userId} != ${userId}`
          )
        );

      // Get last message
      const [lastMessage] = await db
        .select()
        .from(messages)
        .where(eq(messages.conversationId, convId))
        .orderBy(desc(messages.createdAt))
        .limit(1);

      // Get unread count
      const userParticipant = participantRecords.find(p => p.conversationId === convId);
      const lastReadAt = userParticipant?.lastReadAt;
      
      let unreadCount = 0;
      if (lastReadAt) {
        const unreadMessages = await db
          .select({ count: sql<number>`count(*)` })
          .from(messages)
          .where(
            and(
              eq(messages.conversationId, convId),
              sql`${messages.createdAt} > ${lastReadAt}`,
              sql`${messages.senderId} != ${userId}`
            )
          );
        unreadCount = Number(unreadMessages[0]?.count || 0);
      } else {
        const unreadMessages = await db
          .select({ count: sql<number>`count(*)` })
          .from(messages)
          .where(
            and(
              eq(messages.conversationId, convId),
              sql`${messages.senderId} != ${userId}`
            )
          );
        unreadCount = Number(unreadMessages[0]?.count || 0);
      }

      results.push({
        ...conv,
        participants: otherParticipants.map(p => p.user),
        lastMessage,
        unreadCount,
      });
    }

    // Sort by last message time
    results.sort((a, b) => {
      const aTime = a.lastMessage?.createdAt?.getTime() || a.updatedAt?.getTime() || 0;
      const bTime = b.lastMessage?.createdAt?.getTime() || b.updatedAt?.getTime() || 0;
      return bTime - aTime;
    });

    return results;
  }

  async getOrCreateDirectConversation(userId1: string, userId2: string): Promise<Conversation> {
    // Find existing direct conversation between these users
    const user1Convs = await db
      .select({ conversationId: conversationParticipants.conversationId })
      .from(conversationParticipants)
      .where(eq(conversationParticipants.userId, userId1));

    for (const { conversationId } of user1Convs) {
      const [conv] = await db.select().from(conversations).where(
        and(
          eq(conversations.id, conversationId),
          eq(conversations.type, "direct")
        )
      );
      
      if (conv) {
        const participants = await db
          .select()
          .from(conversationParticipants)
          .where(eq(conversationParticipants.conversationId, conversationId));
        
        if (participants.length === 2 && participants.some(p => p.userId === userId2)) {
          return conv;
        }
      }
    }

    // Create new conversation
    const [newConv] = await db.insert(conversations).values({
      type: "direct",
    }).returning();

    // Add participants
    await db.insert(conversationParticipants).values([
      { conversationId: newConv.id, userId: userId1 },
      { conversationId: newConv.id, userId: userId2 },
    ]);

    return newConv;
  }

  async getConversation(id: string, userId: string): Promise<any> {
    // Verify user is a participant
    const [participant] = await db
      .select()
      .from(conversationParticipants)
      .where(
        and(
          eq(conversationParticipants.conversationId, id),
          eq(conversationParticipants.userId, userId)
        )
      );

    if (!participant) return null;

    const [conv] = await db.select().from(conversations).where(eq(conversations.id, id));
    if (!conv) return null;

    // Get other participants
    const otherParticipants = await db
      .select({ user: users })
      .from(conversationParticipants)
      .innerJoin(users, eq(conversationParticipants.userId, users.id))
      .where(
        and(
          eq(conversationParticipants.conversationId, id),
          sql`${conversationParticipants.userId} != ${userId}`
        )
      );

    return {
      ...conv,
      participants: otherParticipants.map(p => p.user),
    };
  }

  // Messages
  async getMessages(conversationId: string, limit = 50, before?: string): Promise<(Message & { sender: User })[]> {
    let query = db
      .select({
        message: messages,
        sender: users,
      })
      .from(messages)
      .innerJoin(users, eq(messages.senderId, users.id))
      .where(eq(messages.conversationId, conversationId))
      .orderBy(desc(messages.createdAt))
      .limit(limit);

    const result = await query;
    return result.map(r => ({ ...r.message, sender: r.sender })).reverse();
  }

  async createMessage(senderId: string, data: InsertMessage): Promise<Message> {
    const [message] = await db.insert(messages).values({
      ...data,
      senderId,
    }).returning();

    // Update conversation timestamp
    await db.update(conversations)
      .set({ updatedAt: new Date() })
      .where(eq(conversations.id, data.conversationId));

    return message;
  }

  async markMessagesAsRead(conversationId: string, userId: string): Promise<void> {
    await db.update(conversationParticipants)
      .set({ lastReadAt: new Date() })
      .where(
        and(
          eq(conversationParticipants.conversationId, conversationId),
          eq(conversationParticipants.userId, userId)
        )
      );

    // Mark messages as read
    await db.update(messages)
      .set({ readAt: new Date() })
      .where(
        and(
          eq(messages.conversationId, conversationId),
          sql`${messages.senderId} != ${userId}`,
          sql`${messages.readAt} IS NULL`
        )
      );
  }

  // Call logs
  async getCallLogs(userId: string): Promise<CallLog[]> {
    return db
      .select()
      .from(callLogs)
      .where(
        or(
          eq(callLogs.callerId, userId),
          eq(callLogs.receiverId, userId)
        )
      )
      .orderBy(desc(callLogs.startedAt));
  }

  async createCallLog(data: Partial<CallLog>): Promise<CallLog> {
    const [log] = await db.insert(callLogs).values(data as any).returning();
    return log;
  }
}

export const storage = new DatabaseStorage();
