"use client";
import { AuthUser } from "@/libs/auth/types";
import React, { createContext, useContext } from "react";

type AuthValue = { user: AuthUser };

// No fake default user: a missing provider is a bug and should fail loudly,
// not silently render a user called "string".
export const AuthContext = createContext<AuthValue | null>(null);

export const AuthProvider = ({ children, value }: { children: React.ReactNode, value: AuthValue }) => {
  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside <AuthProvider>.");
  return value;
}
