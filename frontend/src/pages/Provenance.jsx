import { useState } from "react";
import { Link } from "react-router-dom";
import useContract from "../hooks/useContract.js";
import { useWeb3 } from "../context/Web3Context.jsx";
import { getIPFSUrl } from "../utils/ipfs.js";

function downloadCertificate(edit, events, networkName) {
  const date = new Date(edit.timestamp * 1000).toLocaleString();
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

export default function Provenance() {
  const { networkName, networkId } = useWeb3();
  const { getEditDetails, getAllLicenseRequests } = useContract();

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
      if (isNaN(tokenId) || tokenId < 1) throw new Error("Enter a valid Token ID (positive integer).");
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
    <div className="p-6 md:p-8 max-w-4xl mx-auto space-y-8">
      <div className="border-b border-[#1e1e2e] pb-6">
        <h1 className="text-3xl font-bold text-white mb-2">Provenance Viewer</h1>
        <p className="text-[#6b7280]">View the complete audit trail and registration history for any gene edit</p>
      </div>

      <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#6b7280] text-xl">🔍</span>
          <input
            type="text"
            className="w-full bg-[#12121a] border border-[#1e1e2e] rounded-xl pl-12 pr-4 py-3.5 text-white focus:outline-none focus:ring-2 focus:ring-[#00ff88]"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter Token ID (e.g. 1)"
          />
        </div>
        <button type="submit" disabled={loading} className="px-8 py-3.5 bg-[#00ff88] text-black font-bold rounded-xl hover:bg-[#00e87a] disabled:opacity-50 transition-colors flex items-center justify-center min-w-[120px]">
          {loading ? <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin" /> : "Search"}
        </button>
      </form>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-red-400">
          ⚠️ {error}
        </div>
      )}

      {edit && (
        <div className="space-y-6 animate-fade-in">
          {/* Registration Info */}
          <div className="bg-[#12121a] border border-[#1e1e2e] rounded-xl p-6 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
              <div>
                <h2 className="text-2xl font-bold text-white">{edit.metadata?.title || "Untitled"}</h2>
                <div className="font-mono text-[#00ff88] mt-1">Token #{edit.tokenId}</div>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${edit.isActive ? "bg-[#00ff88]/10 text-[#00ff88] border-[#00ff88]/20" : "bg-red-500/10 text-red-400 border-red-500/20"}`}>
                  {edit.isActive ? "Active" : "Inactive"}
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[#1e1e2e] text-[#6b7280] border border-[#1e1e2e]">
                  {edit.licenseType}
                </span>
              </div>
            </div>

            {edit.metadata?.description && (
              <p className="text-[#6b7280] text-sm leading-relaxed mb-6">{edit.metadata.description}</p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-6 text-sm border-t border-[#1e1e2e] pt-6">
              <div>
                <span className="text-[#6b7280] block mb-1">Author Address</span>
                <div className="font-mono text-white bg-[#0a0a0f] border border-[#1e1e2e] rounded px-3 py-2 text-xs truncate">
                  {edit.author}
                </div>
              </div>
              <div>
                <span className="text-[#6b7280] block mb-1">Registered On</span>
                <div className="text-white bg-[#0a0a0f] border border-[#1e1e2e] rounded px-3 py-2 text-xs">
                  {new Date(edit.timestamp * 1000).toLocaleString()}
                </div>
              </div>
              <div>
                <span className="text-[#6b7280] block mb-1">Organism</span>
                <div className="text-white bg-[#0a0a0f] border border-[#1e1e2e] rounded px-3 py-2 text-xs">
                  {edit.metadata?.organism || "N/A"}
                </div>
              </div>
              <div>
                <span className="text-[#6b7280] block mb-1">Target Loci</span>
                <div className="text-white bg-[#0a0a0f] border border-[#1e1e2e] rounded px-3 py-2 text-xs">
                  {edit.metadata?.loci || "N/A"}
                </div>
              </div>
              <div className="sm:col-span-2">
                <span className="text-[#6b7280] block mb-1">Sequence Hash (keccak256)</span>
                <div className="font-mono text-blue-400 bg-[#0a0a0f] border border-[#1e1e2e] rounded px-3 py-2 text-xs break-all">
                  {edit.sequenceHash}
                </div>
              </div>
              <div className="sm:col-span-2">
                <span className="text-[#6b7280] block mb-1">IPFS CID (Encrypted Sequence)</span>
                <div className="flex items-center gap-2 bg-[#0a0a0f] border border-[#1e1e2e] rounded px-3 py-2">
                  <a href={getIPFSUrl(edit.ipfsCID)} target="_blank" rel="noreferrer" className="font-mono text-blue-400 hover:underline text-xs truncate flex-1">
                    {edit.ipfsCID}
                  </a>
                  <button onClick={() => navigator.clipboard.writeText(edit.ipfsCID)} className="text-[#6b7280] hover:text-white px-2" title="Copy CID">
                    📋
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-[#1e1e2e]">
              <button onClick={() => downloadCertificate(edit, licenseHistory, networkName)} className="w-full sm:w-auto px-6 py-2 border border-[#1e1e2e] hover:border-[#6b7280] text-white rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2">
                <span>⬇️</span> Download Proof of Registration
              </button>
            </div>
          </div>

          {/* License History */}
          <div className="bg-[#12121a] border border-[#1e1e2e] rounded-xl p-6 shadow-xl">
            <h2 className="text-xl font-bold text-white mb-4">License Audit Trail ({licenseHistory.length})</h2>
            {licenseHistory.length === 0 ? (
              <div className="text-[#6b7280] text-sm py-8 text-center border border-dashed border-[#1e1e2e] rounded-lg">
                No license requests recorded for this token.
              </div>
            ) : (
              <div className="space-y-3">
                {licenseHistory.map((req, i) => (
                  <div key={i} className="flex items-start gap-4 p-4 rounded-lg bg-[#0a0a0f] border border-[#1e1e2e]">
                    <div className={`w-2.5 h-2.5 rounded-full mt-1.5 flex-shrink-0 ${req.isPending ? "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.5)]" : "bg-[#00ff88] shadow-[0_0_8px_rgba(0,255,136,0.5)]"}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-4 mb-1">
                        <span className="font-mono text-sm text-white truncate">{req.requester}</span>
                        <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider ${req.isPending ? "bg-amber-400/10 text-amber-400" : "bg-[#00ff88]/10 text-[#00ff88]"}`}>
                          {req.isPending ? "Pending" : "Resolved"}
                        </span>
                      </div>
                      <p className="text-sm text-[#6b7280] mb-2">{req.purpose}</p>
                      <div className="text-xs text-[#6b7280] opacity-70">
                        Requested: {new Date(req.requestTime * 1000).toLocaleString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          <div className="flex justify-center gap-4">
             <Link to="/explore" className="text-[#00ff88] text-sm font-medium hover:underline">← Back to Explore</Link>
          </div>
        </div>
      )}

      {!edit && !loading && !error && (
        <div className="text-center py-20 border border-[#1e1e2e] border-dashed rounded-xl">
          <div className="text-5xl mb-4 opacity-50">🔍</div>
          <div className="text-xl font-bold text-white mb-2">Search Provenance</div>
          <div className="text-[#6b7280] text-sm max-w-sm mx-auto">Enter a Token ID above to view its immutable registration record and license audit trail.</div>
        </div>
      )}
    </div>
  );
}
