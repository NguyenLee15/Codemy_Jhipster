"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { api } from "./api";

export interface User {
  id?: number;
  login?: string;
  email: string;
  firstName?: string;
  lastName?: string;
  fullName: string;
  role: string;
  authorities?: string[];
  avatarUrl?: string;
}

function mapUaaUser(raw: any): User {
  const authorities: string[] = Array.isArray(raw?.authorities) ? raw.authorities : [];
  const fullName = [raw?.firstName, raw?.lastName].filter(Boolean).join(" ").trim() || raw?.fullName || raw?.login || raw?.email || "";
  const role = authorities.includes("ROLE_ADMIN") ? "ADMIN" : (raw?.role || "LEARNER");
  return {
    id: raw?.id,
    login: raw?.login,
    email: raw?.email || "",
    firstName: raw?.firstName,
    lastName: raw?.lastName,
    fullName,
    role,
    authorities,
    avatarUrl: raw?.imageUrl || raw?.avatarUrl,
  };
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const LEGACY_TOKEN_KEYS = ["access_token", "refresh_token", "codemy_jwt_token"];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const profileRequestId = useRef(0);

  const fetchProfile = async () => {
    const requestId = ++profileRequestId.current;
    try {
      // Tự động đính kèm HttpOnly Cookie từ Gateway qua withCredentials: true
      const res = await api.get("/services/uaa/api/account");
      if (requestId !== profileRequestId.current) return;
      setUser(mapUaaUser(res.data));
    } catch (error) {
      if (requestId === profileRequestId.current) {
        setUser(null);
      }
      throw error;
    } finally {
      if (requestId === profileRequestId.current) {
        setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    localStorage.removeItem("codemy_user");
    LEGACY_TOKEN_KEYS.forEach((key) => localStorage.removeItem(key));
    const handleSessionExpired = () => {
      profileRequestId.current += 1;
      setUser(null);
    };
    window.addEventListener("codemy:session-expired", handleSessionExpired);
    void fetchProfile().catch(() => undefined);

    return () => window.removeEventListener("codemy:session-expired", handleSessionExpired);
  }, []);

  const login = async () => {
    await fetchProfile();
  };

  const logout = async () => {
    profileRequestId.current += 1;
    try {
      // Gọi endpoint /auth/logout của Gateway để xóa HttpOnly Cookie
      await api.post("/auth/logout");
    } catch (err) {
      console.warn("Lỗi khi gọi /auth/logout:", err);
    } finally {
      setUser(null);
      if (typeof window !== "undefined") {
        localStorage.removeItem("codemy_cart");
        window.dispatchEvent(new CustomEvent("codemy:cart-cleared"));
      }
    }
  };

  const refreshUser = async () => {
    await fetchProfile();
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
