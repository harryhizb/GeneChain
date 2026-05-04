import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { useApp } from "../App.jsx";
import {
  getUserEdits, getPendingRequests, approveLicense, rejectLicense,
  deactivateEdit, getMyLicensedEdits,
} from "../utils/contract.js";
import { fetchFromIPFS } from "../utils/ipfs.js";
import { decryptFile, deriveKeyFromSignature } from "../utils/encryption.js";
import { getSigner } from "../utils/contract.js";

const TABS = ["My Edits", "Pending Requests", "My Licenses"];
const PER_PAGE = 10;

function LicenseBadge({ type }) {
  const colors = {
    "CC-BY": "bg-green-500/10 text-green-400 border-green-500/20",
    "CC-BY-NC": "bg-blue-500/10 text-blue-400 border-blue-500/20",
    "All-Rights-Reserved": "bg-red-500/10 text-red-400 border-red-500/20",
  };
  return <span className={`badge ${colors[type] || "bg-border text-text-dim border-border"}`}>{type}</span>;
}

function EmptyState({ icon, title, desc }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="text-5xl mb-4">{icon}</div>
      <div className="font-semibold text-text mb-1">{title}</div>
      <div className="text-text-dim text-sm">{desc}</div>
    </div>
  );
}

// ─── Tab 1: My Edits ─────────────────────────────────────────────────────────
function MyEdits({ walletAddress }) {
  const [edits, setEdits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [deactivating, setDeactivating] = useState(null);

  useEffect(() => {
    if (walletAddress) loadEdits();
  }, [walletAddress]);

  async function loadEdits() {
    setLoading(true);
    try {
      const data = await getUserEdits(walletAddress);
      setEdits(data);
    } catch (err) {
      toast.error("Failed to load your edits: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDeactivate(tokenId) {
    if (!confirm(`Deactivate token #${tokenId}? This cannot be undone.`)) return;
    setDeactivating(tokenId);
    try {
      toast.loading("Waiting for MetaMask...", { id: "deact" });
      await deactivateEdit(tokenId);
      toast.success("Gene edit deactivated!", { id: "deact" });
      await loadEdits();
    } catch (err) {
      toast.error(err.message, { id: "deact" });
    } finally {
      setDeactivating(null);
    }
  }

  if (loading) return <div className="flex items-center gap-2 py-8 text-text-dim"><div className="spinner w-5 h-5" /> Loading your edits...</div>;
  if (edits.length === 0) return <EmptyState icon="🧬" title="No gene edits yet" desc="Register your first gene edit to see it here." />;

  const paged = edits.slice(page * PER_PAGE, (page + 1) * PER_PAGE);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {paged.map((edit) => (
          <div key={edit.tokenId} className={`card-hover space-y-3 ${!edit.isActive ? "opacity-60" : ""}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-text truncate">{edit.metadata?.title || "Untitled"}</span>
                  {!edit.isActive && <span className="badge border-muted text-muted bg-muted/10">Inactive</span>}
                </div>
                <div className="font-mono text-xs text-text-dim mt-0.5">Token #{edit.tokenId}</div>
              </div>
              <LicenseBadge type={edit.licenseType} />
            </div>

            {edit.metadata?.description && (
              <p className="text-sm text-text-dim line-clamp-2">{edit.metadata.description}</p>
            )}

            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="bg-bg rounded-lg p-2">
                <div className="font-bold text-text">{edit.pendingCount}</div>
                <div className="text-text-dim">Pending</div>
              </div>
              <div className="bg-bg rounded-lg p-2">
                <div className="font-bold text-accent">{edit.approvedCount}</div>
                <div className="text-text-dim">Approved</div>
              </div>
              <div className="bg-bg rounded-lg p-2">
                <div className="font-bold text-text">{new Date(edit.timestamp * 1000).toLocaleDateString()}</div>
                <div className="text-text-dim">Registered</div>
              </div>
            </div>

            {edit.isActive && (
              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => handleDeactivate(edit.tokenId)}
                  disabled={deactivating === edit.tokenId}
                  className="btn-danger text-xs flex-1 justify-center"
                >
                  {deactivating === edit.tokenId ? <><div className="spinner w-3 h-3" /> Deactivating...</> : "Deactivate"}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
      {edits.length > PER_PAGE && (
        <div className="flex items-center gap-3">
          <button disabled={page === 0} onClick={() => setPage(page - 1)} className="btn-secondary text-xs">← Prev</button>
          <span className="text-xs text-text-dim">Page {page + 1} of {Math.ceil(edits.length / PER_PAGE)}</span>
          <button disabled={(page + 1) * PER_PAGE >= edits.length} onClick={() => setPage(page + 1)} className="btn-secondary text-xs">Next →</button>
        </div>
      )}
    </div>
  );
}

// ─── Tab 2: Pending Requests ─────────────────────────────────────────────────
function PendingRequests({ walletAddress }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(null);
  const [page, setPage] = useState(0);

  useEffect(() => {
    if (walletAddress) loadRequests();
  }, [walletAddress]);

  async function loadRequests() {
    setLoading(true);
    try {
      const edits = await getUserEdits(walletAddress);
      const all = [];
      for (const edit of edits) {
        const pending = await getPendingRequests(edit.tokenId);
        pending.forEach((r) => all.push({ ...r, tokenId: edit.tokenId, tokenTitle: edit.metadata?.title }));
      }
      setRequests(all);
    } catch (err) {
      toast.error("Failed to load requests: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handle(tokenId, requester, action) {
    const key = `${tokenId}-${requester}-${action}`;
    setProcessing(key);
    try {
      toast.loading(`${action === "approve" ? "Approving" : "Rejecting"} license...`, { id: "lic" });
      if (action === "approve") {
        await approveLicense(tokenId, requester);
        toast.success("License approved!", { id: "lic" });
      } else {
        await rejectLicense(tokenId, requester);
        toast.success("License rejected.", { id: "lic" });
      }
      await loadRequests();
    } catch (err) {
      toast.error(err.message, { id: "lic" });
    } finally {
      setProcessing(null);
    }
  }

  if (loading) return <div className="flex items-center gap-2 py-8 text-text-dim"><div className="spinner w-5 h-5" /> Loading requests...</div>;
  if (requests.length === 0) return <EmptyState icon="📭" title="No pending requests" desc="License requests for your gene edits will appear here." />;

  const paged = requests.slice(page * PER_PAGE, (page + 1) * PER_PAGE);

  return (
    <div className="space-y-4">
      <div className="table-container">
        <table className="table">
          <thead>
            <tr>
              <th>Token</th>
              <th>Requester</th>
              <th>Purpose</th>
              <th>Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paged.map((r, i) => {
              const key = `${r.tokenId}-${r.requester}`;
              return (
                <tr key={i}>
                  <td>
                    <div className="font-mono text-xs">#{r.tokenId}</div>
                    <div className="text-text-dim text-xs">{r.tokenTitle}</div>
                  </td>
                  <td className="font-mono text-xs">{r.requester?.slice(0, 6)}...{r.requester?.slice(-4)}</td>
                  <td className="max-w-[180px]">
                    <div className="text-sm text-text truncate" title={r.purpose}>{r.purpose}</div>
                  </td>
                  <td className="text-xs text-text-dim">{new Date(r.requestTime * 1000).toLocaleDateString()}</td>
                  <td>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handle(r.tokenId, r.requester, "approve")}
                        disabled={!!processing}
                        className="btn-primary text-xs py-1 px-3"
                      >
                        {processing === `${key}-approve` ? <div className="spinner w-3 h-3" /> : "Approve"}
                      </button>
                      <button
                        onClick={() => handle(r.tokenId, r.requester, "reject")}
                        disabled={!!processing}
                        className="btn-danger text-xs py-1 px-3"
                      >
                        {processing === `${key}-reject` ? <div className="spinner w-3 h-3" /> : "Reject"}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {requests.length > PER_PAGE && (
        <div className="flex items-center gap-3">
          <button disabled={page === 0} onClick={() => setPage(page - 1)} className="btn-secondary text-xs">← Prev</button>
          <span className="text-xs text-text-dim">Page {page + 1} of {Math.ceil(requests.length / PER_PAGE)}</span>
          <button disabled={(page + 1) * PER_PAGE >= requests.length} onClick={() => setPage(page + 1)} className="btn-secondary text-xs">Next →</button>
        </div>
      )}
    </div>
  );
}

// ─── Tab 3: My Licenses ───────────────────────────────────────────────────────
function MyLicenses({ walletAddress }) {
  const [licensed, setLicensed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(null);

  useEffect(() => {
    if (walletAddress) loadLicensed();
  }, [walletAddress]);

  async function loadLicensed() {
    setLoading(true);
    try {
      const data = await getMyLicensedEdits(walletAddress);
      setLicensed(data);
    } catch (err) {
      toast.error("Failed to load licensed edits: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDownload(edit) {
    setDownloading(edit.tokenId);
    try {
      toast.loading("Fetching from IPFS...", { id: "dl" });
      const signer = await getSigner();
      const encKey = await deriveKeyFromSignature(signer, edit.tokenId);
      const encrypted = await fetchFromIPFS(edit.ipfsCID);
      const decrypted = decryptFile(encrypted, encKey);
      const blob = new Blob([decrypted], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `gene_edit_${edit.tokenId}.fasta`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Downloaded!", { id: "dl" });
    } catch (err) {
      toast.error("Download failed: " + err.message, { id: "dl" });
    } finally {
      setDownloading(null);
    }
  }

  if (loading) return <div className="flex items-center gap-2 py-8 text-text-dim"><div className="spinner w-5 h-5" /> Loading licensed edits...</div>;
  if (licensed.length === 0) return <EmptyState icon="🔑" title="No licenses yet" desc="Gene edits you have been approved to use will appear here." />;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {licensed.map((edit) => (
        <div key={edit.tokenId} className="card-hover space-y-3">
          <div>
            <div className="font-semibold text-text">{edit.metadata?.title || "Untitled"}</div>
            <div className="font-mono text-xs text-text-dim">Token #{edit.tokenId}</div>
          </div>
          <div className="text-xs text-text-dim">
            <span className="text-text">Owner: </span>
            <span className="font-mono">{edit.author?.slice(0, 6)}...{edit.author?.slice(-4)}</span>
          </div>
          <LicenseBadge type={edit.licenseType} />
          <button
            onClick={() => handleDownload(edit)}
            disabled={downloading === edit.tokenId}
            className="btn-primary text-xs w-full justify-center"
          >
            {downloading === edit.tokenId ? <><div className="spinner w-3 h-3" /> Downloading...</> : "⬇ Download Sequence"}
          </button>
        </div>
      ))}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function LicenseManager() {
  const { walletAddress, isConnected, connectWallet } = useApp();
  const [activeTab, setActiveTab] = useState(0);

  if (!isConnected) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[60vh]">
        <div className="card text-center max-w-md">
          <div className="text-5xl mb-4">🔐</div>
          <h2 className="text-xl font-bold text-text mb-2">Wallet Required</h2>
          <p className="text-text-dim mb-4">Connect your wallet to manage your edits and licenses.</p>
          <button onClick={connectWallet} className="btn-primary mx-auto">Connect Wallet</button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <div>
        <h1 className="page-title">License Manager</h1>
        <p className="page-subtitle">Manage your gene edits, incoming requests, and approved licenses</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        {TABS.map((tab, i) => (
          <button
            key={i}
            id={`tab-${tab.toLowerCase().replace(/\s+/g, "-")}`}
            onClick={() => setActiveTab(i)}
            className={`tab ${activeTab === i ? "tab-active" : "tab-inactive"}`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 0 && <MyEdits walletAddress={walletAddress} />}
      {activeTab === 1 && <PendingRequests walletAddress={walletAddress} />}
      {activeTab === 2 && <MyLicenses walletAddress={walletAddress} />}
    </div>
  );
}
