import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import StatusBadge from "../components/StatusBadge.jsx";

const API = import.meta.env.VITE_BACKEND_URL || "http://localhost:3001";

export default function UserDashboard() {
  const { username, walletAddress, getAuthHeader } = useAuth();
  const [edits, setEdits] = useState([]);
  const [licenses, setLicenses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch(`${API}/api/gene-edits/my`, { headers: getAuthHeader() }).then((r) => r.json()),
      fetch(`${API}/api/licenses/incoming`, { headers: getAuthHeader() }).then((r) => r.json()).catch(() => ({ items: [] })),
    ]).then(([editData, licenseData]) => {
      setEdits(editData.items || []);
      setLicenses(licenseData.items || []);
    }).finally(() => setLoading(false));
  }, []);

  const stats = useMemo(() => ({
    total: edits.length,
    pending: edits.filter((e) => e.status === "pending_review").length,
    approved: edits.filter((e) => e.status === "approved").length,
    licenses: licenses.filter((l) => l.status === "approved").length,
  }), [edits, licenses]);

  if (loading) return <div className="p-12 text-center text-[#00ff88]">Loading dashboard...</div>;
  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-3xl font-black text-white">Welcome, {username || `${walletAddress?.slice(0, 6)}...${walletAddress?.slice(-4)}`}</h1>
          <p className="mt-1 text-[#9ca3af]">{new Date().toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</p>
        </div>
        <Link to="/register" className="rounded-lg bg-[#00ff88] px-4 py-3 font-bold text-black transition hover:scale-[1.02]">+ New Registration</Link>
      </div>
      <div className="grid gap-4 md:grid-cols-4">{[["Total Registered", stats.total], ["Pending Approval", stats.pending], ["Approved", stats.approved], ["Licenses Active", stats.licenses]].map(([k, v]) => <div key={k} className="rounded-xl border border-[#1e1e2e] bg-[#12121a] p-5"><p className="text-sm text-[#9ca3af]">{k}</p><p className="mt-2 text-3xl font-black text-white">{v}</p></div>)}</div>
      <section className="rounded-xl border border-[#1e1e2e] bg-[#12121a] p-5">
        <h2 className="mb-4 text-xl font-bold text-white">Registrations</h2>
        {edits.length ? <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="text-left text-[#9ca3af]"><tr><th className="py-3">Title</th><th>Date Submitted</th><th>Organism</th><th>Status</th><th>Actions</th></tr></thead><tbody>{edits.slice(0, 5).map((e) => <tr key={e._id} className="border-t border-[#1e1e2e]"><td className="py-3 text-white">{e.title}</td><td>{e.submittedAt ? new Date(e.submittedAt).toLocaleDateString() : "-"}</td><td>{e.organism || "-"}</td><td><StatusBadge status={e.status} /></td><td><Link to={`/my-edits`} className="text-[#00ff88]">View Details</Link></td></tr>)}</tbody></table></div> : <div className="p-8 text-center text-[#9ca3af]">No submissions yet. Start with a draft registration.</div>}
      </section>
    </div>
  );
}
