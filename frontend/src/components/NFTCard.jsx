import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { findLicenseRequestTransaction, requestLicense as requestLicenseTx } from "../utils/contract.js";
import { useAuth } from "../context/AuthContext.jsx";
import StatusBadge from "./StatusBadge.jsx";
import Modal from "./Modal.jsx";
import { HashDisplay } from "./ui.jsx";
import LicenseAgreementBuilder from "./LicenseAgreementBuilder.jsx";

const API = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");
const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS || "";

const LICENSE = {
  "CC-BY": "border-emerald-400/30 bg-emerald-400/10 text-emerald-200",
  "CC-BY-NC": "border-blue-400/30 bg-blue-400/10 text-blue-200",
  CC0: "border-teal-400/30 bg-teal-400/10 text-teal-200",
  MIT: "border-purple-400/30 bg-purple-400/10 text-purple-200",
  "All-Rights-Reserved": "border-red-400/30 bg-red-400/10 text-red-200",
  Custom: "border-indigo-400/30 bg-indigo-400/10 text-indigo-200",
};

function short(value, head = 6, tail = 4) {
  if (!value) return "N/A";
  return value.length > head + tail + 3 ? `${value.slice(0, head)}...${value.slice(-tail)}` : value;
}

function riskTone(score) {
  if (!Number.isFinite(score)) return "border-white/10 bg-white/[0.04] text-slate-400";
  if (score >= 80) return "border-red-400/30 bg-red-400/10 text-red-200";
  if (score >= 60) return "border-amber-400/30 bg-amber-400/10 text-amber-200";
  return "border-emerald-400/30 bg-emerald-400/10 text-emerald-200";
}

