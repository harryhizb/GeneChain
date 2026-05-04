import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { getEditDetails, getAllLicenseRequests, getEtherscanUrl } from "../utils/contract.js";
import { useApp } from "../App.jsx";
import { getIPFSUrl } from "../utils/ipfs.js";

function CertificateLine(content) {
  return content;
}

function downloadCertificate(edit, events, networkName) {
  const date = new Date(edit.timestamp * 1000).toLocaleString();
  const regEvent = events.find((e) => !e.isPending && e.requestTime === undefined);
  const lines = [
    "═══════════════════════════════════════════════",
    "       GENE EDIT REGISTRATION CERTIFICATE     ",
    "═══════════════════════════════════════════════",
    `Token ID    : #${edit.tokenId}`,
    `Title       : ${edit.metadata?.title || "Untitled"}`,
    `Author      : ${edit.author}`,
    `Organism    : ${edit.metadata?.organism || "N/A"}`,
    `Target Loci : ${edit.metadata?.loci || "N/A"}`,
    `Sequence Hash: ${edit.sequenceHash}`,
    `IPFS CID    : ${edit.ipfsCID}`,
    `License     : ${edit.licenseType}`,
    `Registered  : ${date}`,
    `Network     : ${networkName}`,
    "───────────────────────────────────────────────",
    "This certificate confirms blockchain-based registration",
    "of the above gene edit sequence as an ERC-721 NFT.",
    "═══════════════════════════════════════════════",
  ].join("\n");

  const blob = new Blob([lines], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `GeneChain_Certificate_Token${edit.tokenId}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ProvenanceViewer() {
  const { networkName, networkId } = useApp();
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [edit, setEdit] = useState(null);
  const [licenseHistory, setLicenseHistory] = useState([]);
  const [error, setError] = useState("");

  async function handleSearch(e) {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError("");
    setEdit(null);
    setLicenseHistory([]);

    try {
      const tokenId = parseInt(query.trim());
      if (isNaN(tokenId) || tokenId < 1) throw new Error("Enter a valid token ID (positive integer).");
      const [details, history] = await Promise.all([
        getEditDetails(tokenId),
        getAllLicenseRequests(tokenId).catch(() => []),
      ]);
      setEdit(details);
      setLicenseHistory(history);
    } catch (err) {
      setError(err.message || "Token not found.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="page-title">Provenance Viewer</h1>
        <p className="page-subtitle">View the complete audit trail for any registered gene edit</p>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="flex gap-3">
        <input
          id="provenance-search"
          className="input flex-1"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Enter Token ID (e.g. 1)"
        />
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? <div className="spinner w-4 h-4" /> : "Search"}
        </button>
      </form>

      {error && (
        <div className="p-3 rounded-lg bg-danger/10 border border-danger/30 text-danger text-sm">{error}</div>
      )}

      {edit && (
        <div className="space-y-4 animate-slide-up">
          {/* Registration Info */}
          <div className="card space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-text">{edit.metadata?.title || "Untitled"}</h2>
                <div className="font-mono text-xs text-text-dim mt-0.5">Token #{edit.tokenId}</div>
              </div>
              <div className="flex gap-2 flex-wrap">
                <span className={`badge ${edit.isActive ? "bg-accent/10 text-accent border-accent/20" : "bg-muted/10 text-muted border-muted/20"}`}>
                  {edit.isActive ? "Active" : "Inactive"}
                </span>
                <span className="badge border-border text-text-dim">{edit.licenseType}</span>
              </div>
            </div>

            {edit.metadata?.description && (
              <p className="text-sm text-text-dim">{edit.metadata.description}</p>
            )}

            <div className="divider" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-text-dim">Author</span>
                <div className="font-mono text-xs text-text mt-0.5">{edit.author}</div>
              </div>
              <div>
                <span className="text-text-dim">Registered</span>
                <div className="text-text mt-0.5">{new Date(edit.timestamp * 1000).toLocaleString()}</div>
              </div>
              <div>
                <span className="text-text-dim">Organism</span>
                <div className="text-text mt-0.5">{edit.metadata?.organism || "N/A"}</div>
              </div>
              <div>
                <span className="text-text-dim">Target Loci</span>
                <div className="text-text mt-0.5">{edit.metadata?.loci || "N/A"}</div>
              </div>
              <div className="sm:col-span-2">
                <span className="text-text-dim">Sequence Hash (keccak256)</span>
                <div className="font-mono text-xs text-info mt-0.5 break-all">{edit.sequenceHash}</div>
              </div>
              <div className="sm:col-span-2">
                <span className="text-text-dim">IPFS CID</span>
                <div className="flex items-center gap-2 mt-0.5">
                  <a
                    href={getIPFSUrl(edit.ipfsCID)}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-xs text-info hover:underline truncate"
                  >
                    {edit.ipfsCID}
                  </a>
                  <button
                    onClick={() => navigator.clipboard.writeText(edit.ipfsCID)}
                    className="text-text-dim hover:text-accent text-xs flex-shrink-0"
                    title="Copy CID"
                  >
                    📋
                  </button>
                </div>
              </div>
            </div>

            <button
              onClick={() => downloadCertificate(edit, licenseHistory, networkName)}
              className="btn-primary text-sm"
              id="download-cert-btn"
            >
              ⬇ Download Proof of Registration
            </button>
          </div>

          {/* License History */}
          <div className="card">
            <h2 className="font-semibold text-text mb-4">License History ({licenseHistory.length})</h2>
            {licenseHistory.length === 0 ? (
              <div className="text-text-dim text-sm py-4 text-center">No license requests recorded.</div>
            ) : (
              <div className="space-y-2">
                {licenseHistory.map((req, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-bg border border-border/50">
                    <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${req.isPending ? "bg-warning" : "bg-accent"}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs text-text">{req.requester?.slice(0, 6)}...{req.requester?.slice(-4)}</span>
                        <span className={`badge text-xs ${req.isPending ? "bg-warning/10 text-warning border-warning/20" : "bg-accent/10 text-accent border-accent/20"}`}>
                          {req.isPending ? "Pending" : "Resolved"}
                        </span>
                      </div>
                      <div className="text-xs text-text-dim mt-0.5">{req.purpose}</div>
                      <div className="text-xs text-muted">{new Date(req.requestTime * 1000).toLocaleString()}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick links */}
          <div className="flex gap-3">
            <button onClick={() => navigate(`/my-edits`)} className="btn-secondary text-sm">
              Manage Licenses
            </button>
            {networkId === 11155111 && (
              <a
                href={`https://sepolia.etherscan.io/address/${edit.author}`}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary text-sm"
              >
                View on Etherscan ↗
              </a>
            )}
          </div>
        </div>
      )}

      {!edit && !loading && !error && (
        <div className="card text-center py-12">
          <div className="text-5xl mb-4">🔍</div>
          <div className="text-text font-semibold">Enter a Token ID to view provenance</div>
          <div className="text-text-dim text-sm mt-1">See the full registration and licensing audit trail</div>
        </div>
      )}
    </div>
  );
}
