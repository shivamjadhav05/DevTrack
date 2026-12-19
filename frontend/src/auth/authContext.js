import { createContext, useContext } from "react";

// Holds { user, isLoading, login, register, logout }; see AuthProvider.jsx
export const AuthContext = createContext(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}
