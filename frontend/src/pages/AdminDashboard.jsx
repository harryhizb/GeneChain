import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { EmptyState, PageHeader, StatCard } from "../components/ui.jsx";
import StatusBadge from "../components/StatusBadge.jsx";

const API = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");

export default function AdminDashboard() {
  const { getAuthHeader } = useAuth();
  const [stats, setStats] = useState(null);
  const [edits, setEdits] = useState([]);
  const [logs, setLogs] = useState([]);
  useEffect(() => {
    const headers = getAuthHeader();
    Promise.all([
      fetch(`${API}/api/admin/stats`, { headers }).then((r) => r.json()),
      fetch(`${API}/api/admin/gene-edits?limit=100`, { headers }).then((r) => r.json()),
      fetch(`${API}/api/admin/audit-logs?limit=20`, { headers }).then((r) => r.json()),
    ]).then(([s, e, l]) => { setStats(s); setEdits(e.items || []); setLogs(l.items || []); });
  }, []);
  return <div className="mx-auto max-w-7xl space-y-8 p-6">
    <PageHeader eyebrow="Read-only monitoring" title="Admin Dashboard" description="Observe registry activity, duplicate attempts, audit history, and system health. Admins cannot decide registrations or licenses." />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Registered" value={stats?.totalRegistrations ?? "—"} /><StatCard label="Google users" value={stats?.googleUsers ?? "—"} tone="cyan" /><StatCard label="MetaMask users" value={stats?.metamaskUsers ?? "—"} tone="purple" /><StatCard label="DID identities" value={stats?.didIdentities ?? "—"} /><StatCard label="Embedded wallets" value={stats?.embeddedWalletUsers ?? "—"} tone="cyan" /><StatCard label="Relayer transactions" value={stats?.relayerTransactions ?? "—"} /><StatCard label="Relayer success" value={`${stats?.relayerSuccessRate ?? 0}%`} tone="green" /><StatCard label="Duplicate attempts" value={stats?.duplicateAttempts ?? "—"} tone="red" /></div>
    <section className="surface overflow-x-auto p-6"><h2 className="mb-5 text-xl font-black text-white">Gene edit registry</h2>{edits.length ? <table className="w-full text-left text-sm"><thead className="text-slate-400"><tr><th className="p-3">Title</th><th>Token</th><th>Owner</th><th>Status</th><th>Created</th></tr></thead><tbody>{edits.map((e) => <tr key={e._id} className="border-t border-white/10"><td className="p-3 font-bold text-white">{e.title}</td><td>{e.tokenId || "—"}</td><td className="font-mono text-xs">{e.authorWallet}</td><td><StatusBadge status={e.status} /></td><td>{new Date(e.createdAt).toLocaleString()}</td></tr>)}</tbody></table> : <EmptyState title="No registry records" description="Registrations will appear here automatically." />}</section>
    <section className="surface p-6"><h2 className="mb-5 text-xl font-black text-white">Audit logs</h2><div className="space-y-3">{logs.map((l) => <div key={l._id} className="surface-card p-4 text-sm"><span className="font-bold text-white">{l.action}</span><span className="ml-3 text-slate-400">{new Date(l.timestamp).toLocaleString()}</span></div>)}</div></section>
  </div>;
}
