import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import NFTCard from "../components/NFTCard.jsx";
import Modal from "../components/Modal.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { EmptyState, FilterBar, HashDisplay, PageHeader, Timeline } from "../components/ui.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const API = import.meta.env.VITE_BACKEND_URL || "http://localhost:3001";
const STATUS_FILTERS = ["all", "draft", "pending_review", "approved", "rejected", "flagged"];

export default function MyEdits() {
  const { getAuthHeader } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState("grid");
  const [filter, setFilter] = useState("all");
  const [detail, setDetail] = useState(null);

  async function load() {
    setLoading(true);
    const data = await fetch(`${API}/api/gene-edits/my`, { headers: getAuthHeader() }).then((r) => r.json());
    setItems(data.items || []);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function submit(id) {
    const res = await fetch(`${API}/api/gene-edits/${id}/submit`, { method: "PATCH", headers: getAuthHeader() });
    const data = await res.json();
    if (!res.ok) return toast.error(data.error || "Submit failed");
    toast.success("Submitted for admin review.");
    load();
  }

  async function remove(id) {
    const res = await fetch(`${API}/api/gene-edits/${id}`, { method: "DELETE", headers: getAuthHeader() });
    if (!res.ok) return toast.error("Delete failed");
    toast.success("Draft deleted.");
    load();
  }

  const filtered = useMemo(() => filter === "all" ? items : items.filter((item) => item.status === filter), [items, filter]);

  function timeline(edit) {
    return [
      { title: "Draft created", description: "Metadata record and registration certificate draft opened.", time: edit.createdAt ? new Date(edit.createdAt).toLocaleString() : "" },
      edit.ipfsCID && { title: "Encrypted IPFS payload stored", description: "Sequence encrypted and pinned to IPFS.", hash: edit.ipfsCID },
      edit.transactionHash && { title: "NFT minted on Sepolia", description: `Token #${edit.tokenId} created from researcher wallet.`, hash: edit.transactionHash },
      edit.submittedAt && { title: "Submitted for review", description: "Admin verification workflow started.", time: new Date(edit.submittedAt).toLocaleString() },
      edit.reviewedAt && { title: edit.status === "approved" ? "Certificate verified" : "Admin decision recorded", description: edit.adminReviewNote || `Status changed to ${edit.status}.`, time: new Date(edit.reviewedAt).toLocaleString() },
    ].filter(Boolean);
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 p-6">
      <PageHeader eyebrow="Research assets" title="My Gene Edits" description="Track drafts, minted NFTs, admin verification, rejection reasons, and certificate status." actions={<Link to="/register" className="premium-button">New Registration</Link>} />

      <FilterBar>
        <div className="flex flex-1 flex-wrap gap-2">
          {STATUS_FILTERS.map((status) => <button key={status} onClick={() => setFilter(status)} className={`rounded-xl px-3 py-2 text-sm font-bold transition ${filter === status ? "bg-[#00ff88] text-black" : "border border-white/10 bg-white/[0.03] text-slate-300"}`}>{status.replace("_", " ")}</button>)}
        </div>
        <div className="flex rounded-2xl border border-white/10 bg-white/[0.03] p-1">
          {["grid", "table"].map((mode) => <button key={mode} onClick={() => setView(mode)} className={`rounded-xl px-3 py-1.5 text-sm font-bold ${view === mode ? "bg-white/10 text-white" : "text-slate-400"}`}>{mode}</button>)}
        </div>
      </FilterBar>

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-96" />)}</div>
      ) : filtered.length ? (
        view === "grid" ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((edit) => (
              <div key={edit._id} className="space-y-3">
                <button onClick={() => setDetail(edit)} className="w-full text-left"><NFTCard {...edit} showActions={false} /></button>
                {edit.status === "draft" && <div className="grid grid-cols-2 gap-2"><Link to={`/register?id=${edit._id}`} className="ghost-button px-3 py-2 text-center text-sm">Edit</Link><button onClick={() => submit(edit._id)} className="premium-button px-3 py-2 text-sm">Submit</button><button onClick={() => remove(edit._id)} className="col-span-2 rounded-2xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm font-bold text-red-200">Delete</button></div>}
                {edit.status === "pending_review" && <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-100">Admin verification pending</div>}
                {edit.status === "rejected" && <div className="rounded-2xl border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-100">{edit.adminReviewNote || "Rejected by admin."}</div>}
              </div>
            ))}
          </div>
        ) : (
          <div className="surface overflow-x-auto p-2">
            <table className="w-full text-sm">
              <thead className="text-left text-slate-400"><tr><th className="p-3">Title</th><th>Status</th><th>Token</th><th>License</th><th>Updated</th><th></th></tr></thead>
              <tbody>{filtered.map((edit) => <tr key={edit._id} className="border-t border-white/10"><td className="p-3 font-bold text-white">{edit.title}</td><td><StatusBadge status={edit.status} /></td><td>{edit.tokenId || "Pending"}</td><td>{edit.licenseType}</td><td className="text-slate-400">{edit.updatedAt ? new Date(edit.updatedAt).toLocaleDateString() : "-"}</td><td><button onClick={() => setDetail(edit)} className="text-[#00ff88]">Details</button></td></tr>)}</tbody>
            </table>
          </div>
        )
      ) : (
        <EmptyState title="No gene edits in this view" description="Change filters or create a new registration to start the provenance workflow." action={<Link to="/register" className="premium-button inline-block">Register Gene Edit</Link>} />
      )}

      <Modal open={Boolean(detail)} title={detail?.title} onClose={() => setDetail(null)}>
        {detail && <div className="space-y-5">
          <div className="flex flex-wrap gap-2"><StatusBadge status={detail.status} /><span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-bold text-slate-300">{detail.licenseType}</span></div>
          <div className="grid gap-4 md:grid-cols-2">
            <HashDisplay label="Sequence Hash" value={detail.sequenceHash} />
            <HashDisplay label="IPFS CID" value={detail.ipfsCID} />
            <HashDisplay label="Transaction Hash" value={detail.transactionHash} />
            <HashDisplay label="Contract" value={detail.contractAddress} />
          </div>
          <Timeline items={timeline(detail)} />
        </div>}
      </Modal>
    </div>
  );
}
