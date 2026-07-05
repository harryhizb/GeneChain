import { useState } from "react";
import { Link } from "react-router-dom";
import useContract from "../hooks/useContract.js";
import { useWeb3 } from "../context/Web3Context.jsx";
import { getIPFSUrl } from "../utils/ipfs.js";
import { EmptyState, HashDisplay, NetworkBadge, PageHeader, Timeline } from "../components/ui.jsx";
import DataIntegrityInspector from "../components/DataIntegrityInspector.jsx";

const API = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");

function downloadCertificate(edit, networkName) {
  const date = new Date(edit.timestamp * 1000).toLocaleString();
  const lines = [
    "GeneChain Certificate of Registration",
    `Token ID: #${edit.tokenId}`,
    `Title: ${edit.metadata?.title || "Untitled"}`,
    `Owner: ${edit.author}`,
    `Organism: ${edit.metadata?.organism || "N/A"}`,
    `Target Loci: ${edit.metadata?.loci || edit.metadata?.targetLoci || "N/A"}`,
    `Sequence Hash: ${edit.sequenceHash}`,
    `IPFS CID: ${edit.ipfsCID}`,
    `License: ${edit.licenseType}`,
    `Timestamp: ${date}`,
    `Network: ${networkName}`,
    "This proof references encrypted off-chain storage and an immutable ERC-721 registry entry.",
  ].join("\n");
  const blob = new Blob([lines], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `GeneChain_Certificate_Token${edit.tokenId}.txt`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function Provenance() {
  const { networkName, networkId } = useWeb3();
  const { getEditDetails, getAllLicenseRequests } = useContract();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [edit, setEdit] = useState(null);
  const [integrityGeneEditId, setIntegrityGeneEditId] = useState("");
  const [licenseHistory, setLicenseHistory] = useState([]);
  const [error, setError] = useState("");

  async function handleSearch(e) {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError("");
    setEdit(null);
    setIntegrityGeneEditId("");
    setLicenseHistory([]);
    try {
      const tokenId = parseInt(query.trim());
      if (Number.isNaN(tokenId) || tokenId < 1) throw new Error("Enter a valid Token ID.");
      const [details, history] = await Promise.all([
        getEditDetails(tokenId),
        getAllLicenseRequests(tokenId).catch(() => []),
      ]);
      setEdit(details);
      setLicenseHistory(history);
      fetch(`${API}/api/certificates/verify?query=${tokenId}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => setIntegrityGeneEditId(data?.geneEdit?._id || ""))
        .catch(() => {});
    } catch (err) {
      setError(err.message || "Token not found.");
    } finally {
      setLoading(false);
    }
  }

  const timeline = edit ? [
    { title: "Uploaded", description: "Researcher prepared sequence and metadata for registration." },
    { title: "Encrypted", description: "Payload encrypted before off-chain storage." },
    { title: "Stored on IPFS", description: "Encrypted sequence stored as a content-addressed CID.", hash: edit.ipfsCID },
    { title: "NFT minted", description: `ERC-721 token #${edit.tokenId} registered on ${networkName || "Sepolia"}.`, time: new Date(edit.timestamp * 1000).toLocaleString() },
    { title: "Admin verified", description: "Admin verification status is reflected in GeneChain registry metadata." },
    ...licenseHistory.map((request) => ({ title: request.isPending ? "License requested" : "License event", description: request.purpose, time: new Date(request.requestTime * 1000).toLocaleString() })),
  ] : [];

  return (
    <div className="mx-auto max-w-7xl space-y-8 p-6">
      <PageHeader eyebrow="Proof and provenance" title="Certificate Verification" description="Search by token ID to inspect the official GeneChain registration proof, encrypted IPFS pointer, and on-chain license trail." actions={<NetworkBadge label={networkName || "Sepolia"} active={Boolean(networkId)} />} />

      <form onSubmit={handleSearch} className="surface flex flex-col gap-3 p-3 md:flex-row">
        <input className="premium-input flex-1" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Enter token ID, certificate ID, or hash" />
        <button type="submit" disabled={loading} className="premium-button min-w-[140px]">{loading ? "Searching..." : "Verify"}</button>
      </form>

      {error && <div className="rounded-2xl border border-red-400/30 bg-red-400/10 p-4 text-red-100">{error}</div>}

      {edit ? (
        <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
          <section className="surface gradient-border p-6 print:bg-white print:text-black">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.28em] text-[#00ff88]">GeneChain Certificate</p>
                <h2 className="mt-3 text-3xl font-black tracking-tight text-white print:text-black">Certificate of Registration</h2>
                <p className="mt-2 font-mono text-[#22d3ee]">Token #{edit.tokenId}</p>
              </div>
              <div className="grid h-24 w-24 grid-cols-4 gap-1 rounded-2xl border border-white/10 bg-black/20 p-2">
                {Array.from({ length: 16 }).map((_, i) => <div key={i} className={`rounded-sm ${i % 3 === 0 ? "bg-[#00ff88]" : i % 4 === 0 ? "bg-[#22d3ee]" : "bg-white/15"}`} />)}
              </div>
            </div>

            <div className="mt-8 space-y-4">
              <div>
                <p className="text-sm text-slate-400">Gene Edit Title</p>
                <p className="text-xl font-black text-white print:text-black">{edit.metadata?.title || "Untitled"}</p>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"><p className="text-xs text-slate-500">Owner</p><p className="mt-1 truncate font-mono text-sm text-white print:text-black">{edit.author}</p></div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"><p className="text-xs text-slate-500">Timestamp</p><p className="mt-1 text-sm font-bold text-white print:text-black">{new Date(edit.timestamp * 1000).toLocaleString()}</p></div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"><p className="text-xs text-slate-500">License</p><p className="mt-1 text-sm font-bold text-white print:text-black">{edit.licenseType}</p></div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"><p className="text-xs text-slate-500">Verification</p><p className="mt-1 text-sm font-bold text-[#00ff88]">On-chain Provenance</p></div>
              </div>
              <HashDisplay label="Sequence Hash" value={edit.sequenceHash} />
              <HashDisplay label="IPFS CID" value={edit.ipfsCID} />
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button onClick={() => downloadCertificate(edit, networkName)} className="premium-button">Download Certificate</button>
              <a href={`https://sepolia.etherscan.io/token/${import.meta.env.VITE_CONTRACT_ADDRESS}?a=${edit.tokenId}`} target="_blank" rel="noreferrer" className="ghost-button">View Etherscan</a>
              <a href={getIPFSUrl(edit.ipfsCID)} target="_blank" rel="noreferrer" className="ghost-button">View IPFS</a>
              <button onClick={() => navigator.clipboard.writeText(window.location.href)} className="ghost-button">Copy Link</button>
            </div>
          </section>

          <section className="surface p-6">
            <h2 className="mb-5 text-xl font-black text-white">On-chain Provenance Timeline</h2>
            <Timeline items={timeline} />
          </section>
          <DataIntegrityInspector geneEditId={integrityGeneEditId} />
        </div>
      ) : !loading && !error ? (
        <EmptyState title="Verify a GeneChain certificate" description="Enter a token ID to render the certificate card, sequence hash, encrypted IPFS CID, and license event trail." />
      ) : null}

      <div className="flex justify-center">
        <Link to="/explore" className="text-sm font-bold text-[#00ff88]">Back to public registry</Link>
      </div>
    </div>
  );
}
