import { createContext, useContext, useState, useCallback } from "react";
import * as api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const name = localStorage.getItem("nova_user_name");
    const isAdmin = localStorage.getItem("nova_is_admin") === "true";
    const token = localStorage.getItem("nova_token");
    return token ? { name, isAdmin } : null;
  });

  const doLogin = useCallback(async (email, password) => {
    const res = await api.login(email, password);
    localStorage.setItem("nova_token", res.access_token);
    localStorage.setItem("nova_user_name", res.user_name);
    localStorage.setItem("nova_is_admin", res.is_admin);
    setUser({ name: res.user_name, isAdmin: res.is_admin });
    return res;
  }, []);

  const doRegister = useCallback(async (name, email, password) => {
    const res = await api.register(name, email, password);
    localStorage.setItem("nova_token", res.access_token);
    localStorage.setItem("nova_user_name", res.user_name);
    localStorage.setItem("nova_is_admin", res.is_admin);
    setUser({ name: res.user_name, isAdmin: res.is_admin });
    return res;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("nova_token");
    localStorage.removeItem("nova_user_name");
    localStorage.removeItem("nova_is_admin");
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login: doLogin, register: doRegister, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
