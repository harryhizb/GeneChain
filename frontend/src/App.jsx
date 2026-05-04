import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Navbar from "./components/Navbar.jsx";
import Dashboard from "./components/Dashboard.jsx";
import SubmitEdit from "./components/SubmitEdit.jsx";
import LicenseManager from "./components/LicenseManager.jsx";
import ProvenanceViewer from "./components/ProvenanceViewer.jsx";
import AdminPanel from "./components/AdminPanel.jsx";
import SimilarityChecker from "./components/SimilarityChecker.jsx";
import { getProvider } from "./utils/contract.js";

// ─── Global Context ───────────────────────────────────────────────────────────
export const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

const ADMIN_ADDRESSES = [
  // Add your admin wallet address here (lowercase)
  // e.g. "0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266"
];

function AppProvider({ children }) {
  const [walletAddress, setWalletAddress] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [networkId, setNetworkId] = useState(null);
  const [networkName, setNetworkName] = useState("Unknown");
  const [ethBalance, setEthBalance] = useState("0");
  const [isLoading, setIsLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const isAdmin = walletAddress
    ? ADMIN_ADDRESSES.includes(walletAddress.toLowerCase()) ||
      ADMIN_ADDRESSES.length === 0 // allow all in prototype if no admin set
    : false;

  const getNetworkName = (chainId) => {
    const names = { 1: "Ethereum", 11155111: "Sepolia", 31337: "Local Hardhat", 137: "Polygon" };
    return names[chainId] || `Chain ${chainId}`;
  };

  const refreshBalance = useCallback(async (address) => {
    if (!address || !window.ethereum) return;
    try {
      const provider = await getProvider();
      const bal = await provider.getBalance(address);
      const { ethers } = await import("ethers");
      setEthBalance(parseFloat(ethers.formatEther(bal)).toFixed(4));
    } catch {
      setEthBalance("0");
    }
  }, []);

  const connectWallet = useCallback(async () => {
    if (!window.ethereum) {
      alert("MetaMask not found. Please install MetaMask extension.");
      return;
    }
    try {
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      if (accounts.length === 0) return;
      const addr = accounts[0];
      const chainId = parseInt(await window.ethereum.request({ method: "eth_chainId" }), 16);
      setWalletAddress(addr);
      setIsConnected(true);
      setNetworkId(chainId);
      setNetworkName(getNetworkName(chainId));
      await refreshBalance(addr);
      localStorage.setItem("walletConnected", "true");
    } catch (err) {
      console.error("Connect wallet error:", err);
    }
  }, [refreshBalance]);

  const disconnectWallet = useCallback(() => {
    setWalletAddress(null);
    setIsConnected(false);
    setNetworkId(null);
    setNetworkName("Unknown");
    setEthBalance("0");
    localStorage.removeItem("walletConnected");
  }, []);

  // Auto-connect if previously connected
  useEffect(() => {
    const init = async () => {
      if (!window.ethereum) { setIsLoading(false); return; }
      const wasConnected = localStorage.getItem("walletConnected");
      if (wasConnected) {
        try {
          const accounts = await window.ethereum.request({ method: "eth_accounts" });
          if (accounts.length > 0) {
            const addr = accounts[0];
            const chainId = parseInt(await window.ethereum.request({ method: "eth_chainId" }), 16);
            setWalletAddress(addr);
            setIsConnected(true);
            setNetworkId(chainId);
            setNetworkName(getNetworkName(chainId));
            await refreshBalance(addr);
          }
        } catch (err) { console.warn("Auto-connect failed:", err); }
      }
      setIsLoading(false);
    };
    init();
  }, [refreshBalance]);

  // MetaMask event listeners
  useEffect(() => {
    if (!window.ethereum) return;
    const handleAccountsChanged = async (accounts) => {
      if (accounts.length === 0) { disconnectWallet(); return; }
      setWalletAddress(accounts[0]);
      await refreshBalance(accounts[0]);
    };
    const handleChainChanged = (chainId) => {
      const id = parseInt(chainId, 16);
      setNetworkId(id);
      setNetworkName(getNetworkName(id));
    };
    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);
    return () => {
      window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum.removeListener("chainChanged", handleChainChanged);
    };
  }, [disconnectWallet, refreshBalance]);

  const value = {
    walletAddress, isConnected, networkId, networkName, ethBalance,
    isLoading, isAdmin, sidebarOpen, setSidebarOpen,
    connectWallet, disconnectWallet, refreshBalance,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

// ─── Explore Page (public browse) ────────────────────────────────────────────
function ExplorePage() {
  return (
    <div className="p-6">
      <h1 className="page-title">Explore Gene Edits</h1>
      <p className="page-subtitle mb-6">Browse all publicly registered gene edit NFTs</p>
      <SimilarityChecker exploreMode />
    </div>
  );
}

// ─── Protected Route ─────────────────────────────────────────────────────────
function AdminRoute({ children }) {
  const { isConnected, isAdmin } = useApp();
  if (!isConnected) return <Navigate to="/" replace />;
  if (!isAdmin) return (
    <div className="flex items-center justify-center h-full p-8">
      <div className="card text-center max-w-md">
        <div className="text-4xl mb-4">🔒</div>
        <h2 className="text-xl font-bold text-danger mb-2">Access Denied</h2>
        <p className="text-text-dim">Admin panel is restricted to authorized wallet addresses.</p>
      </div>
    </div>
  );
  return children;
}

// ─── App ─────────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <div className="flex h-screen bg-bg overflow-hidden">
          <Navbar />
          <main className="flex-1 overflow-y-auto">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/register" element={<SubmitEdit />} />
              <Route path="/my-edits" element={<LicenseManager />} />
              <Route path="/explore" element={<ExplorePage />} />
              <Route path="/similarity" element={<div className="p-6"><SimilarityChecker /></div>} />
              <Route path="/provenance" element={<ProvenanceViewer />} />
              <Route path="/admin" element={<AdminRoute><AdminPanel /></AdminRoute>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
        <Toaster
          position="top-right"
          toastOptions={{
            style: { background: "#12121a", color: "#e2e2f0", border: "1px solid #1e1e2e" },
            success: { iconTheme: { primary: "#00ff88", secondary: "#12121a" } },
            error: { iconTheme: { primary: "#ff4444", secondary: "#12121a" } },
            duration: 4000,
          }}
        />
      </BrowserRouter>
    </AppProvider>
  );
}
