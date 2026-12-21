import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import {
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from "../services/auth.service";

export const AuthContext = createContext(null);

export function getDashboardPathForRole(role) {
  return role === "instructor" ? "/instructor" : "/student";
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [connectionError, setConnectionError] = useState("");

  const restoreSession = useCallback(async () => {
    setLoading(true);
    setConnectionError("");

    try {
      const response = await fetchCurrentUser();
      setUser(response.data?.user || null);
    } catch (error) {
      if (error.status === 401) {
        setUser(null);
      } else {
        setUser(null);
        setConnectionError(
          "Unable to reach the Learnova server. Please confirm the backend is running."
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  const login = useCallback(async (credentials) => {
    setConnectionError("");
    const response = await loginUser(credentials);
    const authenticatedUser = response.data?.user || null;
    setUser(authenticatedUser);
    return authenticatedUser;
  }, []);

  const register = useCallback(async (payload) => {
    setConnectionError("");
    const response = await registerUser(payload);
    const authenticatedUser = response.data?.user || null;
    setUser(authenticatedUser);
    return authenticatedUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      connectionError,
      login,
      register,
      logout,
      restoreSession,
    }),
    [user, loading, connectionError, login, register, logout, restoreSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
