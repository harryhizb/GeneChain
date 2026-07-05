import { Link } from "react-router-dom";
import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { encryptFile } from "../utils/encryption.js";
import LicenseStatusBadge from "./LicenseStatusBadge.jsx";
import ProfileMiniCard from "./ProfileMiniCard.jsx";

const API = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");

export default function LicenseRequestCard({ item, direction, onApprove, onReject, getAuthHeader, onChanged }) {
  const [showPreview, setShowPreview] = useState(false);
  const [providing, setProviding] = useState(false);
  const fileRef = useRef(null);
  const license = item.license || {};
  const agreement = item.agreement;
  const profile = direction === "incoming" ? item.requester : item.owner;
  const profileLabel = direction === "incoming" ? "Requester" : "Licensor";
  const verified = agreement?.verificationStatus === "verified" || license.verificationStatus === "verified";
  const approved = license.status === "approved";
  const rejected = license.status === "rejected";

  async function provideLicensedFile(file) {
    if (!file || !agreement?.agreementId || !agreement?.verificationHash) return;
    setProviding(true);
    try {
      const raw = await file.text();
      const encryptedContent = encryptFile(raw, agreement.verificationHash);
      const res = await fetch(`${API}/api/licenses/${agreement.agreementId}/provide-file`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeader?.() },
        body: JSON.stringify({ fileName: file.name, encryptedContent }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not provide licensed gene file.");
      toast.success("Licensed gene file provided for this agreement.");
      onChanged?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setProviding(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <article className="surface-card hover-lift p-5">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-black text-white">{license.geneEditTitle || item.geneEdit?.title}</h2>
            <LicenseStatusBadge status={license.status} verificationStatus={agreement?.verificationStatus || license.verificationStatus} />
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-bold text-slate-300">Token #{license.tokenId}</span>
          </div>
          <p className="mt-2 font-mono text-xs text-slate-500">{license.agreementId || license._id}</p>
          <div className="mt-4"><p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">{profileLabel}</p><ProfileMiniCard profile={profile} to={`/researchers/${profile?.walletAddress}`} /></div>
          <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3"><p className="text-xs text-slate-500">Purpose</p><p className="mt-1 text-sm font-semibold text-white">{license.purpose}</p></div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3"><p className="text-xs text-slate-500">Intended use</p><p className="mt-1 text-sm font-semibold text-white">{license.intendedUse || "Research"}</p></div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3"><p className="text-xs text-slate-500">Duration</p><p className="mt-1 text-sm font-semibold text-white">{license.duration || "N/A"}</p></div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3"><p className="text-xs text-slate-500">Commercial</p><p className="mt-1 text-sm font-semibold text-white">{license.commercialUseAllowed ? "Requested/Allowed" : "No"}</p></div>
          </div>
          {direction === "outgoing" && license.status === "pending" && <p className="mt-4 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-100">Waiting for owner approval.</p>}
          {direction === "outgoing" && rejected && <p className="mt-4 rounded-2xl border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-100">{license.rejectionReason || license.ownerFeedback || "Rejected by owner."}</p>}
          {direction === "outgoing" && approved && !verified && <p className="mt-4 rounded-2xl border border-[#22d3ee]/30 bg-[#22d3ee]/10 p-3 text-sm text-[#bae6fd]">License Approved - Verification Required.</p>}
          <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-500">
            <span>Created: {license.requestedAt ? new Date(license.requestedAt).toLocaleDateString() : "N/A"}</span>
            {license.approvedAt && <span>Approved: {new Date(license.approvedAt).toLocaleDateString()}</span>}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2 lg:w-48 lg:flex-col">
          <Link className="ghost-button px-3 py-2 text-center text-xs" to={`/researchers/${profile?.walletAddress}`}>View Profile</Link>
          {item.geneEdit?._id && <Link className="ghost-button px-3 py-2 text-center text-xs" to={`/verify/token/${license.tokenId}`}>View Gene Edit</Link>}
          {agreement ? <Link className="ghost-button px-3 py-2 text-center text-xs" to={`/licenses/agreement/${license.agreementId}`}>View Agreement</Link> : <button onClick={() => setShowPreview((value) => !value)} className="ghost-button px-3 py-2 text-center text-xs">View Agreement Preview</button>}
          {direction === "incoming" && license.status === "pending" && <button onClick={() => onApprove(item)} className="premium-button px-3 py-2 text-xs">Approve</button>}
          {direction === "incoming" && license.status === "pending" && <button onClick={() => onReject(item)} className="rounded-2xl border border-red-400/30 bg-red-400/10 px-3 py-2 text-xs font-bold text-red-100">Reject</button>}
          {direction === "incoming" && approved && agreement && <button onClick={() => fileRef.current?.click()} disabled={providing} className="premium-button px-3 py-2 text-xs">{providing ? "Uploading..." : agreement.licensedFileEncrypted ? "Replace Gene File" : "Provide Gene File"}</button>}
          <input ref={fileRef} type="file" className="hidden" accept=".fasta,.fa,.gbk,.json,.txt" onChange={(e) => provideLicensedFile(e.target.files?.[0])} />
          {direction === "outgoing" && approved && <Link className="premium-button px-3 py-2 text-center text-xs" to={`/licenses/verify/${license.agreementId}`}>Verify License</Link>}
          {direction === "outgoing" && verified && <Link className="ghost-button px-3 py-2 text-center text-xs" to={`/licenses/agreement/${license.agreementId}`}>Download Certificate</Link>}
          {direction === "outgoing" && verified && <Link className="premium-button px-3 py-2 text-center text-xs" to={`/licenses/${license.agreementId}/access`}>Access Gene File</Link>}
        </div>
      </div>
      {showPreview && <pre className="mt-4 max-h-72 overflow-auto whitespace-pre-wrap rounded-2xl border border-white/10 bg-black/25 p-4 text-sm leading-6 text-slate-200">{license.agreementText || "Agreement preview not available."}</pre>}
    </article>
  );
}
