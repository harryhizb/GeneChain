import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { getAllEdits } from "../utils/contract.js";
import { useApp } from "../App.jsx";

const LICENSE_TYPES = ["All", "CC-BY", "CC-BY-NC", "All-Rights-Reserved", "Custom"];
const PER_PAGE = 10;

function exportCSV(data) {
  const headers = ["Token ID", "Title", "Author", "License", "Organism", "Loci", "Date", "Status", "IPFS CID", "Flagged"];
  const rows = data.map((e) => [
    e.tokenId,
    `"${(e.metadata?.title || "").replace(/"/g, '""')}"`,
    e.author,
    e.licenseType,
    e.metadata?.organism || "",
    e.metadata?.loci || "",
    new Date(e.timestamp * 1000).toLocaleDateString(),
    e.isActive ? "Active" : "Inactive",
    e.ipfsCID,
    e.flagged ? "Yes" : "No",
  ]);
  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `genechain_registry_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminPanel() {
  const { walletAddress } = useApp();
  const [edits, setEdits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [flagged, setFlagged] = useState(() => {
    try { return JSON.parse(localStorage.getItem("flagged_edits") || "{}"); } catch { return {}; }
  });

  // Filters
  const [filterLicense, setFilterLicense] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [searchTitle, setSearchTitle] = useState("");

  useEffect(() => { loadEdits(); }, []);

  async function loadEdits() {
    setLoading(true);
    try {
      const data = await getAllEdits();
      setEdits(data.reverse());
    } catch (err) {
      toast.error("Failed to load edits: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  function toggleFlag(tokenId) {
    const updated = { ...flagged, [tokenId]: !flagged[tokenId] };
    setFlagged(updated);
    localStorage.setItem("flagged_edits", JSON.stringify(updated));
    toast.success(updated[tokenId] ? "Flagged for review" : "Flag removed");
  }

  const filtered = edits
    .map((e) => ({ ...e, flagged: !!flagged[e.tokenId] }))
    .filter((e) => {
      if (filterLicense !== "All" && e.licenseType !== filterLicense) return false;
      if (filterStatus === "Active" && !e.isActive) return false;
      if (filterStatus === "Inactive" && e.isActive) return false;
      if (filterStatus === "Flagged" && !e.flagged) return false;
      if (searchTitle && !(e.metadata?.title || "").toLowerCase().includes(searchTitle.toLowerCase())) return false;
      if (filterDateFrom) {
        const from = new Date(filterDateFrom).getTime() / 1000;
        if (e.timestamp < from) return false;
      }
      if (filterDateTo) {
        const to = new Date(filterDateTo).getTime() / 1000 + 86400;
        if (e.timestamp > to) return false;
      }
      return true;
    });

  const paged = filtered.slice(page * PER_PAGE, (page + 1) * PER_PAGE);
  const totalPages = Math.ceil(filtered.length / PER_PAGE);

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="page-title">Admin Panel</h1>
          <p className="page-subtitle">Manage and monitor all registered gene edits</p>
        </div>
        <div className="flex gap-3">
          <button onClick={loadEdits} className="btn-secondary text-xs">↻ Refresh</button>
          <button onClick={() => exportCSV(filtered)} className="btn-primary text-xs" id="export-csv-btn">
            ⬇ Export CSV ({filtered.length})
          </button>
        </div>
      </div>

      {/* Stats banner */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Total Edits", value: edits.length, color: "text-accent" },
          { label: "Active", value: edits.filter(e => e.isActive).length, color: "text-green-400" },
          { label: "Inactive", value: edits.filter(e => !e.isActive).length, color: "text-text-dim" },
          { label: "Flagged", value: Object.values(flagged).filter(Boolean).length, color: "text-warning" },
        ].map((s) => (
          <div key={s.label} className="card text-center">
            <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
            <div className="text-xs text-text-dim mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="card space-y-3">
        <h2 className="font-semibold text-text text-sm">Filters</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="label">License</label>
            <select className="input" value={filterLicense} onChange={(e) => { setFilterLicense(e.target.value); setPage(0); }}>
              {LICENSE_TYPES.map((l) => <option key={l}>{l}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Status</label>
            <select className="input" value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setPage(0); }}>
              <option>All</option><option>Active</option><option>Inactive</option><option>Flagged</option>
            </select>
          </div>
          <div>
            <label className="label">From Date</label>
            <input type="date" className="input" value={filterDateFrom} onChange={(e) => { setFilterDateFrom(e.target.value); setPage(0); }} />
          </div>
          <div>
            <label className="label">To Date</label>
            <input type="date" className="input" value={filterDateTo} onChange={(e) => { setFilterDateTo(e.target.value); setPage(0); }} />
          </div>
        </div>
        <div>
          <label className="label">Search by Title</label>
          <input className="input max-w-sm" placeholder="Search title..." value={searchTitle} onChange={(e) => { setSearchTitle(e.target.value); setPage(0); }} />
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex items-center gap-2 text-text-dim py-8"><div className="spinner w-5 h-5" /> Loading all registrations...</div>
      ) : (
        <>
          <div className="table-container">
            <table className="table text-xs">
              <thead>
                <tr>
                  <th>Token</th>
                  <th>Title</th>
                  <th>Author</th>
                  <th>License</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paged.length === 0 ? (
                  <tr><td colSpan={7} className="text-center text-text-dim py-8">No results match your filters.</td></tr>
                ) : paged.map((e) => (
                  <tr key={e.tokenId}>
                    <td className="font-mono text-accent">#{e.tokenId}</td>
                    <td>
                      <div className="max-w-[140px] truncate text-text" title={e.metadata?.title}>{e.metadata?.title || "Untitled"}</div>
                      {e.flagged && <span className="badge bg-warning/10 text-warning border-warning/20 mt-0.5">⚑ Flagged</span>}
                    </td>
                    <td className="font-mono text-text-dim">{e.author?.slice(0, 6)}...{e.author?.slice(-4)}</td>
                    <td>
                      <span className="badge border-border text-text-dim">{e.licenseType}</span>
                    </td>
                    <td className="text-text-dim">{new Date(e.timestamp * 1000).toLocaleDateString()}</td>
                    <td>
                      <span className={`badge ${e.isActive ? "bg-green-500/10 text-green-400 border-green-500/20" : "bg-muted/10 text-muted border-muted/20"}`}>
                        {e.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      <button
                        onClick={() => toggleFlag(e.tokenId)}
                        className={`text-xs px-2 py-1 rounded transition-colors ${e.flagged ? "text-warning hover:text-yellow-300" : "text-text-dim hover:text-warning"}`}
                        title={e.flagged ? "Remove flag" : "Flag for review"}
                      >
                        {e.flagged ? "⚑ Unflag" : "⚐ Flag"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center gap-3">
              <button disabled={page === 0} onClick={() => setPage(page - 1)} className="btn-secondary text-xs">← Prev</button>
              <span className="text-xs text-text-dim">Page {page + 1} of {totalPages} ({filtered.length} results)</span>
              <button disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)} className="btn-secondary text-xs">Next →</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