export default function NFTCard(props) {
  const {
    tokenId,
    title,
    authorWallet,
    authorUsername,
    author,
    licenseType,
    ipfsCID,
    status,
    organism,
    targetLoci,
    createdAt,
    timestamp,
    similarityScore,
    showActions = true,
    demo = false,
    onChanged,
  } = props;
  const { isAuthenticated, walletAddress, getAuthHeader } = useAuth();
  const [modal, setModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const owner = authorWallet || author;
  const isOwner = walletAddress && owner && walletAddress.toLowerCase() === owner.toLowerCase();
  const approved = status === "approved" || status === "verified" || Boolean(tokenId);
  const canRequest = showActions && approved && isAuthenticated && !isOwner && !demo;
  const hue = ((Number(tokenId || title?.length || 7) * 47) % 360);
  const date = createdAt ? new Date(createdAt).toLocaleDateString() : timestamp ? new Date(Number(timestamp) * 1000).toLocaleDateString() : "Pending";
  const etherscanUrl = CONTRACT_ADDRESS && tokenId ? `https://sepolia.etherscan.io/token/${CONTRACT_ADDRESS}?a=${tokenId}` : null;
  const ipfsUrl = ipfsCID ? `https://gateway.pinata.cloud/ipfs/${ipfsCID}` : null;

  async function requestLicense(agreement) {
    const nextPurpose = agreement?.purpose || "";
    if (!nextPurpose.trim()) return toast.error("Please enter a license purpose.");
    setLoading(true);
    try {
      const recoveryKey = `genechain:license-request:${walletAddress?.toLowerCase()}:${tokenId}`;
      let pending = null;
      try { pending = JSON.parse(localStorage.getItem(recoveryKey)); } catch { /* ignore invalid recovery state */ }
      let txHash = pending?.transactionHash;
      if (!txHash) txHash = await findLicenseRequestTransaction(tokenId, walletAddress, nextPurpose);
      if (!txHash) {
        toast.loading("Confirm in MetaMask...", { id: "license" });
        ({ txHash } = await requestLicenseTx(tokenId, nextPurpose));
        localStorage.setItem(recoveryKey, JSON.stringify({ transactionHash: txHash, purpose: nextPurpose, agreement }));
      } else {
        toast.loading("Recovering your confirmed blockchain request...", { id: "license" });
      }
      toast.loading(`Transaction submitted: ${short(txHash)}`, { id: "license" });
      const res = await fetch(`${API}/api/licenses/request`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeader() },
        body: JSON.stringify({ tokenId, purpose: nextPurpose, transactionHash: txHash, ...agreement }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "License request failed");
      localStorage.removeItem(recoveryKey);
      toast.success("License request sent.", { id: "license" });
      setModal(false);
      onChanged?.();
    } catch (err) {
      toast.error(err.message, { id: "license" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <article className="group relative overflow-hidden rounded-2xl border border-white/10 bg-[#101827]/80 shadow-xl shadow-black/25 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-[#00ff88]/40 hover:shadow-[0_24px_70px_rgba(0,255,136,0.11)]">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#00ff88]/60 to-transparent opacity-70" />
        <div className="relative h-40 overflow-hidden p-4" style={{ background: `radial-gradient(circle at 25% 25%, hsl(${hue}, 85%, 42%), transparent 38%), linear-gradient(135deg, hsl(${hue},70%,20%), #05070d)` }}>
          <div className="animated-grid absolute inset-0 opacity-25" />
          <div className="dna-rail absolute left-0 right-0 top-1/2 h-20 -translate-y-1/2 opacity-40" />
          <div className="relative flex items-start justify-between">
            <span className="rounded-full border border-white/15 bg-black/25 px-3 py-1 font-mono text-xs font-bold text-white/90">
              {tokenId ? `Token #${tokenId}` : demo ? "Demo Preview" : "Awaiting Token"}
            </span>
            <span className="rounded-full border border-[#22d3ee]/25 bg-[#22d3ee]/10 px-3 py-1 text-xs font-bold text-[#67e8f9]">ERC-721</span>
          </div>
          <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-white/55">GeneChain Registry</p>
              <p className="mt-1 text-2xl font-black tracking-tight text-white">DNA Asset</p>
            </div>
            <div className="h-12 w-12 rounded-2xl border border-white/15 bg-white/10 backdrop-blur" />
          </div>
        </div>

        <div className="space-y-4 p-5">
          <div className="flex flex-wrap gap-2">
            <StatusBadge status={status || (approved ? "approved" : "draft")} />
            <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${LICENSE[licenseType] || "border-white/10 bg-white/[0.04] text-slate-300"}`}>{licenseType || "CC-BY"}</span>
            {Number.isFinite(similarityScore) && <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${riskTone(similarityScore)}`}>{Math.round(similarityScore)}% risk</span>}
          </div>

          <div>
            <h3 className="line-clamp-2 text-lg font-black leading-snug tracking-tight text-slate-50 group-hover:text-[#00ff88]">{title || "Untitled Gene Edit"}</h3>
            <p className="mt-1 text-xs text-slate-400">by {authorUsername || props.authorProfile?.displayName || short(owner)}</p>
            {(props.authorInstitution || props.authorProfile?.institution) && <p className="mt-1 text-xs text-slate-500">{props.authorInstitution || props.authorProfile?.institution}</p>}
          </div>

          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <dt className="text-xs text-slate-500">Organism</dt>
              <dd className="mt-1 truncate font-semibold text-slate-100">{organism || props.metadata?.organism || "Not specified"}</dd>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <dt className="text-xs text-slate-500">Target loci</dt>
              <dd className="mt-1 truncate font-semibold text-slate-100">{targetLoci || props.metadata?.loci || "N/A"}</dd>
            </div>
          </dl>

          <HashDisplay label="Encrypted IPFS Payload" value={ipfsCID} />
          <div className="text-xs text-slate-500">Registered: <span className="text-slate-300">{date}</span></div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <Link to={tokenId ? `/verify/token/${tokenId}` : props._id ? `/similarity/report/${props._id}` : "/explore"} className="ghost-button px-3 py-2 text-center text-xs">View Details</Link>
            {etherscanUrl ? <a className="ghost-button px-3 py-2 text-center text-xs" href={etherscanUrl} target="_blank" rel="noreferrer">Etherscan</a> : <button className="ghost-button px-3 py-2 text-xs opacity-50" disabled>Etherscan</button>}
            {ipfsUrl && <a className="ghost-button col-span-2 px-3 py-2 text-center text-xs" href={ipfsUrl} target="_blank" rel="noreferrer">View IPFS</a>}
            {props._id && <Link to={`/similarity/report/${props._id}`} className="ghost-button col-span-2 px-3 py-2 text-center text-xs">Similarity Report</Link>}
          </div>
          {canRequest && <button onClick={() => setModal(true)} className="premium-button w-full px-4 py-2 text-sm">Request Use / License</button>}
        </div>
      </article>

      <Modal open={modal} title={`License Agreement Builder for #${tokenId}`} onClose={() => setModal(false)}>
        <LicenseAgreementBuilder edit={props} requesterWallet={walletAddress} loading={loading} onSubmit={requestLicense} />
      </Modal>
    </>
  );
}
