import { useApp } from "../App.jsx";

export default function ConnectWallet({ compact = false }) {
  const { walletAddress, isConnected, networkName, ethBalance, connectWallet, disconnectWallet } = useApp();

  const truncate = (addr) => addr ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : "";

  const networkColor =
    networkName === "Sepolia" ? "text-info" :
    networkName === "Local Hardhat" ? "text-accent" :
    "text-warning";

  if (!isConnected) {
    return (
      <button
        id="connect-wallet-btn"
        onClick={connectWallet}
        className={`btn-primary w-full justify-center text-xs ${compact ? "px-2 py-2" : ""}`}
      >
        {compact ? "⬡" : "Connect Wallet"}
      </button>
    );
  }

  if (compact) {
    return (
      <div className="flex flex-col items-center gap-1">
        <div className="w-8 h-8 rounded-full bg-accent/20 border border-accent/40 flex items-center justify-center text-accent text-xs font-bold">
          {walletAddress?.slice(2, 4).toUpperCase()}
        </div>
        <div className="w-2 h-2 rounded-full bg-accent animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {/* Address row */}
      <div className="flex items-center gap-2 px-2 py-1.5 bg-bg rounded-lg border border-border">
        <div className="w-6 h-6 rounded-full bg-accent/20 border border-accent/40 flex items-center justify-center text-accent text-xs font-bold flex-shrink-0">
          {walletAddress?.slice(2, 4).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-mono text-text truncate">{truncate(walletAddress)}</div>
          <div className={`text-xs ${networkColor}`}>{networkName}</div>
        </div>
        <div className="flex-shrink-0">
          <div className="w-2 h-2 rounded-full bg-accent animate-pulse" />
        </div>
      </div>

      {/* Balance */}
      <div className="flex items-center justify-between px-2 text-xs text-text-dim">
        <span>Balance</span>
        <span className="text-accent font-mono font-medium">{ethBalance} ETH</span>
      </div>

      {/* Copy address */}
      <button
        onClick={() => navigator.clipboard.writeText(walletAddress)}
        className="w-full text-xs text-text-dim hover:text-text py-1 px-2 rounded hover:bg-border/50 transition-colors text-left"
      >
        📋 Copy Address
      </button>

      {/* Disconnect */}
      <button
        id="disconnect-wallet-btn"
        onClick={disconnectWallet}
        className="w-full text-xs text-danger hover:text-red-300 py-1 px-2 rounded hover:bg-danger/10 transition-colors text-left"
      >
        ⏏ Disconnect
      </button>
    </div>
  );
}
