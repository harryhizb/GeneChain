import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import StatusBadge from "../components/StatusBadge.jsx";
import { EmptyState, PageHeader } from "../components/ui.jsx";

const API = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");

export default function SimilarityReports() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { fetch(`${API}/api/similarity/reports/recent`).then((r) => r.json()).then((d) => setItems(d.items || [])).finally(() => setLoading(false)); }, []);
  return (
    <div className="mx-auto max-w-7xl space-y-8 p-6">
      <PageHeader eyebrow="Admin reports" title="Similarity Reports" description="Latest stored K-mer reports generated during registration, review, and detail workflows." />
      {loading ? <div className="skeleton h-80" /> : items.length ? <div className="surface overflow-x-auto"><table className="w-full text-sm"><thead className="text-left text-slate-400"><tr><th className="p-4">Score</th><th>Risk</th><th>K-mer</th><th>Sequence hash</th><th>Created</th><th>Action</th></tr></thead><tbody>{items.map((r) => <tr key={r._id} className="border-t border-white/10"><td className="p-4 font-black text-white">{Math.round(r.score || 0)}%</td><td><StatusBadge status={(r.score || 0) >= 90 ? "flagged" : (r.score || 0) >= 70 ? "pending" : "verified"} /></td><td>{r.kmerSize}</td><td className="max-w-xs truncate font-mono text-xs text-slate-300">{r.sequenceHash}</td><td className="text-slate-400">{new Date(r.createdAt).toLocaleString()}</td><td>{r.geneEditId ? <Link to={`/similarity/report/${r.geneEditId}`} className="text-[#00ff88]">Open</Link> : "-"}</td></tr>)}</tbody></table></div> : <EmptyState title="No similarity reports" description="Reports appear after users save drafts or admins open generated analyses." />}
    </div>
  );
}
