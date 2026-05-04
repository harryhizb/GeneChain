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
    <div className="flex min-h-[calc(100vh-64px)] items-center justify-center bg-[#0a0a0f] p-4">
      <form onSubmit={submit} className="w-full max-w-md space-y-5 rounded-xl border border-[#1e1e2e] bg-[#12121a] p-8">
        <div>
          <p className="text-sm font-bold uppercase tracking-wider text-[#00ff88]">Admin Sign In</p>
          <h1 className="mt-2 text-2xl font-black text-white">GeneChain Review Console</h1>
        </div>
        <label className="block text-sm text-[#9ca3af]">
          Email
          <input className="mt-2 w-full rounded-lg border border-[#1e1e2e] bg-[#0a0a0f] px-4 py-3 text-white outline-none focus:ring-2 focus:ring-[#00ff88]" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="block text-sm text-[#9ca3af]">
          Password
          <input className="mt-2 w-full rounded-lg border border-[#1e1e2e] bg-[#0a0a0f] px-4 py-3 text-white outline-none focus:ring-2 focus:ring-[#00ff88]" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Admin@12345" />
        </label>
        <button disabled={loading} className="w-full rounded-lg bg-[#00ff88] px-4 py-3 font-bold text-black transition hover:scale-[1.02] disabled:opacity-60">{loading ? "Signing in..." : "Admin Sign In"}</button>
      </form>
    </div>
  );
}
