import { getApiUrl } from "./query-client";
import * as storage from "./storage";

class ApiClient {
  private baseUrl: string;
  private token: string | null = null;
  private tokenLoaded: boolean = false;

  constructor() {
    this.baseUrl = "";
  }

  private getBaseUrl(): string {
    if (!this.baseUrl) {
      this.baseUrl = getApiUrl();
    }
    return this.baseUrl;
  }

  setToken(token: string | null) {
    this.token = token;
    this.tokenLoaded = true;
  }

  async loadToken() {
    if (this.tokenLoaded) return;
    const authState = await storage.getAuthState();
    if (authState?.accessToken) {
      this.token = authState.accessToken;
    }
    this.tokenLoaded = true;
  }

  private async request<T>(
    method: string,
    endpoint: string,
    data?: any
  ): Promise<T> {
    await this.loadToken();
    
    const url = new URL(endpoint, this.getBaseUrl());
    
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    
    if (this.token) {
      headers["Authorization"] = `Bearer ${this.token}`;
    }

    const response = await fetch(url.toString(), {
      method,
      headers,
      body: data ? JSON.stringify(data) : undefined,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `HTTP ${response.status}`);
    }

    return response.json();
  }

  // Auth endpoints
  async requestOtp(phone: string) {
    return this.request<{ success: boolean; message: string }>(
      "POST",
      "/api/auth/request-otp",
      { phone }
    );
  }

  async verifyOtp(phone: string, code: string, name?: string) {
    return this.request<{
      success: boolean;
      user: {
        id: string;
        phone: string;
        name: string;
        avatar: string | null;
        status: string;
      };
      token: string;
    }>("POST", "/api/auth/verify-otp", { phone, code, name });
  }

  async logout() {
    return this.request<{ success: boolean }>("POST", "/api/auth/logout");
  }

  async getMe() {
    return this.request<{
      id: string;
      phone: string;
      name: string;
      avatar: string | null;
      status: string;
    }>("GET", "/api/auth/me");
  }

  async updateProfile(data: { name?: string; avatar?: string; status?: string }) {
    return this.request<any>("PUT", "/api/auth/profile", data);
  }

  // Contacts endpoints
  async getContacts() {
    return this.request<any[]>("GET", "/api/contacts");
  }

  async addContact(phone: string, nickname?: string) {
    return this.request<any>("POST", "/api/contacts", { phone, nickname });
  }

  async removeContact(contactUserId: string) {
    return this.request<{ success: boolean }>(
      "DELETE",
      `/api/contacts/${contactUserId}`
    );
  }

  async searchUsers(phone: string) {
    return this.request<any[]>("GET", `/api/users/search?phone=${encodeURIComponent(phone)}`);
  }

  // Conversations endpoints
  async getConversations() {
    return this.request<any[]>("GET", "/api/conversations");
  }

  async startDirectConversation(userId: string) {
    return this.request<any>("POST", "/api/conversations/direct", { userId });
  }

  async getConversation(id: string) {
    return this.request<any>("GET", `/api/conversations/${id}`);
  }

  // Messages endpoints
  async getMessages(conversationId: string, limit = 50) {
    return this.request<any[]>(
      "GET",
      `/api/conversations/${conversationId}/messages?limit=${limit}`
    );
  }

  async sendMessage(
    conversationId: string,
    data: {
      content?: string;
      type?: "text" | "image" | "file" | "voice";
      fileUrl?: string;
      fileName?: string;
      fileSize?: number;
    }
  ) {
    return this.request<any>(
      "POST",
      `/api/conversations/${conversationId}/messages`,
      data
    );
  }

  async markAsRead(conversationId: string) {
    return this.request<{ success: boolean }>(
      "POST",
      `/api/conversations/${conversationId}/read`
    );
  }

  // Calls endpoints
  async getCallLogs() {
    return this.request<any[]>("GET", "/api/calls");
  }

  async createCallLog(data: {
    receiverId: string;
    type?: "voice" | "video";
    status?: "missed" | "answered" | "declined";
    duration?: number;
  }) {
    return this.request<any>("POST", "/api/calls", data);
  }
}

export const api = new ApiClient();
