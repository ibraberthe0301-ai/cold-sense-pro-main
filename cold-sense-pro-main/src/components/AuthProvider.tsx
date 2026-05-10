import { createContext, useEffect, useState, type ReactNode } from "react";
import { api } from "@/integrations/api/client";

export type AppRole = "admin" | "manager" | "user";

export interface Profile {
  id: number;
  nom: string;
  email: string;
  created_at: string;
  updated_at: string;
}

interface AuthContextValue {
  user: Profile | null;
  roles: AppRole[];
  loading: boolean;
  isAdmin: boolean;
  isManager: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (nom: string, email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);

  const loadUserData = async () => {
    if (typeof window === "undefined") {
      setLoading(false);
      return;
    }

    const token = localStorage.getItem("auth_token");
    if (!token) {
      setLoading(false);
      return;
    }

    const response = await api.get<{ user: Profile; roles: AppRole[] }>("/auth/me");
    if (response.data) {
      setUser(response.data.user);
      setRoles(response.data.roles);
    } else {
      // Token invalid, clear it
      localStorage.removeItem("auth_token");
      setUser(null);
      setRoles([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadUserData();
  }, []);

  const signIn = async (email: string, password: string) => {
    if (typeof window === "undefined") {
      return { error: new Error("signIn must be called client-side") };
    }

    const response = await api.post<{ token: string; user: Profile; roles: AppRole[] }>(
      "/auth/login",
      { email, password },
    );
    if (response.data) {
      localStorage.setItem("auth_token", response.data.token);
      setUser(response.data.user);
      setRoles(response.data.roles);
      return { error: null };
    } else {
      return { error: new Error(response.error || "Login failed") };
    }
  };

  const signUp = async (nom: string, email: string, password: string) => {
    if (typeof window === "undefined") {
      return { error: new Error("signUp must be called client-side") };
    }

    const response = await api.post<{ token: string; user: Profile; roles: AppRole[] }>(
      "/auth/register",
      { nom, email, password },
    );
    if (response.data) {
      localStorage.setItem("auth_token", response.data.token);
      setUser(response.data.user);
      setRoles(response.data.roles);
      return { error: null };
    } else {
      return { error: new Error(response.error || "Sign up failed") };
    }
  };

  const signOut = async () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("auth_token");
    }
    setUser(null);
    setRoles([]);
  };

  const refresh = async () => {
    await loadUserData();
  };

  const isAdmin = roles.includes("admin");
  const isManager = isAdmin || roles.includes("manager");

  return (
    <AuthContext.Provider
      value={{
        user,
        roles,
        loading,
        isAdmin,
        isManager,
        signIn,
        signUp,
        signOut,
        refresh,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
