import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext.jsx";

const API = import.meta.env.VITE_BACKEND_URL || "http://localhost:3001";

export default function Login() {
  const { isAuthenticated, role, loginAsAdmin } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("admin@genechain.com");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  if (isAuthenticated && role === "admin") return <Navigate to="/admin" replace />;
  if (isAuthenticated && role === "researcher") return <Navigate to="/dashboard" replace />;

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/auth/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Admin login failed");
      loginAsAdmin(data.token, data.email, data.name);
      toast.success("Welcome, Admin.");
      navigate("/admin");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-[calc(100vh-64px)] items-center justify-center overflow-hidden bg-[#05070d] p-4">
      <div className="animated-grid absolute inset-0 opacity-20" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_10%,rgba(0,255,136,0.16),transparent_30rem),radial-gradient(circle_at_80%_80%,rgba(139,92,246,0.14),transparent_28rem)]" />
      <form onSubmit={submit} className="surface gradient-border relative w-full max-w-md space-y-5 p-8">
        <div className="text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#00ff88]/30 bg-[#00ff88]/10 font-black text-[#00ff88]">GC</div>
          <p className="text-xs font-black uppercase tracking-[0.28em] text-[#00ff88]">Admin Sign In</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-white">GeneChain Review Console</h1>
          <p className="mt-2 text-sm text-slate-400">Institutional verification, audit logs, and compliance review.</p>
        </div>
        <label className="block text-sm text-[#9ca3af]">
          Email
          <input className="premium-input mt-2 w-full" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="block text-sm text-[#9ca3af]">
          Password
          <input className="premium-input mt-2 w-full" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Admin@12345" />
        </label>
        <button disabled={loading} className="premium-button w-full">{loading ? "Signing in..." : "Admin Sign In"}</button>
      </form>
    </div>
  );
}
