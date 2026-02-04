import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "node:http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { z } from "zod";

// Extended Request with user info
interface AuthRequest extends Request {
  user?: {
    id: string;
    phone: string;
    name: string;
  };
}

// Authentication middleware
async function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const token = authHeader.substring(7);
  const session = await storage.getSession(token);
  
  if (!session) {
    return res.status(401).json({ error: "Invalid or expired session" });
  }

  const user = await storage.getUser(session.userId);
  if (!user) {
    return res.status(401).json({ error: "User not found" });
  }

  req.user = { id: user.id, phone: user.phone, name: user.name };
  next();
}

// WebSocket connections map
const wsConnections = new Map<string, WebSocket>();

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // Set up WebSocket server
  const wss = new WebSocketServer({ server: httpServer, path: "/ws" });

  wss.on("connection", async (ws, req) => {
    const url = new URL(req.url || "", `http://${req.headers.host}`);
    const token = url.searchParams.get("token");

    if (!token) {
      ws.close(1008, "No token provided");
      return;
    }

    const session = await storage.getSession(token);
    if (!session) {
      ws.close(1008, "Invalid token");
      return;
    }

    const userId = session.userId;
    wsConnections.set(userId, ws);

    // Update user online status
    await storage.updateUser(userId, { isOnline: true, lastSeen: new Date() });

    ws.on("close", async () => {
      wsConnections.delete(userId);
      await storage.updateUser(userId, { isOnline: false, lastSeen: new Date() });
    });

    ws.on("message", async (data) => {
      try {
        const message = JSON.parse(data.toString());
        // Handle different message types
        if (message.type === "ping") {
          ws.send(JSON.stringify({ type: "pong" }));
        }
      } catch (e) {
        console.error("WebSocket message error:", e);
      }
    });
  });

  // Helper to send real-time messages
  function sendToUser(userId: string, data: any) {
    const ws = wsConnections.get(userId);
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(data));
    }
  }

  // ==================== AUTH ROUTES ====================

  // Request OTP
  app.post("/api/auth/request-otp", async (req: Request, res: Response) => {
    try {
      const schema = z.object({ phone: z.string().min(10) });
      const { phone } = schema.parse(req.body);

      const otp = await storage.createOtp(phone);
      
      // In production, send SMS via Twilio here
      // For now, just return success (demo mode accepts any 6-digit code)
      console.log(`OTP for ${phone}: ${otp.code}`);
      
      res.json({ success: true, message: "OTP sent successfully" });
    } catch (error) {
      console.error("Request OTP error:", error);
      res.status(400).json({ error: "Failed to send OTP" });
    }
  });

  // Verify OTP and login/register
  app.post("/api/auth/verify-otp", async (req: Request, res: Response) => {
    try {
      const schema = z.object({ 
        phone: z.string().min(10),
        code: z.string().length(6),
        name: z.string().optional(),
      });
      const { phone, code, name } = schema.parse(req.body);

      // Demo mode: accept any 6-digit code
      // In production, uncomment this:
      // const isValid = await storage.verifyOtp(phone, code);
      // if (!isValid) {
      //   return res.status(400).json({ error: "Invalid or expired OTP" });
      // }
      
      // Check if code is 6 digits (demo validation)
      if (!/^\d{6}$/.test(code)) {
        return res.status(400).json({ error: "Invalid OTP format" });
      }

      // Find or create user
      let user = await storage.getUserByPhone(phone);
      
      if (!user) {
        // New user - create account
        user = await storage.createUser({
          phone,
          name: name || `User ${phone.slice(-4)}`,
        });
      }

      // Create session
      const session = await storage.createSession(user.id);

      res.json({
        success: true,
        user: {
          id: user.id,
          phone: user.phone,
          name: user.name,
          avatar: user.avatar,
          status: user.status,
        },
        token: session.token,
      });
    } catch (error) {
      console.error("Verify OTP error:", error);
      res.status(400).json({ error: "Failed to verify OTP" });
    }
  });

  // Logout
  app.post("/api/auth/logout", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    try {
      const authHeader = req.headers.authorization;
      const token = authHeader?.substring(7);
      if (token) {
        await storage.deleteSession(token);
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to logout" });
    }
  });

  // Get current user
  app.get("/api/auth/me", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    try {
      const user = await storage.getUser(req.user!.id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json({
        id: user.id,
        phone: user.phone,
        name: user.name,
        avatar: user.avatar,
        status: user.status,
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to get user" });
    }
  });

  // Update profile
  app.put("/api/auth/profile", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    try {
      const schema = z.object({
        name: z.string().optional(),
        avatar: z.string().optional(),
        status: z.string().optional(),
      });
      const data = schema.parse(req.body);
      
      const user = await storage.updateUser(req.user!.id, data);
      res.json(user);
    } catch (error) {
      res.status(500).json({ error: "Failed to update profile" });
    }
  });

  // ==================== CONTACTS ROUTES ====================

  // Get contacts
  app.get("/api/contacts", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    try {
      const contacts = await storage.getContacts(req.user!.id);
      res.json(contacts);
    } catch (error) {
      res.status(500).json({ error: "Failed to get contacts" });
    }
  });

  // Add contact by phone
  app.post("/api/contacts", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    try {
      const schema = z.object({
        phone: z.string().min(10),
        nickname: z.string().optional(),
      });
      const { phone, nickname } = schema.parse(req.body);

      // Find user by phone
      const contactUser = await storage.getUserByPhone(phone);
      if (!contactUser) {
        return res.status(404).json({ error: "User not found with this phone number" });
      }

      if (contactUser.id === req.user!.id) {
        return res.status(400).json({ error: "Cannot add yourself as contact" });
      }

      const contact = await storage.addContact(req.user!.id, {
        contactUserId: contactUser.id,
        nickname,
      });

      res.json({ ...contact, contactUser });
    } catch (error: any) {
      if (error.code === "23505") {
        return res.status(400).json({ error: "Contact already exists" });
      }
      res.status(500).json({ error: "Failed to add contact" });
    }
  });

  // Remove contact
  app.delete("/api/contacts/:contactUserId", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    try {
      await storage.removeContact(req.user!.id, req.params.contactUserId);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to remove contact" });
    }
  });

  // Search users by phone
  app.get("/api/users/search", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    try {
      const phone = req.query.phone as string;
      if (!phone || phone.length < 3) {
        return res.json([]);
      }

      const user = await storage.getUserByPhone(phone);
      if (user && user.id !== req.user!.id) {
        res.json([{
          id: user.id,
          phone: user.phone,
          name: user.name,
          avatar: user.avatar,
        }]);
      } else {
        res.json([]);
      }
    } catch (error) {
      res.status(500).json({ error: "Failed to search users" });
    }
  });

  // ==================== CONVERSATIONS ROUTES ====================

  // Get all conversations
  app.get("/api/conversations", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    try {
      const conversations = await storage.getConversations(req.user!.id);
      res.json(conversations);
    } catch (error) {
      console.error("Get conversations error:", error);
      res.status(500).json({ error: "Failed to get conversations" });
    }
  });

  // Start or get direct conversation
  app.post("/api/conversations/direct", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    try {
      const schema = z.object({ userId: z.string() });
      const { userId } = schema.parse(req.body);

      const conversation = await storage.getOrCreateDirectConversation(req.user!.id, userId);
      const fullConversation = await storage.getConversation(conversation.id, req.user!.id);
      
      res.json(fullConversation);
    } catch (error) {
      res.status(500).json({ error: "Failed to start conversation" });
    }
  });

  // Get single conversation
  app.get("/api/conversations/:id", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    try {
      const conversation = await storage.getConversation(req.params.id, req.user!.id);
      if (!conversation) {
        return res.status(404).json({ error: "Conversation not found" });
      }
      res.json(conversation);
    } catch (error) {
      res.status(500).json({ error: "Failed to get conversation" });
    }
  });

  // ==================== MESSAGES ROUTES ====================

  // Get messages for a conversation
  app.get("/api/conversations/:id/messages", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    try {
      const { id } = req.params;
      const limit = parseInt(req.query.limit as string) || 50;
      const before = req.query.before as string | undefined;

      // Verify access
      const conversation = await storage.getConversation(id, req.user!.id);
      if (!conversation) {
        return res.status(404).json({ error: "Conversation not found" });
      }

      const messages = await storage.getMessages(id, limit, before);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ error: "Failed to get messages" });
    }
  });

  // Send message
  app.post("/api/conversations/:id/messages", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    try {
      const { id } = req.params;
      const schema = z.object({
        content: z.string().optional(),
        type: z.enum(["text", "image", "file", "voice"]).default("text"),
        fileUrl: z.string().optional(),
        fileName: z.string().optional(),
        fileSize: z.number().optional(),
      });
      const data = schema.parse(req.body);

      // Verify access
      const conversation = await storage.getConversation(id, req.user!.id);
      if (!conversation) {
        return res.status(404).json({ error: "Conversation not found" });
      }

      const message = await storage.createMessage(req.user!.id, {
        conversationId: id,
        ...data,
      });

      // Get full message with sender
      const sender = await storage.getUser(req.user!.id);
      const fullMessage = { ...message, sender };

      // Send real-time notification to other participants
      for (const participant of conversation.participants) {
        sendToUser(participant.id, {
          type: "new_message",
          conversationId: id,
          message: fullMessage,
        });
      }

      res.json(fullMessage);
    } catch (error) {
      console.error("Send message error:", error);
      res.status(500).json({ error: "Failed to send message" });
    }
  });

  // Mark messages as read
  app.post("/api/conversations/:id/read", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    try {
      await storage.markMessagesAsRead(req.params.id, req.user!.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to mark messages as read" });
    }
  });

  // ==================== CALL ROUTES ====================

  // Get call logs
  app.get("/api/calls", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    try {
      const calls = await storage.getCallLogs(req.user!.id);
      res.json(calls);
    } catch (error) {
      res.status(500).json({ error: "Failed to get call logs" });
    }
  });

  // Create call log
  app.post("/api/calls", authMiddleware as any, async (req: AuthRequest, res: Response) => {
    try {
      const schema = z.object({
        receiverId: z.string(),
        type: z.enum(["voice", "video"]).default("voice"),
        status: z.enum(["missed", "answered", "declined"]).default("missed"),
        duration: z.number().optional(),
      });
      const data = schema.parse(req.body);

      const call = await storage.createCallLog({
        callerId: req.user!.id,
        ...data,
      });

      // Notify receiver
      sendToUser(data.receiverId, {
        type: "incoming_call",
        call,
      });

      res.json(call);
    } catch (error) {
      res.status(500).json({ error: "Failed to create call log" });
    }
  });

  return httpServer;
}
