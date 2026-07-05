import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { EmptyState, HashDisplay, PageHeader, Timeline } from "../components/ui.jsx";

const API = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");

export default function MyLicenses() {
  const { getAuthHeader } = useAuth();
  const [tab, setTab] = useState("registrations");
  const [items, setItems] = useState([]);
  const [openHistory, setOpenHistory] = useState(null);

  useEffect(() => {
    const url = tab === "registrations"
      ? `${API}/api/licenses/registration/my`
      : `${API}/api/licenses/outgoing${tab === "held" ? "?status=approved" : ""}`;
    fetch(url, { headers: getAuthHeader() })
      .then((r) => r.json())
      .then((data) => setItems((data.items || []).map((item) => item.license ? { ...item.license, agreement: item.agreement, owner: item.owner, requester: item.requester, geneEdit: item.geneEdit } : item)));
  }, [tab]);

  function certificateText(item) {
    return [
      "GeneChain Registration License Certificate",
      `Certificate: ${item.certificateNumber || "Pending admin verification"}`,
      `Title: ${item.title}`,
      `Token ID: ${item.tokenId || "Pending"}`,
      `Owner: ${item.ownerWallet}`,
      `License: ${item.licenseType}`,
      `Status: ${item.status}`,
      `Transaction: ${item.transactionHash || "Pending"}`,
      `Verified By: ${item.verifiedBy || "Pending"}`,
      `Verified At: ${item.verifiedAt ? new Date(item.verifiedAt).toLocaleString() : "Pending"}`,
    ].join("\n");
  }

  function downloadCertificate(item) {
    const blob = new Blob([certificateText(item)], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${item.certificateNumber || item.title || "genechain-certificate"}.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 p-6">
      <PageHeader eyebrow="Licensing workspace" title="Licenses & Certificates" description="View verified registration certificates, license requests you sent, and access grants you hold." />
      <div className="surface flex flex-wrap gap-2 p-2">
        {[
          ["registrations", "Registration Certificates"],
          ["held", "Licenses I Hold"],
          ["sent", "Requests I Sent"],
        ].map(([id, label]) => (
          <button key={id} onClick={() => { setTab(id); setOpenHistory(null); }} className={`rounded-2xl px-4 py-2 text-sm font-bold transition ${tab === id ? "bg-[#00ff88] text-black" : "border border-white/10 bg-white/[0.03] text-white"}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === "registrations" ? (
        <div className="grid gap-4">
          {items.map((item) => (
            <article key={item._id} className="surface-card hover-lift p-5">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-bold text-white">{item.title}</h2>
                    <StatusBadge status={item.status} />
                  </div>
                  <div className="mt-3 grid gap-2 text-sm text-[#9ca3af] md:grid-cols-2">
                    <p>License: <span className="text-white">{item.licenseType}</span></p>
                    <p>Certificate: <span className="text-white">{item.certificateNumber || "Pending verification"}</span></p>
                    <p>Token ID: <span className="text-white">{item.tokenId || "Pending"}</span></p>
                    <p>TX: <span className="font-mono text-white">{item.transactionHash ? `${item.transactionHash.slice(0, 10)}...` : "Pending"}</span></p>
                  </div>
                  {item.verificationNote && <div className="mt-3 rounded-2xl border border-white/10 bg-black/20 p-3 text-sm text-[#d1d5db]">{item.verificationNote}</div>}
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setOpenHistory(openHistory === item._id ? null : item._id)} className="ghost-button px-3 py-2 text-sm">History</button>
                  <button disabled={item.status !== "verified"} onClick={() => downloadCertificate(item)} className="premium-button px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40">Certificate</button>
                </div>
              </div>
              {openHistory === item._id && (
                <div className="mt-5 border-t border-[#1e1e2e] pt-4">
                  <h3 className="mb-3 font-bold text-white">Gene & License History</h3>
                  <Timeline items={(item.provenance || []).map((entry) => ({ title: entry.action, description: entry.note, time: new Date(entry.timestamp).toLocaleString(), hash: entry.transactionHash }))} />
                  <div className="mt-4 grid gap-3 md:grid-cols-2"><HashDisplay label="Transaction" value={item.transactionHash} /><HashDisplay label="Contract" value={item.contractAddress} /></div>
                </div>
              )}
            </article>
          ))}
          {!items.length && <EmptyState title="No registration certificates yet" description="Your certificate draft appears here as soon as you save or submit a gene edit." />}
        </div>
      ) : (
        <div className="surface overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-[#9ca3af]"><tr><th className="p-4">Token</th><th>Title</th><th>Status</th><th>Purpose</th><th>Owner Feedback</th><th>Date Requested</th><th>Action</th></tr></thead>
            <tbody>{items.map((request) => <tr key={request._id} className="border-t border-white/10 hover:bg-white/[0.03]"><td className="p-4 font-mono">#{request.tokenId}</td><td className="font-bold text-white">{request.geneEditTitle}</td><td><StatusBadge status={request.status} /></td><td className="max-w-lg text-slate-300">{request.purpose}</td><td className="max-w-md text-slate-300">{request.ownerFeedback || "-"}</td><td className="text-slate-400">{new Date(request.requestedAt).toLocaleDateString()}</td><td>{request.agreementId ? <Link className="text-[#00ff88]" to={`/licenses/agreement/${request.agreementId}`}>Agreement</Link> : "-"}</td></tr>)}</tbody>
          </table>
          {!items.length && <EmptyState title="No license records found" description="License activity appears here after you request access or receive approval." />}
        </div>
      )}
    </div>
  );
}
