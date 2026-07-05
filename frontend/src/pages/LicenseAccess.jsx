import { Link, useParams } from "react-router-dom";
import { useRef, useState } from "react";
import toast from "react-hot-toast";
import LicensedGeneAccessPanel from "../components/LicensedGeneAccessPanel.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { EmptyState, HashDisplay, PageHeader } from "../components/ui.jsx";

const API = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");

export default function LicenseAccess() {
  const { agreementId } = useParams();
  const { getAuthHeader } = useAuth();
  const fileRef = useRef(null);
  const [tab, setTab] = useState("upload");
  const [payload, setPayload] = useState(null);
  const [error, setError] = useState("");
  const [fileName, setFileName] = useState("");
  const [checking, setChecking] = useState(false);

  async function verifyUploadedApproval(file) {
    if (!file) return;
    setChecking(true);
    setError("");
    setFileName(file.name);
    try {
      const certificateText = await file.text();
      const res = await fetch(`${API}/api/licenses/${agreementId}/approval-upload`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeader() },
        body: JSON.stringify({ certificateText, fileName: file.name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.reason || data.error || "License approval upload failed.");
      setPayload(data);
      setTab("access");
      toast.success("License approval verified. Gene file access unlocked.");
    } catch (err) {
      setPayload(null);
      setError(err.message);
      toast.error(err.message);
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 p-6">
      <PageHeader eyebrow="Licensed access" title="Access Licensed Gene File" description="Upload your downloaded license approval certificate first. The gene payload is only shown after the approval file is verified against MongoDB and your wallet." />

      <div className="surface flex flex-wrap gap-2 p-2">
        <button onClick={() => setTab("upload")} className={`rounded-2xl px-4 py-2 text-sm font-bold ${tab === "upload" ? "bg-[#00ff88] text-black" : "border border-white/10 bg-white/[0.03] text-white"}`}>Upload License Approval</button>
        <button disabled={!payload} onClick={() => setTab("access")} className={`rounded-2xl px-4 py-2 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40 ${tab === "access" ? "bg-[#00ff88] text-black" : "border border-white/10 bg-white/[0.03] text-white"}`}>Gene File Access</button>
      </div>

      {tab === "upload" && (
        <section className="surface p-6">
          <h2 className="text-xl font-black text-white">Upload Downloaded License Approval</h2>
          <p className="mt-2 text-sm leading-6 text-slate-400">Upload the `.txt` license certificate downloaded from the agreement or verification page. GeneChain checks the agreement ID, verification hash, licensee wallet, approval status, and verified status before showing the encrypted payload.</p>
          <button onClick={() => fileRef.current?.click()} className="mt-6 w-full rounded-3xl border-2 border-dashed border-white/10 bg-white/[0.03] p-10 text-center transition hover:border-[#00ff88]/50 hover:bg-[#00ff88]/5">
            <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl border border-[#00ff88]/25 bg-[#00ff88]/10 font-black text-[#00ff88]">LIC</div>
            <p className="font-black text-white">{checking ? "Verifying approval..." : "Choose license approval certificate"}</p>
            <p className="mt-2 text-sm text-slate-400">{fileName || "Supported: downloaded GeneChain license .txt certificate"}</p>
          </button>
          <input ref={fileRef} type="file" className="hidden" accept=".txt,.md,.json" onChange={(e) => verifyUploadedApproval(e.target.files?.[0])} />
          {error && <div className="mt-5 rounded-2xl border border-red-400/30 bg-red-400/10 p-4 text-sm text-red-100">{error}</div>}
          {payload && <div className="mt-5 rounded-2xl border border-[#00ff88]/30 bg-[#00ff88]/10 p-4 text-sm text-[#bbf7d0]">Approval certificate verified. Open the Gene File Access tab.</div>}
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            <HashDisplay label="Agreement ID expected" value={agreementId} />
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm leading-6 text-slate-300">If you have not downloaded the approval certificate yet, verify the license first and download it from the verification page.</div>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link className="ghost-button" to={`/licenses/verify/${agreementId}`}>Open License Verification</Link>
            <Link className="ghost-button" to={`/licenses/agreement/${agreementId}`}>Open Agreement</Link>
          </div>
        </section>
      )}

      {tab === "access" && (payload ? <LicensedGeneAccessPanel payload={payload} /> : <EmptyState title="License approval upload required" description="Upload the downloaded and verified license approval certificate before accessing the encrypted gene payload." action={<button onClick={() => setTab("upload")} className="premium-button">Upload Approval</button>} />)}
    </div>
  );
}
