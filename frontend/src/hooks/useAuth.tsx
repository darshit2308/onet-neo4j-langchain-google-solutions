"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react";

import { api, googleRequest, loginRequest, registerRequest } from "@/lib/api";
import {
  clearAuthSession,
  getAccessToken,
  getStoredUser,
  persistSession,
  updateStoredUser
} from "@/lib/auth";
import { useChatStore } from "@/store/chatStore";
import type { User } from "@/types/user";

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (payload: { email: string; password: string }) => Promise<void>;
  register: (payload: { name: string; email: string; password: string }) => Promise<void>;
  loginWithGoogle: (idToken: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const user = useChatStore((state) => state.user);
  const setSession = useChatStore((state) => state.setSession);
  const setUser = useChatStore((state) => state.setUser);
  const logoutStore = useChatStore((state) => state.logout);
  const setUploadedResume = useChatStore((state) => state.setUploadedResume);

  const applySession = useCallback(
    (nextUser: User, token: string) => {
      persistSession(token, nextUser);
      setSession(nextUser, token);
      setUploadedResume(nextUser.resume);
    },
    [setSession, setUploadedResume]
  );

  const refreshProfile = useCallback(async () => {
    const response = await api.get<{ user: User }>("/user/me");
    updateStoredUser(response.data.user);
    setUser(response.data.user);
    setUploadedResume(response.data.user.resume);
  }, [setUploadedResume, setUser]);

  useEffect(() => {
    let isMounted = true;

    const bootstrap = async () => {
      const token = getAccessToken();
      const storedUser = getStoredUser();

      if (storedUser && token) {
        setSession(storedUser, token);
      }

      if (!token) {
        if (isMounted) setIsLoading(false);
        return;
      }

      try {
        await refreshProfile();
      } catch {
        clearAuthSession();
        logoutStore();
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    void bootstrap();

    return () => {
      isMounted = false;
    };
  }, [logoutStore, refreshProfile, setSession]);

  const login = useCallback(
    async (payload: { email: string; password: string }) => {
      const data = await loginRequest(payload);
      applySession(data.user, data.access_token);
    },
    [applySession]
  );

  const register = useCallback(
    async (payload: { name: string; email: string; password: string }) => {
      const data = await registerRequest(payload);
      applySession(data.user, data.access_token);
    },
    [applySession]
  );

  const loginWithGoogle = useCallback(
    async (idToken: string) => {
      const data = await googleRequest({ id_token: idToken });
      applySession(data.user, data.access_token);
    },
    [applySession]
  );

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // Ignore best-effort logout failures.
    }
    clearAuthSession();
    logoutStore();
  }, [logoutStore]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      login,
      register,
      loginWithGoogle,
      logout,
      refreshProfile
    }),
    [isLoading, login, loginWithGoogle, logout, refreshProfile, register, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider.");
  }
  return context;
}
