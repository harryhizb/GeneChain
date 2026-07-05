import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Award, CheckCircle2, Clock3, Dna, Fingerprint, Inbox, Plus, Scale } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { EmptyState } from "../components/ui.jsx";

const API = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");
const short = (value) => value ? `${value.slice(0, 6)}…${value.slice(-4)}` : "Not available";

function Metric({ icon: Icon, label, value, hint }) {
  return <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5"><div className="flex items-start justify-between"><div><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-3xl font-black tracking-tight text-white">{value}</p></div><div className="rounded-xl bg-[#00ff88]/10 p-2.5 text-[#00ff88]"><Icon size={19} /></div></div><p className="mt-3 text-xs text-slate-600">{hint}</p></div>;
}

export default function UserDashboard() {
  const { username, name, email, walletAddress, did, authProvider, walletType, getAuthHeader } = useAuth();
  const [edits, setEdits] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!walletAddress) return;
    const headers = getAuthHeader();
    Promise.all([
      fetch(`${API}/api/gene-edits/my`, { headers }).then((r) => r.ok ? r.json() : { items: [] }),
      fetch(`${API}/api/licenses/incoming/${walletAddress}`, { headers }).then((r) => r.ok ? r.json() : { items: [] }),
      fetch(`${API}/api/licenses/outgoing/${walletAddress}`, { headers }).then((r) => r.ok ? r.json() : { items: [] }),
    ]).then(([e, i, o]) => { setEdits(e.items || []); setIncoming(i.items || []); setOutgoing(o.items || []); }).finally(() => setLoading(false));
  }, [walletAddress]);

  const registered = edits.filter((edit) => edit.status === "registered");
  const pendingIncoming = incoming.filter((item) => ["pending", "requested"].includes(item.license?.status));
  const granted = incoming.filter((item) => item.license?.status === "approved");
  const warnings = edits.filter((edit) => Number(edit.similarityScore || 0) >= 70);
  const displayName = name || username || email?.split("@")[0] || "Researcher";

  const activity = useMemo(() => [
    ...edits.map((edit) => ({ id: `edit-${edit._id}`, title: edit.status === "registered" ? "Gene edit registered" : "Draft saved", detail: edit.title, time: edit.submittedAt || edit.updatedAt || edit.createdAt, tone: edit.status === "registered" ? "green" : "slate" })),
    ...incoming.map((item) => ({ id: `in-${item.license?._id}`, title: `Incoming license ${item.license?.status || "request"}`, detail: item.license?.geneEditTitle, time: item.license?.resolvedAt || item.license?.requestedAt, tone: item.license?.status === "approved" ? "green" : "amber" })),
    ...outgoing.map((item) => ({ id: `out-${item.license?._id}`, title: `Outgoing license ${item.license?.status || "request"}`, detail: item.license?.geneEditTitle, time: item.license?.resolvedAt || item.license?.requestedAt, tone: "cyan" })),
  ].filter((item) => item.time).sort((a, b) => new Date(b.time) - new Date(a.time)).slice(0, 6), [edits, incoming, outgoing]);

  return <div className="min-h-full bg-[#060d12] px-4 py-6 sm:px-6 lg:px-8">
    <div className="mx-auto max-w-[1400px] space-y-6">
      <header className="flex flex-col justify-between gap-5 border-b border-white/[0.07] pb-6 sm:flex-row sm:items-center">
        <div><p className="text-sm font-semibold text-[#00ff88]">Research workspace</p><h1 className="mt-1 text-3xl font-black tracking-tight text-white">Welcome, {displayName}</h1><p className="mt-2 text-sm text-slate-500">{authProvider === "google" ? "Google DID · Embedded wallet · Sepolia assisted mode" : "MetaMask · Direct signing · Sepolia"}</p></div>
        <div className="flex flex-wrap gap-2"><Link to="/verify" className="ghost-button">Verify certificate</Link><Link to="/register" className="premium-button"><Plus size={17} /> Register Gene Edit</Link></div>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric icon={Dna} label="Registered edits" value={registered.length} hint={`${edits.length - registered.length} drafts`} />
        <Metric icon={Award} label="Certificates" value={registered.filter((edit) => edit.tokenId).length} hint="Active registration proofs" />
        <Metric icon={Inbox} label="Action required" value={pendingIncoming.length} hint="Incoming license requests" />
        <Metric icon={Scale} label="Licenses granted" value={granted.length} hint={`${outgoing.length} requests sent`} />
      </section>

      {warnings.length > 0 && <Link to="/my-edits" className="flex items-center justify-between rounded-2xl border border-amber-400/20 bg-amber-400/[0.07] p-4 text-amber-100"><span><strong>{warnings.length} similarity warning{warnings.length > 1 ? "s" : ""}</strong><span className="ml-2 text-sm text-amber-200/70">Advisory only—review the associated reports.</span></span><ArrowRight size={18} /></Link>}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.75fr)]">
        <section className="rounded-2xl border border-white/[0.08] bg-white/[0.025]">
          <div className="flex items-center justify-between border-b border-white/[0.07] p-5"><div><h2 className="font-black text-white">Recent registrations</h2><p className="mt-1 text-xs text-slate-500">Your latest drafts and on-chain records</p></div><Link to="/my-edits" className="text-sm font-bold text-[#00ff88]">View all</Link></div>
          {loading ? <div className="space-y-3 p-5">{[1,2,3].map((i) => <div key={i} className="skeleton h-14" />)}</div> : edits.length ? <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead className="text-xs uppercase tracking-wide text-slate-600"><tr><th className="px-5 py-3">Registration</th><th>Organism</th><th>Token</th><th>Status</th><th className="pr-5">Date</th></tr></thead><tbody>{edits.slice(0, 6).map((edit) => <tr key={edit._id} className="border-t border-white/[0.06]"><td className="px-5 py-4"><p className="font-bold text-white">{edit.title}</p><p className="mt-1 font-mono text-[10px] text-slate-600">{String(edit._id).slice(-8).toUpperCase()}</p></td><td className="text-slate-400">{edit.organism || "—"}</td><td className="text-slate-400">{edit.tokenId ? `#${edit.tokenId}` : "—"}</td><td><StatusBadge status={edit.status} /></td><td className="pr-5 text-slate-500">{new Date(edit.submittedAt || edit.createdAt).toLocaleDateString()}</td></tr>)}</tbody></table></div> : <div className="p-6"><EmptyState title="No registrations yet" description="Register your first synthetic gene edit to create an on-chain proof." /></div>}
        </section>

        <section className="rounded-2xl border border-white/[0.08] bg-white/[0.025]">
          <div className="border-b border-white/[0.07] p-5"><h2 className="font-black text-white">Action required</h2><p className="mt-1 text-xs text-slate-500">Items waiting for your decision</p></div>
          <div className="space-y-2 p-3">{pendingIncoming.length ? pendingIncoming.slice(0, 5).map((item) => <Link key={item.license._id} to="/license-requests" className="flex items-center gap-3 rounded-xl p-3 transition hover:bg-white/[0.04]"><div className="rounded-lg bg-amber-400/10 p-2 text-amber-300"><Clock3 size={17} /></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-white">{item.license.geneEditTitle}</p><p className="truncate text-xs text-slate-500">From {item.requester?.displayName || short(item.license.requesterWallet)}</p></div><ArrowRight size={16} className="text-slate-600" /></Link>) : <div className="p-6 text-center"><CheckCircle2 className="mx-auto text-[#00ff88]" /><p className="mt-3 font-bold text-white">You’re all caught up</p><p className="mt-1 text-xs text-slate-500">No owner decisions are waiting.</p></div>}</div>
        </section>

        <section className="rounded-2xl border border-white/[0.08] bg-white/[0.025]">
          <div className="border-b border-white/[0.07] p-5"><h2 className="font-black text-white">Recent activity</h2><p className="mt-1 text-xs text-slate-500">Registration and licensing events</p></div>
          <div className="divide-y divide-white/[0.06] px-5">{activity.length ? activity.map((item) => <div key={item.id} className="flex gap-3 py-4"><span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${item.tone === "green" ? "bg-[#00ff88]" : item.tone === "amber" ? "bg-amber-300" : item.tone === "cyan" ? "bg-cyan-300" : "bg-slate-500"}`} /><div className="min-w-0 flex-1"><p className="text-sm font-bold capitalize text-white">{item.title}</p><p className="mt-1 truncate text-xs text-slate-500">{item.detail}</p></div><time className="shrink-0 text-[10px] text-slate-600">{new Date(item.time).toLocaleDateString()}</time></div>) : <p className="p-8 text-center text-sm text-slate-500">Activity will appear here as you use GeneChain.</p>}</div>
        </section>

        <section className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5">
          <div className="flex items-center justify-between"><div><h2 className="font-black text-white">Active identity</h2><p className="mt-1 text-xs text-slate-500">Used for ownership and audit records</p></div><Fingerprint className="text-[#00ff88]" /></div>
          <div className="mt-5 space-y-4 text-sm"><div><p className="text-xs text-slate-600">Identity mode</p><p className="mt-1 font-bold text-white">{authProvider === "google" ? "Google DID · Assisted transactions" : "MetaMask · Direct transactions"}</p></div><div><p className="text-xs text-slate-600">Wallet</p><p className="mt-1 break-all font-mono text-xs text-slate-300">{walletAddress}</p></div>{did && <div><p className="text-xs text-slate-600">Demo DID</p><p className="mt-1 break-all font-mono text-xs text-slate-300">{did}</p></div>}<div className="flex items-center gap-2 rounded-xl bg-[#00ff88]/[0.07] p-3 text-xs text-[#00ff88]"><span className="h-2 w-2 rounded-full bg-[#00ff88]" /> Sepolia connected · {walletType === "embedded" ? "Embedded wallet" : "Self-custody wallet"}</div></div>
        </section>
      </div>
    </div>
  </div>;
}
