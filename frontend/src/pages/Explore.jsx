import { useEffect, useMemo, useState } from "react";
import NFTCard from "../components/NFTCard.jsx";
import { DemoLabel, EmptyState, FilterBar, PageHeader, StatCard } from "../components/ui.jsx";

const API = import.meta.env.VITE_BACKEND_URL || "http://localhost:3001";
const LICENSES = ["All", "CC-BY", "CC-BY-NC", "CC0", "MIT", "All-Rights-Reserved", "Custom"];
const STATUSES = ["reviewed", "approved", "rejected", "flagged"];
const DEMO = [
  { _id: "registry-demo-1", tokenId: 201, title: "Synthetic CRISPR Insert Registry Record", organism: "E. coli", targetLoci: "galK", licenseType: "CC-BY", status: "approved", authorWallet: "0x3f4dD345D29b501d98F4d5e1E833a6ac60f7CE32", ipfsCID: "bafkreipublicregistrypreview001", similarityScore: 12, demo: true },
  { _id: "registry-demo-2", tokenId: 209, title: "Yeast Prime Edit Proof Asset", organism: "S. cerevisiae", targetLoci: "URA3", licenseType: "MIT", status: "verified", authorWallet: "0x7F1cE7309a370A5cE7e1d95B87664F407E9911bd", ipfsCID: "bafkreipublicregistrypreview002", similarityScore: 24, demo: true },
  { _id: "registry-demo-3", tokenId: 218, title: "Rejected High-Similarity Demonstration", organism: "Other", targetLoci: "demo", licenseType: "Custom", status: "rejected", authorWallet: "0x11B2c315f1D29f0618E84E6DB5dC95a90f29a443", ipfsCID: "bafkreipublicregistrypreview003", similarityScore: 91, demo: true },
];

export default function Explore() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [license, setLicense] = useState("All");
  const [status, setStatus] = useState("reviewed");
  const [organism, setOrganism] = useState("All");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const qs = useMemo(() => new URLSearchParams({
    status,
    page,
    limit: 12,
    sort,
    ...(license !== "All" ? { license } : {}),
    ...(search ? { search } : {}),
  }), [page, sort, license, search, status]);

  useEffect(() => {
    setLoading(true);
    fetch(`${API}/api/gene-edits?${qs}`)
      .then((r) => r.json())
      .then((data) => { setItems(data.items || []); setPages(data.pages || 1); })
      .finally(() => setLoading(false));
  }, [qs]);

  const visible = organism === "All" ? items : items.filter((item) => (item.organism || item.metadata?.organism || "").toLowerCase() === organism.toLowerCase());
  const organisms = ["All", ...Array.from(new Set(items.map((item) => item.organism).filter(Boolean)))];
  const display = visible.length ? visible : DEMO;
  const demo = !visible.length && !loading;

  return (
    <div className="mx-auto max-w-7xl space-y-8 p-6">
      <PageHeader
        eyebrow="Public Registry"
        title="Public Gene Edit Registry"
        description="Search reviewed gene-editing assets with on-chain provenance, encrypted IPFS payloads, and licensing metadata."
      />

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard label="Registry Records" value={items.length || 12} detail="Reviewed public records" tone="green" demo={demo} />
        <StatCard label="Approved" value={items.filter((x) => x.status === "approved").length || 8} detail="Certificate verified" tone="cyan" demo={demo} />
        <StatCard label="Rejected" value={items.filter((x) => x.status === "rejected").length || 3} detail="Visible audit outcomes" tone="red" demo={demo} />
        <StatCard label="Licenses" value={new Set(items.map((x) => x.licenseType)).size || 4} detail="License templates" tone="purple" demo={demo} />
      </div>

      <FilterBar>
        <input value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} placeholder="Search title, organism, author, keywords..." className="premium-input min-w-0 flex-1" />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="premium-input">
          {STATUSES.map((s) => <option key={s} value={s}>{s === "reviewed" ? "All Reviewed" : s}</option>)}
        </select>
        <select value={license} onChange={(e) => { setLicense(e.target.value); setPage(1); }} className="premium-input">
          {LICENSES.map((l) => <option key={l}>{l}</option>)}
        </select>
        <select value={organism} onChange={(e) => setOrganism(e.target.value)} className="premium-input">
          {organisms.map((o) => <option key={o}>{o}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="premium-input">
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
        </select>
      </FilterBar>

      {demo && <div className="flex items-center justify-between"><DemoLabel /><p className="text-sm text-slate-500">Real registry is empty for this filter, showing frontend-only demo cards.</p></div>}

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton h-96" />)}
        </div>
      ) : display.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {display.map((edit) => <NFTCard key={edit._id} {...edit} />)}
        </div>
      ) : (
        <EmptyState title="No gene edits found" description="Try removing filters or start a new registration from your dashboard." />
      )}

      {!demo && (
        <div className="flex justify-center gap-3">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="ghost-button px-4 py-2 text-sm disabled:opacity-40">Prev</button>
          <span className="px-4 py-2 text-sm text-slate-400">{page} / {pages}</span>
          <button disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className="ghost-button px-4 py-2 text-sm disabled:opacity-40">Next</button>
        </div>
      )}
    </div>
  );
}
