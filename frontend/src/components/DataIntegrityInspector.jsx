import { useState } from "react";
import { HashDisplay } from "./ui.jsx";

const API = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");

function Field({ label, value }) {
  return <div className="min-w-0 rounded-xl border border-white/10 bg-white/[0.03] p-3"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 break-all text-sm font-semibold text-slate-100">{value || "Not available"}</p></div>;
}

export default function DataIntegrityInspector({ geneEditId, initialData }) {
  const [data, setData] = useState(initialData || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function verify() {
    if (!geneEditId) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API}/api/integrity/gene-edit/${geneEditId}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Integrity verification failed.");
      setData(json);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const onChain = data?.onChain || {};
  const database = data?.database || {};
  const ipfs = data?.ipfs || {};

  return (
    <section className="surface p-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.24em] text-[#22d3ee]">Integrity Inspector</p>
          <h2 className="mt-2 text-2xl font-black text-white">On-chain / Off-chain Data Inspector</h2>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {data && <span className={`rounded-full border px-3 py-1 text-xs font-bold ${data.verified ? "border-[#00ff88]/30 bg-[#00ff88]/10 text-[#00ff88]" : "border-red-400/30 bg-red-400/10 text-red-200"}`}>{data.verified ? "Integrity Verified" : "Mismatch Detected"}</span>}
          <button onClick={verify} disabled={loading || !geneEditId} className="premium-button px-4 py-2 text-sm">{loading ? "Verifying..." : "Verify Integrity"}</button>
        </div>
      </div>
      {error && <div className="mt-4 rounded-2xl border border-red-400/30 bg-red-400/10 p-4 text-red-100">{error}</div>}
      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <div className="min-w-0 space-y-3"><h3 className="font-black text-white">On-chain Data</h3><Field label="Contract address" value={onChain.contractAddress} /><Field label="Network" value={onChain.network || "Sepolia"} /><Field label="Token ID" value={onChain.tokenId} /><Field label="Owner" value={onChain.owner} /><Field label="Metadata URI / CID" value={onChain.metadataURI || onChain.ipfsCID} /><HashDisplay label="Sequence hash" value={onChain.sequenceHash} /><HashDisplay label="Transaction hash" value={onChain.transactionHash} /></div>
        <div className="min-w-0 space-y-3"><h3 className="font-black text-white">Off-chain Database Data</h3><Field label="MongoDB record ID" value={database.mongoId} /><Field label="Certificate ID" value={database.certificateId} /><Field label="Gene title" value={database.geneTitle} /><Field label="Owner address" value={database.ownerAddress} /><Field label="Registration status" value={database.reviewStatus} /><Field label="Certificate status" value={database.certificateStatus} /><HashDisplay label="Stored IPFS CID" value={database.ipfsCID || database.metadataCID} /></div>
        <div className="min-w-0 space-y-3"><h3 className="font-black text-white">IPFS Metadata</h3>{ipfs.unavailable ? <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-100">IPFS unavailable right now.</div> : null}<Field label="CID" value={database.metadataCID || database.ipfsCID} /><Field label="Metadata name/title" value={ipfs.title || ipfs.name} /><Field label="Description" value={ipfs.description} /><Field label="License type" value={ipfs.licenseType} /><Field label="Encrypted payload reference" value={ipfs.ipfsCID || database.ipfsCID} /><Field label="File name" value={ipfs.fileName} /><Field label="Upload timestamp" value={ipfs.createdAt} /></div>
      </div>
      {data?.checks?.length ? <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{data.checks.map((check) => <div key={check.key} className={`min-w-0 rounded-2xl border p-3 ${check.passed === false ? "border-red-400/30 bg-red-400/10" : check.passed === null ? "border-amber-400/30 bg-amber-400/10" : "border-[#00ff88]/30 bg-[#00ff88]/10"}`}><p className="font-bold text-white">{check.passed === false ? "Warning" : check.passed === null ? "Not available" : "Matched"}: {check.label}</p><p className="mt-1 break-all text-xs leading-5 text-slate-400">Expected {check.expected || "N/A"} / Actual {check.actual || "N/A"}</p></div>)}</div> : null}
    </section>
  );
}
