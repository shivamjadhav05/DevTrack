import { useCallback, useEffect, useMemo, useState } from "react";
import api, { tokenStorage, UNAUTHORIZED_EVENT } from "../services/api";
import { AuthContext } from "./authContext";

// Keeps track of the logged-in user for the whole app.
// On page load, a saved token is checked with GET /api/auth/me.
export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(() => Boolean(tokenStorage.get()));

  // Restore the session from a saved token
  useEffect(() => {
    if (!tokenStorage.get()) return;

    let cancelled = false;
    api
      .get("/auth/me")
      .then((res) => {
        if (!cancelled) setUser(res.data.user);
      })
      .catch(() => {
        if (!cancelled) {
          tokenStorage.clear();
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // The API client signals an expired or invalid token
  useEffect(() => {
    const handleUnauthorized = () => setUser(null);
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
  }, []);

  const startSession = useCallback((data) => {
    tokenStorage.set(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const login = useCallback(
    async (email, password) => {
      const res = await api.post("/auth/login", { email, password });
      return startSession(res.data);
    },
    [startSession]
  );

  const register = useCallback(
    async (name, email, password) => {
      const res = await api.post("/auth/register", { name, email, password });
      return startSession(res.data);
    },
    [startSession]
  );

  const logout = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, isLoading, login, register, logout }),
    [user, isLoading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
