import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import type { User, AuthState } from "@/types";
import { 
  saveAuthState, 
  getAuthState, 
  clearAllData,
} from "@/lib/storage";
import { api } from "@/lib/api";

interface AuthContextType {
  isLoading: boolean;
  isAuthenticated: boolean;
  user: User | null;
  login: (phoneNumber: string) => Promise<void>;
  verifyOtp: (otp: string, name?: string) => Promise<boolean>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<User>) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [authState, setAuthState] = useState<AuthState>({
    isAuthenticated: false,
    user: null,
    accessToken: null,
  });
  const [pendingPhone, setPendingPhone] = useState<string | null>(null);

  useEffect(() => {
    loadAuthState();
  }, []);

  async function loadAuthState() {
    try {
      const savedAuth = await getAuthState();
      if (savedAuth && savedAuth.isAuthenticated && savedAuth.accessToken) {
        api.setToken(savedAuth.accessToken);
        
        try {
          const userData = await api.getMe();
          const user: User = {
            id: userData.id,
            phoneNumber: userData.phone,
            displayName: userData.name,
            avatar: userData.avatar,
            status: userData.status,
            isOnline: true,
            lastSeen: new Date(),
            createdAt: new Date(),
          };
          
          setAuthState({
            isAuthenticated: true,
            user,
            accessToken: savedAuth.accessToken,
          });
        } catch (error) {
          console.error("Session expired or invalid:", error);
          await clearAllData();
          api.setToken(null);
        }
      }
    } catch (error) {
      console.error("Failed to load auth state:", error);
    } finally {
      setIsLoading(false);
    }
  }

  async function login(phoneNumber: string): Promise<void> {
    try {
      await api.requestOtp(phoneNumber);
      setPendingPhone(phoneNumber);
    } catch (error) {
      console.error("Failed to request OTP:", error);
      setPendingPhone(phoneNumber);
    }
  }

  async function verifyOtp(otp: string, name?: string): Promise<boolean> {
    if (!pendingPhone) return false;
    
    if (otp.length !== 6) return false;

    try {
      const response = await api.verifyOtp(pendingPhone, otp, name);
      
      if (response.success) {
        const user: User = {
          id: response.user.id,
          phoneNumber: response.user.phone,
          displayName: response.user.name,
          avatar: response.user.avatar,
          status: response.user.status,
          isOnline: true,
          lastSeen: new Date(),
          createdAt: new Date(),
        };

        const newAuthState: AuthState = {
          isAuthenticated: true,
          user,
          accessToken: response.token,
        };

        api.setToken(response.token);
        await saveAuthState(newAuthState);
        setAuthState(newAuthState);
        setPendingPhone(null);
        
        return true;
      }
      return false;
    } catch (error) {
      console.error("OTP verification failed:", error);
      return false;
    }
  }

  async function logout(): Promise<void> {
    try {
      await api.logout();
    } catch (error) {
      console.error("Logout API failed:", error);
    }
    
    await clearAllData();
    api.setToken(null);
    setAuthState({
      isAuthenticated: false,
      user: null,
      accessToken: null,
    });
  }

  async function updateProfile(updates: Partial<User>): Promise<void> {
    if (!authState.user) return;

    try {
      await api.updateProfile({
        name: updates.displayName,
        avatar: updates.avatar ?? undefined,
        status: updates.status,
      });

      const updatedUser: User = {
        ...authState.user,
        ...updates,
      };

      const newAuthState: AuthState = {
        ...authState,
        user: updatedUser,
      };

      await saveAuthState(newAuthState);
      setAuthState(newAuthState);
    } catch (error) {
      console.error("Failed to update profile:", error);
      throw error;
    }
  }

  async function refreshUser(): Promise<void> {
    try {
      const userData = await api.getMe();
      const user: User = {
        id: userData.id,
        phoneNumber: userData.phone,
        displayName: userData.name,
        avatar: userData.avatar,
        status: userData.status,
        isOnline: true,
        lastSeen: new Date(),
        createdAt: new Date(),
      };
      
      const newAuthState: AuthState = {
        ...authState,
        user,
      };
      
      await saveAuthState(newAuthState);
      setAuthState(newAuthState);
    } catch (error) {
      console.error("Failed to refresh user:", error);
    }
  }

  return (
    <AuthContext.Provider
      value={{
        isLoading,
        isAuthenticated: authState.isAuthenticated,
        user: authState.user,
        login,
        verifyOtp,
        logout,
        updateProfile,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
