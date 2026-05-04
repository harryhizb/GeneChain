import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useWeb3 } from "../context/Web3Context.jsx";

function label(address) {
  return address ? `${address.slice(0, 6)}...${address.slice(-4)}` : "";
}

export default function Navbar() {
  const { isAuthenticated, role, email, username, logout } = useAuth();
  const { walletAddress, ethBalance, isConnecting, connectWallet, disconnectWallet } = useWeb3();
  const signOut = () => {
    if (role === "researcher") disconnectWallet();
    else logout();
  };

  return (
    <nav className="sticky top-0 z-40 flex h-16 shrink-0 items-center justify-between border-b border-[#1e1e2e] bg-[#0a0a0f]/95 px-5 backdrop-blur">
      <Link to="/" className="flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#00ff88]/30 bg-[#00ff88]/10 font-bold text-[#00ff88]">GC</div>
        <span className="text-lg font-black text-white">Gene<span className="text-[#00ff88]">Chain</span></span>
      </Link>
      <div className="flex items-center gap-3">
        {!isAuthenticated ? (
          <>
            <Link to="/explore" className="hidden text-sm text-[#9ca3af] transition hover:text-white sm:inline">Explore</Link>
            <Link to="/login" className="hidden text-sm text-[#9ca3af] transition hover:text-white sm:inline">Admin Sign In</Link>
            <button onClick={() => connectWallet(true)} disabled={isConnecting} className="rounded-lg bg-[#00ff88] px-4 py-2 text-sm font-bold text-black transition hover:scale-[1.02] disabled:opacity-60">
              {isConnecting ? "Connecting..." : "Connect Wallet"}
            </button>
          </>
        ) : role === "admin" ? (
          <>
            <span className="rounded-full border border-[#00ff88]/30 bg-[#00ff88]/10 px-3 py-1 text-xs font-bold text-[#00ff88]">Admin</span>
            <span className="hidden text-sm text-[#9ca3af] sm:inline">{email}</span>
            <button onClick={signOut} className="rounded-lg border border-[#1e1e2e] px-3 py-2 text-sm text-[#9ca3af] transition hover:text-white">Logout</button>
          </>
        ) : (
          <>
            <span className="hidden text-sm text-white sm:inline">{username || label(walletAddress)}</span>
            <span className="hidden rounded-lg border border-[#1e1e2e] px-3 py-2 font-mono text-xs text-[#00ff88] sm:inline">{ethBalance} ETH</span>
            <button onClick={signOut} className="rounded-lg border border-[#1e1e2e] px-3 py-2 text-sm text-[#9ca3af] transition hover:text-white">Disconnect</button>
          </>
        )}
      </div>
    </nav>
  );
}
