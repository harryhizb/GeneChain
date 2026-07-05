import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { approveLicense, rejectLicense } from "../utils/contract.js";
import { useAuth } from "../context/AuthContext.jsx";
import ApproveLicenseModal from "../components/ApproveLicenseModal.jsx";
import LicenseRequestCard from "../components/LicenseRequestCard.jsx";
import LicenseRequestTabs from "../components/LicenseRequestTabs.jsx";
import RejectLicenseModal from "../components/RejectLicenseModal.jsx";
import { EmptyState, FilterBar, PageHeader } from "../components/ui.jsx";

const API = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");
const FILTERS = ["All", "Pending", "Approved", "Rejected", "Verified"];

export default function LicenseRequests() {
  const { getAuthHeader, walletAddress, authProvider } = useAuth();
  const [tab, setTab] = useState("incoming");
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [approving, setApproving] = useState(null);
  const [rejecting, setRejecting] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [loadingId, setLoadingId] = useState("");

  async function load() {
    if (!walletAddress) return;
    const headers = getAuthHeader();
    const [inData, outData] = await Promise.all([
      fetch(`${API}/api/licenses/incoming/${walletAddress}`, { headers }).then((r) => r.json()),
      fetch(`${API}/api/licenses/outgoing/${walletAddress}`, { headers }).then((r) => r.json()),
    ]);
    setIncoming(inData.items || []);
    setOutgoing(outData.items || []);
  }

  useEffect(() => { load(); }, [walletAddress]);

  function matches(item) {
    const license = item.license || {};
    const statusOk = filter === "All"
      || license.status === filter.toLowerCase()
      || (filter === "Verified" && (item.agreement?.verificationStatus === "verified" || license.verificationStatus === "verified"));
    const haystack = [
      license.geneEditTitle,
      license.agreementId,
      license.tokenId,
      license.requesterWallet,
      license.ownerWallet,
      item.requester?.displayName,
      item.owner?.displayName,
      item.requester?.institution,
      item.owner?.institution,
    ].filter(Boolean).join(" ").toLowerCase();
    return statusOk && (!search || haystack.includes(search.toLowerCase()));
  }

  const rows = useMemo(() => (tab === "incoming" ? incoming : outgoing).filter(matches), [tab, incoming, outgoing, filter, search]);

  async function approve(item) {
    const request = item.license;
    setLoadingId(request._id);
    try {
      let txHash;
      if (authProvider === "google") {
        toast.loading("DID verified. Relayer is submitting approval...", { id: "license-action" });
        const relayRes = await fetch(`${API}/api/relayer/license/${request._id}/approve`, { method: "POST", headers: getAuthHeader() });
        const relayData = await relayRes.json();
        if (!relayRes.ok) throw new Error(relayData.error || "Relayer approval failed.");
        txHash = relayData.transactionHash;
      } else {
        toast.loading("Confirm approval in MetaMask...", { id: "license-action" });
        ({ txHash } = await approveLicense(request.tokenId, request.requesterWallet));
      }
      const res = await fetch(`${API}/api/licenses/${request._id}/approve`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...getAuthHeader() },
        body: JSON.stringify({ transactionHash: txHash, txHash }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Approval failed.");
      toast.success(`License approved. TX: ${txHash?.slice(0, 10)}...`, { id: "license-action" });
      setApproving(null);
      load();
    } catch (err) {
      toast.error(err.message, { id: "license-action" });
    } finally {
      setLoadingId("");
    }
  }

  async function reject() {
    const request = rejecting?.license;
    if (!request || !rejectReason.trim()) return;
    setLoadingId(request._id);
    try {
      let txHash;
      if (authProvider === "google") {
        toast.loading("DID verified. Relayer is submitting rejection...", { id: "license-action" });
        const relayRes = await fetch(`${API}/api/relayer/license/${request._id}/reject`, { method: "POST", headers: getAuthHeader() });
        const relayData = await relayRes.json();
        if (!relayRes.ok) throw new Error(relayData.error || "Relayer rejection failed.");
        txHash = relayData.transactionHash;
      } else {
        toast.loading("Confirm rejection in MetaMask...", { id: "license-action" });
        txHash = (await rejectLicense(request.tokenId, request.requesterWallet)).txHash;
      }
      const res = await fetch(`${API}/api/licenses/${request._id}/reject`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...getAuthHeader() },
        body: JSON.stringify({ txHash, transactionHash: txHash, rejectionReason: rejectReason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Rejection failed.");
      toast.success("License request rejected.", { id: "license-action" });
      setRejecting(null);
      setRejectReason("");
      load();
    } catch (err) {
      toast.error(err.message, { id: "license-action" });
    } finally {
      setLoadingId("");
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 p-6">
      <PageHeader eyebrow="License management" title="License Requests" description="Track incoming owner approvals and outgoing use requests with profile details, agreement verification, and gated file access." />
      <LicenseRequestTabs tab={tab} setTab={setTab} incomingCount={incoming.length} outgoingCount={outgoing.length} />
      <FilterBar>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((item) => <button key={item} onClick={() => setFilter(item)} className={`rounded-xl px-3 py-2 text-sm font-bold ${filter === item ? "bg-[#00ff88] text-black" : "border border-white/10 bg-white/[0.03] text-slate-300"}`}>{item}</button>)}
        </div>
        <input className="premium-input min-w-0 flex-1" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search title, requester, owner, agreement ID, token ID..." />
      </FilterBar>

      <div className="grid gap-4">
        {rows.map((item) => (
          <LicenseRequestCard
            key={item.license?._id}
            item={item}
            direction={tab}
            onApprove={setApproving}
            onReject={setRejecting}
            getAuthHeader={getAuthHeader}
            onChanged={load}
          />
        ))}
        {!rows.length && <EmptyState title={`No ${tab} license requests`} description="Requests will appear here after a researcher submits a license agreement request." />}
      </div>

      <ApproveLicenseModal open={Boolean(approving)} item={approving} loading={loadingId === approving?.license?._id} onClose={() => setApproving(null)} onConfirm={() => approve(approving)} />
      <RejectLicenseModal open={Boolean(rejecting)} value={rejectReason} onChange={setRejectReason} loading={loadingId === rejecting?.license?._id} onClose={() => { setRejecting(null); setRejectReason(""); }} onConfirm={reject} />
    </div>
  );
}
