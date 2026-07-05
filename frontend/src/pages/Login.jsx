import { useEffect, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext.jsx";
import { useWeb3 } from "../context/Web3Context.jsx";

const API = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

export default function Login() {
  const { isAuthenticated, role, loginAsAdmin, loginWithIdentity } = useAuth();
  const { connectWallet, isConnecting } = useWeb3();
  const navigate = useNavigate();
  const googleButton = useRef(null);
  const [email, setEmail] = useState("admin@genechain.com");
  const [password, setPassword] = useState("");
  const [showAdmin, setShowAdmin] = useState(false);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    const initialize = () => {
      window.google?.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async ({ credential }) => {
          try {
            const res = await fetch(`${API}/api/auth/google`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ credential }) });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Google login failed.");
            loginWithIdentity(data);
            toast.success("Google DID identity ready.");
            navigate("/dashboard");
          } catch (error) { toast.error(error.message); }
        },
      });
      window.google.accounts.id.renderButton(googleButton.current, { theme: "filled_black", size: "large", shape: "pill", width: 320, text: "continue_with" });
    };
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = initialize;
    document.head.appendChild(script);
    return () => script.remove();
  }, [loginWithIdentity, navigate]);

  if (isAuthenticated) return <Navigate to={role === "admin" ? "/admin" : "/dashboard"} replace />;

  async function adminLogin(event) {
    event.preventDefault();
    const res = await fetch(`${API}/api/auth/admin/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
    const data = await res.json();
    if (!res.ok) return toast.error(data.error || "Admin login failed.");
    loginAsAdmin(data.token, data.email, data.name);
    navigate("/admin");
  }

  return <div className="relative min-h-[calc(100vh-64px)] overflow-hidden bg-[#05070d] p-6">
    <div className="animated-grid absolute inset-0 opacity-20" />
    <div className="relative mx-auto max-w-5xl space-y-8 py-10">
      <div className="text-center"><p className="text-xs font-black uppercase tracking-[0.28em] text-[#00ff88]">GeneChain Identity Gateway</p><h1 className="mt-3 text-4xl font-black text-white">Choose how you enter the blockchain</h1><p className="mx-auto mt-3 max-w-2xl text-slate-400">DID allows users to have a blockchain-linked identity. Google users can use GeneChain without installing MetaMask.</p></div>
      <div className="grid gap-6 md:grid-cols-2">
        <section className="surface gradient-border p-7"><span className="badge-green">Simple · MetaMask-free</span><h2 className="mt-5 text-2xl font-black text-white">Continue with Google</h2><p className="mt-2 min-h-14 text-sm leading-6 text-slate-400">Creates or links a demo DID and embedded wallet address. Sepolia registration transactions use the academic relayer.</p><div ref={googleButton} className="mt-6 flex min-h-11 justify-center" />{!GOOGLE_CLIENT_ID && <p className="mt-4 text-sm text-amber-200">Set VITE_GOOGLE_CLIENT_ID to enable Google login.</p>}</section>
        <section className="surface p-7"><span className="rounded-full border border-purple-400/30 bg-purple-400/10 px-3 py-1 text-xs font-bold text-purple-200">Advanced Web3</span><h2 className="mt-5 text-2xl font-black text-white">Connect MetaMask</h2><p className="mt-2 min-h-14 text-sm leading-6 text-slate-400">Use your existing wallet, sign authentication directly, and pay Sepolia gas from your account.</p><button disabled={isConnecting} onClick={() => connectWallet(true)} className="premium-button mt-6 w-full">{isConnecting ? "Connecting..." : "Connect MetaMask"}</button></section>
      </div>
    
      <section className="rounded-3xl border border-amber-400/25 bg-amber-400/10 p-5 text-sm leading-6 text-amber-100"><strong>Academic prototype disclaimer:</strong> Google-based DID login and relayer-based blockchain transactions are implemented for academic prototype and demo purposes. This demonstrates how Web2 users can interact with blockchain workflows without manually managing wallets. It is not a production-grade custodial wallet or legal identity system.</section>
      <div className="text-center"><button className="text-sm text-slate-500 hover:text-white" onClick={() => setShowAdmin((v) => !v)}>Administrator access</button></div>
      {showAdmin && <form onSubmit={adminLogin} className="surface mx-auto max-w-md space-y-4 p-6"><input className="premium-input w-full" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /><input className="premium-input w-full" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Admin password" /><button className="premium-button w-full">Admin Sign In</button></form>}
    </div>
  </div>;
}
