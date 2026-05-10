import { useContext } from "react";
import { AuthContext, type AppRole, type Profile } from "@/components/AuthProvider";

export type { AppRole, Profile };

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
