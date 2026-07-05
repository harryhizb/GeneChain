import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ethers } from "ethers";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";

const Web3Context = createContext(null);
export const useWeb3 = () => useContext(Web3Context);
const API = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");

const NETWORK_NAMES = { 11155111: "Sepolia", 31337: "Hardhat Local" };

export function Web3Provider({ children }) {
  const { loginAsUser, logout, walletAddress: authWallet } = useAuth();
  const navigate = useNavigate();
  const [walletAddress, setWalletAddress] = useState(authWallet);
  const [ethBalance, setEthBalance] = useState("0");
  const [networkId, setNetworkId] = useState(null);
  const [networkName, setNetworkName] = useState("Unknown");
  const [isConnecting, setIsConnecting] = useState(false);

  const refreshBalance = useCallback(async (address) => {
    if (!window.ethereum || !address) return;
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      setEthBalance(Number(ethers.formatEther(await provider.getBalance(address))).toFixed(4));
    } catch {
      setEthBalance("0");
    }
  }, []);

  const refreshNetwork = useCallback(async () => {
    if (!window.ethereum) return;
    const id = parseInt(await window.ethereum.request({ method: "eth_chainId" }), 16);
    setNetworkId(id);
    setNetworkName(NETWORK_NAMES[id] || `Chain ${id}`);
  }, []);

  const connectWallet = useCallback(async (redirect = true) => {
    if (!window.ethereum) {
      toast.error("MetaMask not found.");
      return null;
    }
    setIsConnecting(true);
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      await window.ethereum.request({ method: "eth_requestAccounts" });
      const signer = await provider.getSigner();
      const address = await signer.getAddress();
      const message = `Sign in to GeneChain\nTimestamp: ${Date.now()}`;
      const signature = await signer.signMessage(message);
      const res = await fetch(`${API}/api/auth/user/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ walletAddress: address, signature, message }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Wallet login failed");
      loginAsUser(data.walletAddress, data.token, data.username);
      setWalletAddress(data.walletAddress);
      await refreshNetwork();
      await refreshBalance(data.walletAddress);
      toast.success("Wallet signed in.");
      if (redirect) navigate("/dashboard");
      return data.walletAddress;
    } catch (err) {
      toast.error(err.code === 4001 ? "Signature rejected." : err.message);
      return null;
    } finally {
      setIsConnecting(false);
    }
  }, [loginAsUser, navigate, refreshBalance, refreshNetwork]);

  const disconnectWallet = useCallback(() => {
    setWalletAddress(null);
    setEthBalance("0");
    logout();
  }, [logout]);

  useEffect(() => {
    setWalletAddress(authWallet);
    if (authWallet) {
      refreshNetwork();
      refreshBalance(authWallet);
    }
  }, [authWallet, refreshBalance, refreshNetwork]);

  useEffect(() => {
    if (!window.ethereum) return undefined;
    const accountsChanged = (accounts) => {
      if (!accounts.length) disconnectWallet();
    };
    const chainChanged = () => refreshNetwork();
    window.ethereum.on("accountsChanged", accountsChanged);
    window.ethereum.on("chainChanged", chainChanged);
    return () => {
      window.ethereum.removeListener("accountsChanged", accountsChanged);
      window.ethereum.removeListener("chainChanged", chainChanged);
    };
  }, [disconnectWallet, refreshNetwork]);

  const value = useMemo(() => ({
    walletAddress, ethBalance, networkId, networkName, isConnecting, connectWallet, disconnectWallet, refreshBalance,
  }), [walletAddress, ethBalance, networkId, networkName, isConnecting, connectWallet, disconnectWallet, refreshBalance]);

  return <Web3Context.Provider value={value}>{children}</Web3Context.Provider>;
}

export default Web3Context;
