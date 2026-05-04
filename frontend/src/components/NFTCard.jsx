import { useState } from "react";
import toast from "react-hot-toast";
import { requestLicense as requestLicenseTx } from "../utils/contract.js";
import { useAuth } from "../context/AuthContext.jsx";
import StatusBadge from "./StatusBadge.jsx";
import Modal from "./Modal.jsx";

const API = import.meta.env.VITE_BACKEND_URL || "http://localhost:3001";
const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS || "";

const LICENSE = {
  "CC-BY": "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  "CC-BY-NC": "bg-blue-500/15 text-blue-300 border-blue-500/30",
  CC0: "bg-teal-500/15 text-teal-300 border-teal-500/30",
  MIT: "bg-purple-500/15 text-purple-300 border-purple-500/30",
  "All-Rights-Reserved": "bg-red-500/15 text-red-300 border-red-500/30",
  Custom: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
};

function short(value) {
  if (!value) return "N/A";
  return value.length > 14 ? `${value.slice(0, 6)}...${value.slice(-4)}` : value;
}

export default function NFTCard(props) {
  const {
    _id,
    tokenId,
    title,
    authorWallet,
    authorUsername,
    author,
    licenseType,
    ipfsCID,
    status,
    organism,
    createdAt,
    timestamp,
    similarityScore,
    showActions = true,
    onChanged,
  } = props;
  const { isAuthenticated, walletAddress, getAuthHeader } = useAuth();
  const [modal, setModal] = useState(false);
  const [purpose, setPurpose] = useState("");
  const [loading, setLoading] = useState(false);
  const owner = authorWallet || author;
  const isOwner = walletAddress && owner && walletAddress.toLowerCase() === owner.toLowerCase();
  const approved = status === "approved" || Boolean(tokenId);
  const canRequest = showActions && approved && isAuthenticated && !isOwner;
  const hue = ((Number(tokenId || 7) * 47) % 360);
  const date = createdAt ? new Date(createdAt).toLocaleDateString() : timestamp ? new Date(Number(timestamp) * 1000).toLocaleDateString() : "Pending";

  async function requestLicense() {
    if (!purpose.trim()) return toast.error("Please enter a license purpose.");
    setLoading(true);
    try {
      toast.loading("Confirm in MetaMask...", { id: "license" });
      const { txHash } = await requestLicenseTx(tokenId, purpose);
      toast.loading(`Transaction submitted: ${short(txHash)}`, { id: "license" });
      const res = await fetch(`${API}/api/licenses/request`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeader() },
        body: JSON.stringify({ tokenId, purpose, transactionHash: txHash }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "License request failed");
      toast.success("Confirmed! License request recorded.", { id: "license" });
      setModal(false);
      setPurpose("");
      onChanged?.();
    } catch (err) {
      toast.error(err.message, { id: "license" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <article className="overflow-hidden rounded-xl border border-[#1e1e2e] bg-[#12121a] transition hover:border-[#00ff88]/40 hover:shadow-lg hover:shadow-[#00ff88]/5">
        <div className="flex h-32 items-end justify-between p-4" style={{ background: `linear-gradient(135deg, hsl(${hue},70%,30%), #0a0a0f)` }}>
          <div className="text-sm font-mono text-white/80">{tokenId ? `GeneChain #${tokenId}` : "Pending Review"}</div>
          <div className="text-3xl font-black text-white/20">DNA</div>
        </div>
        <div className="space-y-3 p-5">
          <div>
            <h3 className="line-clamp-2 text-base font-bold text-white">{title || "Untitled Gene Edit"}</h3>
            <p className="mt-1 text-xs text-[#6b7280]">by {authorUsername || short(owner)}</p>
          </div>
          <div className="space-y-1 text-sm text-[#9ca3af]">
            <p>Organism: <span className="text-white">{organism || props.metadata?.organism || "Not specified"}</span></p>
            <p>Registered: <span className="text-white">{date}</span></p>
            <p>CID: <span className="font-mono text-white">{short(ipfsCID)}</span></p>
            {Number.isFinite(similarityScore) && <p>Similarity: <span className="text-white">{Math.round(similarityScore)}%</span></p>}
          </div>
          <div className="flex flex-wrap gap-2">
            <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${LICENSE[licenseType] || "border-gray-500/30 bg-gray-500/15 text-gray-300"}`}>{licenseType || "CC-BY"}</span>
            <StatusBadge status={status || (approved ? "approved" : "draft")} />
          </div>
          {approved && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              {CONTRACT_ADDRESS && <a className="rounded-lg border border-[#1e1e2e] px-3 py-2 text-center text-xs text-[#9ca3af] transition hover:text-white" href={`https://sepolia.etherscan.io/token/${CONTRACT_ADDRESS}?a=${tokenId}`} target="_blank" rel="noreferrer">Etherscan</a>}
              {ipfsCID && <a className="rounded-lg border border-[#1e1e2e] px-3 py-2 text-center text-xs text-[#9ca3af] transition hover:text-white" href={`https://gateway.pinata.cloud/ipfs/${ipfsCID}`} target="_blank" rel="noreferrer">IPFS</a>}
            </div>
          )}
          {canRequest && <button onClick={() => setModal(true)} className="w-full rounded-lg bg-[#00ff88] px-4 py-2 text-sm font-bold text-black transition hover:scale-[1.02]">Request License</button>}
        </div>
      </article>
      <Modal open={modal} title={`Request License for #${tokenId}`} onClose={() => setModal(false)} footer={
        <div className="flex justify-end gap-3">
          <button onClick={() => setModal(false)} className="rounded-lg border border-[#1e1e2e] px-4 py-2 text-sm text-[#9ca3af]">Cancel</button>
          <button onClick={requestLicense} disabled={loading} className="rounded-lg bg-[#00ff88] px-4 py-2 text-sm font-bold text-black disabled:opacity-60">{loading ? "Submitting..." : "Submit Request"}</button>
        </div>
      }>
        <textarea className="min-h-32 w-full rounded-lg border border-[#1e1e2e] bg-[#0a0a0f] px-4 py-3 text-white outline-none focus:ring-2 focus:ring-[#00ff88]" value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="Describe your intended research or commercial use." />
      </Modal>
    </>
  );
}
