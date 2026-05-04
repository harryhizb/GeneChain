import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAuth } from "../context/AuthContext.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import Modal from "../components/Modal.jsx";

const API = import.meta.env.VITE_BACKEND_URL || "http://localhost:3001";

export default function AdminDashboard() {
  const { getAuthHeader } = useAuth();
  const [tab, setTab] = useState("pending");
  const [stats, setStats] = useState(null);
  const [pending, setPending] = useState([]);
  const [all, setAll] = useState([]);
  const [view, setView] = useState(null);
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState("");
  const [loadingId, setLoadingId] = useState(null);

  async function load() {
    const headers = getAuthHeader();
    const [statsData, pendingData, allData] = await Promise.all([
      fetch(`${API}/api/admin/stats`, { headers }).then((r) => r.json()),
      fetch(`${API}/api/admin/gene-edits?status=pending_review&limit=100`, { headers }).then((r) => r.json()),
      fetch(`${API}/api/admin/gene-edits?limit=100`, { headers }).then((r) => r.json()),
    ]);
    setStats(statsData);
    setPending(pendingData.items || []);
    setAll(allData.items || []);
  }
  useEffect(() => { load(); }, []);

  async function approve(id) {
    setLoadingId(id);
    try {
      toast.loading("Minting NFT on blockchain...", { id: "admin" });
      const res = await fetch(`${API}/api/admin/gene-edits/${id}/approve`, { method: "PATCH", headers: { "Content-Type": "application/json", ...getAuthHeader() } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Approval failed");
      toast.success(`Approved! Token #${data.tokenId} minted. TX: ${data.transactionHash?.slice(0, 10)}...`, { id: "admin" });
      load();
    } catch (err) {
      toast.error(err.message, { id: "admin" });
    } finally {
      setLoadingId(null);
    }
  }

  async function reject() {
    const res = await fetch(`${API}/api/admin/gene-edits/${rejecting._id}/reject`, { method: "PATCH", headers: { "Content-Type": "application/json", ...getAuthHeader() }, body: JSON.stringify({ reason }) });
    const data = await res.json();
    if (!res.ok) return toast.error(data.error || "Reject failed");
    toast.success("Submission rejected.");
    setRejecting(null);
    setReason("");
    load();
  }

  async function flag(edit) {
    const res = await fetch(`${API}/api/admin/gene-edits/${edit._id}/flag`, { method: "PATCH", headers: { "Content-Type": "application/json", ...getAuthHeader() }, body: JSON.stringify({ isFlagged: !edit.isFlagged, reason: "Policy review flag" }) });
    if (!res.ok) return toast.error("Flag update failed");
    toast.success(edit.isFlagged ? "Unflagged." : "Flagged.");
    load();
  }

  const licenseChart = Object.entries(stats?.licenseBreakdown || {}).map(([name, count]) => ({ name, count }));
  const rows = tab === "pending" ? pending : tab === "flagged" ? all.filter((e) => e.isFlagged) : all;

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <h1 className="text-3xl font-black text-white">Admin Dashboard</h1>
      <div className="grid gap-4 md:grid-cols-5">{[["Total Registrations", stats?.totalRegistrations || 0], ["Pending Review", stats?.pendingReview || 0], ["Rejected", stats?.rejected || 0], ["Flagged", stats?.flagged || 0], ["Total Users", stats?.totalUsers || 0]].map(([k, v]) => <div key={k} className="rounded-xl border border-[#1e1e2e] bg-[#12121a] p-5"><p className="text-sm text-[#9ca3af]">{k}</p><p className="mt-2 text-3xl font-black text-white">{v}</p></div>)}</div>
      <div className="flex flex-wrap gap-2">{[["pending", "Pending Review"], ["all", "All Edits"], ["flagged", "Flagged"], ["stats", "Stats"]].map(([id, label]) => <button key={id} onClick={() => setTab(id)} className={`rounded-lg px-4 py-2 text-sm ${tab === id ? "bg-[#00ff88] font-bold text-black" : "border border-[#1e1e2e] text-[#9ca3af]"}`}>{label}</button>)}</div>
      {tab === "stats" ? <div className="grid gap-5 lg:grid-cols-2"><div className="h-80 rounded-xl border border-[#1e1e2e] bg-[#12121a] p-5"><h2 className="mb-4 font-bold text-white">License Breakdown</h2><ResponsiveContainer><BarChart data={licenseChart}><CartesianGrid stroke="#1e1e2e" /><XAxis dataKey="name" stroke="#9ca3af" /><YAxis stroke="#9ca3af" /><Tooltip /><Bar dataKey="count" fill="#00ff88" /></BarChart></ResponsiveContainer></div><div className="h-80 rounded-xl border border-[#1e1e2e] bg-[#12121a] p-5"><h2 className="mb-4 font-bold text-white">Registrations Per Day</h2><ResponsiveContainer><LineChart data={stats?.registrationsPerDay || []}><CartesianGrid stroke="#1e1e2e" /><XAxis dataKey="date" stroke="#9ca3af" /><YAxis stroke="#9ca3af" /><Tooltip /><Line type="monotone" dataKey="count" stroke="#00ff88" /></LineChart></ResponsiveContainer></div></div> : <div className="overflow-x-auto rounded-xl border border-[#1e1e2e] bg-[#12121a]"><table className="w-full text-sm"><thead className="text-left text-[#9ca3af]"><tr><th className="p-4">#</th><th>Title</th><th>Author Wallet</th><th>Organism</th><th>License</th><th>Status</th><th>Similarity</th><th>Actions</th></tr></thead><tbody>{rows.map((e, i) => <tr key={e._id} className="border-t border-[#1e1e2e]"><td className="p-4">{e.tokenId || i + 1}</td><td className="text-white">{e.title}</td><td className="font-mono text-xs">{e.authorWallet?.slice(0, 10)}...</td><td>{e.organism || "-"}</td><td>{e.licenseType}</td><td><StatusBadge status={e.status} /></td><td>{Number.isFinite(e.similarityScore) ? `${Math.round(e.similarityScore)}%` : "-"}</td><td className="space-x-2"><button onClick={() => setView(e)} className="text-[#00ff88]">View</button>{e.status === "pending_review" && <button disabled={loadingId === e._id} onClick={() => approve(e._id)} className="text-emerald-300">Approve</button>}{e.status === "pending_review" && <button onClick={() => setRejecting(e)} className="text-red-300">Reject</button>}{e.status !== "pending_review" && <button onClick={() => flag(e)} className="text-amber-300">{e.isFlagged ? "Unflag" : "Flag"}</button>}</td></tr>)}</tbody></table>{!rows.length && <div className="p-10 text-center text-[#9ca3af]">No records in this tab.</div>}</div>}
      <Modal open={Boolean(view)} title={view?.title} onClose={() => setView(null)}><pre className="whitespace-pre-wrap text-sm text-[#d1d5db]">{JSON.stringify(view, null, 2)}</pre></Modal>
      <Modal open={Boolean(rejecting)} title="Reject Submission" onClose={() => setRejecting(null)} footer={<div className="flex justify-end gap-3"><button onClick={() => setRejecting(null)} className="rounded-lg border border-[#1e1e2e] px-4 py-2 text-sm text-white">Cancel</button><button onClick={reject} className="rounded-lg bg-red-500 px-4 py-2 text-sm font-bold text-white">Confirm Reject</button></div>}><textarea className="min-h-32 w-full rounded-lg border border-[#1e1e2e] bg-[#0a0a0f] p-3 text-white" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason for rejection" /></Modal>
    </div>
  );
}
