import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { approveLicense, rejectLicense } from "../utils/contract.js";
import { useAuth } from "../context/AuthContext.jsx";
import StatusBadge from "../components/StatusBadge.jsx";

const API = import.meta.env.VITE_BACKEND_URL || "http://localhost:3001";

export default function LicenseRequests() {
  const { getAuthHeader } = useAuth();
  const [items, setItems] = useState([]);
  const [loadingId, setLoadingId] = useState(null);

  async function load() {
    const data = await fetch(`${API}/api/licenses/incoming`, { headers: getAuthHeader() }).then((r) => r.json());
    setItems(data.items || []);
  }
  useEffect(() => { load(); }, []);

  async function resolve(request, action) {
    setLoadingId(request._id);
    try {
      let txHash;
      if (action === "approve") {
        toast.loading("Waiting for MetaMask...", { id: "license-action" });
        txHash = (await approveLicense(request.tokenId, request.requesterWallet)).txHash;
      } else {
        toast.loading("Waiting for MetaMask...", { id: "license-action" });
        txHash = (await rejectLicense(request.tokenId, request.requesterWallet)).txHash;
      }
      toast.loading(`TX submitted: ${txHash?.slice(0, 10)}...`, { id: "license-action" });
      const res = await fetch(`${API}/api/licenses/${request._id}/${action}`, { method: "PATCH", headers: { "Content-Type": "application/json", ...getAuthHeader() }, body: JSON.stringify({ transactionHash: txHash }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request update failed");
      toast.success(action === "approve" ? `License Granted. TX: ${txHash?.slice(0, 10)}...` : "License rejected.", { id: "license-action" });
      load();
    } catch (err) {
      toast.error(err.message, { id: "license-action" });
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <h1 className="text-3xl font-black text-white">Incoming License Requests</h1>
      <div className="overflow-x-auto rounded-xl border border-[#1e1e2e] bg-[#12121a]"><table className="w-full text-sm"><thead className="text-left text-[#9ca3af]"><tr><th className="p-4">Token</th><th>Title</th><th>Requester</th><th>Purpose</th><th>Date</th><th>Status</th><th>Actions</th></tr></thead><tbody>{items.map((r) => <tr key={r._id} className="border-t border-[#1e1e2e]"><td className="p-4">#{r.tokenId}</td><td className="text-white">{r.geneEditTitle}</td><td className="font-mono text-xs">{r.requesterWallet?.slice(0, 10)}...</td><td>{r.purpose}</td><td>{new Date(r.requestedAt).toLocaleDateString()}</td><td><StatusBadge status={r.status} /></td><td className="space-x-2">{r.status === "pending" ? <><button disabled={loadingId === r._id} onClick={() => resolve(r, "approve")} className="text-[#00ff88]">Approve</button><button disabled={loadingId === r._id} onClick={() => resolve(r, "reject")} className="text-red-300">Reject</button></> : "-"}</td></tr>)}</tbody></table>{!items.length && <div className="p-10 text-center text-[#9ca3af]">No incoming requests.</div>}</div>
    </div>
  );
}
