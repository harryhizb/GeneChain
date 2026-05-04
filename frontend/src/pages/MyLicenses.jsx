import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import StatusBadge from "../components/StatusBadge.jsx";

const API = import.meta.env.VITE_BACKEND_URL || "http://localhost:3001";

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
      .then((data) => setItems(data.items || []));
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
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <h1 className="text-3xl font-black text-white">Licenses & Certificates</h1>
      <div className="flex flex-wrap gap-2">
        {[
          ["registrations", "Registration Certificates"],
          ["held", "Licenses I Hold"],
          ["sent", "Requests I Sent"],
        ].map(([id, label]) => (
          <button key={id} onClick={() => { setTab(id); setOpenHistory(null); }} className={`rounded-lg px-4 py-2 ${tab === id ? "bg-[#00ff88] text-black" : "border border-[#1e1e2e] text-white"}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === "registrations" ? (
        <div className="grid gap-4">
          {items.map((item) => (
            <article key={item._id} className="rounded-xl border border-[#1e1e2e] bg-[#12121a] p-5">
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
                  {item.verificationNote && <div className="mt-3 rounded-lg border border-[#1e1e2e] bg-[#0a0a0f] p-3 text-sm text-[#d1d5db]">{item.verificationNote}</div>}
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setOpenHistory(openHistory === item._id ? null : item._id)} className="rounded-lg border border-[#1e1e2e] px-3 py-2 text-sm text-white">History</button>
                  <button disabled={item.status !== "verified"} onClick={() => downloadCertificate(item)} className="rounded-lg bg-[#00ff88] px-3 py-2 text-sm font-bold text-black disabled:cursor-not-allowed disabled:opacity-40">Certificate</button>
                </div>
              </div>
              {openHistory === item._id && (
                <div className="mt-5 border-t border-[#1e1e2e] pt-4">
                  <h3 className="mb-3 font-bold text-white">Gene & License History</h3>
                  <div className="space-y-3">
                    {(item.provenance || []).map((entry, index) => (
                      <div key={`${entry.action}-${index}`} className="rounded-lg border border-[#1e1e2e] bg-[#0a0a0f] p-3 text-sm">
                        <div className="flex flex-wrap justify-between gap-2">
                          <span className="font-semibold text-white">{entry.action}</span>
                          <span className="text-[#9ca3af]">{new Date(entry.timestamp).toLocaleString()}</span>
                        </div>
                        <p className="mt-1 text-[#9ca3af]">{entry.note}</p>
                        {entry.transactionHash && <p className="mt-1 font-mono text-xs text-[#00ff88]">{entry.transactionHash}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </article>
          ))}
          {!items.length && <div className="rounded-xl border border-[#1e1e2e] bg-[#12121a] p-10 text-center text-[#9ca3af]">No registration certificates yet.</div>}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#1e1e2e] bg-[#12121a]">
          <table className="w-full text-sm">
            <thead className="text-left text-[#9ca3af]"><tr><th className="p-4">Token</th><th>Title</th><th>Status</th><th>Purpose</th><th>Date Requested</th><th>Action</th></tr></thead>
            <tbody>{items.map((request) => <tr key={request._id} className="border-t border-[#1e1e2e]"><td className="p-4">#{request.tokenId}</td><td className="text-white">{request.geneEditTitle}</td><td><StatusBadge status={request.status} /></td><td>{request.purpose}</td><td>{new Date(request.requestedAt).toLocaleDateString()}</td><td>{request.status === "approved" ? <button className="text-[#00ff88]">Download Sequence</button> : "-"}</td></tr>)}</tbody>
          </table>
          {!items.length && <div className="p-10 text-center text-[#9ca3af]">No license records found.</div>}
        </div>
      )}
    </div>
  );
}
