import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { loginUser, registerUser, fetchMe } from "../api/auth";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem("collabspace_token"));
  const [loading, setLoading] = useState(true);

  const loadCurrentUser = useCallback(async () => {
    try {
      const me = await fetchMe();
      setUser(me);
    } catch {
      setUser(null);
      setToken(null);
      localStorage.removeItem("collabspace_token");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      loadCurrentUser();
    } else {
      setLoading(false);
    }
  }, [token, loadCurrentUser]);

  const login = async (credentials) => {
    const { access_token } = await loginUser(credentials);
    localStorage.setItem("collabspace_token", access_token);
    setToken(access_token);
    await loadCurrentUser();
  };

  const register = async (payload) => {
    const { access_token } = await registerUser(payload);
    localStorage.setItem("collabspace_token", access_token);
    setToken(access_token);
    await loadCurrentUser();
  };

  const logout = () => {
    localStorage.removeItem("collabspace_token");
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, refreshUser: loadCurrentUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
