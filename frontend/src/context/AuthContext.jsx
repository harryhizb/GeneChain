import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);
const API = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [state, setState] = useState({
    role: null,
    walletAddress: null,
    address: null,
    email: null,
    username: null,
    name: null,
    did: null,
    authProvider: null,
    walletType: null,
    token: null,
    isAuthenticated: false,
  });
  const [isLoading, setIsLoading] = useState(true);

  const applySession = useCallback((session) => {
    setState({
      role: session.role,
      walletAddress: session.walletAddress || null,
      address: session.walletAddress || null,
      email: session.email || null,
      username: session.username || null,
      name: session.name || null,
      did: session.did || null,
      authProvider: session.authProvider || null,
      walletType: session.walletType || null,
      token: session.token,
      isAuthenticated: true,
    });
  }, []);

  useEffect(() => {
    async function restore() {
      const token = localStorage.getItem("adminToken") || sessionStorage.getItem("userToken");
      if (!token) {
        setIsLoading(false);
        return;
      }
      try {
        const res = await fetch(`${API}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
        if (!res.ok) throw new Error("Session expired");
        const data = await res.json();
        applySession({ ...data, token });
      } catch {
        localStorage.removeItem("adminToken");
        sessionStorage.removeItem("userToken");
      } finally {
        setIsLoading(false);
      }
    }
    restore();
  }, [applySession]);

  const loginAsUser = useCallback((walletAddress, token, username) => {
    sessionStorage.setItem("userToken", token);
    localStorage.removeItem("adminToken");
    applySession({ role: "researcher", walletAddress, token, username });
  }, [applySession]);

  const loginWithIdentity = useCallback((session) => {
    sessionStorage.setItem("userToken", session.token);
    localStorage.removeItem("adminToken");
    applySession(session);
  }, [applySession]);

  const loginAsAdmin = useCallback((token, email, name) => {
    localStorage.setItem("adminToken", token);
    sessionStorage.removeItem("userToken");
    applySession({ role: "admin", email, token, name });
  }, [applySession]);

  const logout = useCallback(() => {
    localStorage.removeItem("adminToken");
    sessionStorage.removeItem("userToken");
    setState({ role: null, walletAddress: null, address: null, email: null, username: null, name: null, did: null, authProvider: null, walletType: null, token: null, isAuthenticated: false });
    try { navigate?.("/"); } catch { /* provider can mount outside router in tests */ }
  }, [navigate]);

  const value = useMemo(() => ({
    ...state,
    adminToken: state.role === "admin" ? state.token : null,
    isLoading,
    loginAsUser,
    loginWithIdentity,
    loginAsAdmin,
    logout,
    getAuthHeader: () => state.token ? { Authorization: `Bearer ${state.token}` } : {},
    isAdmin: () => state.role === "admin",
    isUser: () => state.role === "researcher",
  }), [state, isLoading, loginAsUser, loginWithIdentity, loginAsAdmin, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthContext;
