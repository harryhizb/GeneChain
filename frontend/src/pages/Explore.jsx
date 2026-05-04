import { useEffect, useMemo, useState } from "react";
import NFTCard from "../components/NFTCard.jsx";

const API = import.meta.env.VITE_BACKEND_URL || "http://localhost:3001";
const LICENSES = ["All", "CC-BY", "CC-BY-NC", "CC0", "MIT", "All-Rights-Reserved", "Custom"];

export default function Explore() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [license, setLicense] = useState("All");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const qs = useMemo(() => new URLSearchParams({
    status: "reviewed",
    page,
    limit: 12,
    sort,
    ...(license !== "All" ? { license } : {}),
    ...(search ? { search } : {}),
  }), [page, sort, license, search]);

  useEffect(() => {
    setLoading(true);
    fetch(`${API}/api/gene-edits?${qs}`)
      .then((r) => r.json())
      .then((data) => { setItems(data.items || []); setPages(data.pages || 1); })
      .finally(() => setLoading(false));
  }, [qs]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="text-3xl font-black text-white">Explore Gene Edits</h1>
          <p className="mt-1 text-[#9ca3af]">Only admin-approved registrations are publicly searchable.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} placeholder="Search title, organism, author..." className="rounded-lg border border-[#1e1e2e] bg-[#0a0a0f] px-4 py-2 text-white outline-none focus:ring-2 focus:ring-[#00ff88]" />
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-lg border border-[#1e1e2e] bg-[#0a0a0f] px-4 py-2 text-white"><option value="newest">Newest First</option><option value="oldest">Oldest First</option></select>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">{LICENSES.map((lic) => <button key={lic} onClick={() => { setLicense(lic); setPage(1); }} className={`rounded-full border px-3 py-1 text-sm ${license === lic ? "border-[#00ff88] bg-[#00ff88]/10 text-[#00ff88]" : "border-[#1e1e2e] text-[#9ca3af]"}`}>{lic}</button>)}</div>
      {loading ? <div className="p-12 text-center text-[#00ff88]">Loading approved edits...</div> : items.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{items.map((edit) => <NFTCard key={edit._id} {...edit} />)}</div> : <div className="rounded-xl border border-[#1e1e2e] bg-[#12121a] p-10 text-center text-[#9ca3af]">No approved gene edits found.</div>}
      <div className="flex justify-center gap-3">
        <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-[#1e1e2e] px-4 py-2 text-sm text-white disabled:opacity-40">Prev</button>
        <span className="px-4 py-2 text-sm text-[#9ca3af]">{page} / {pages}</span>
        <button disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-[#1e1e2e] px-4 py-2 text-sm text-white disabled:opacity-40">Next</button>
      </div>
    </div>
  );
}
