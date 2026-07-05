import { useEffect, useMemo, useState } from "react";
import ProfileCard from "../components/ProfileCard.jsx";
import { DemoLabel, EmptyState, FilterBar, PageHeader } from "../components/ui.jsx";

const API = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");
const DEMO = [
  { walletAddress: "0x0000000000000000000000000000000000000001", displayName: "Demo Preview Researcher", institution: "Demo Genome Lab", title: "CRISPR Researcher", researchAreas: ["CRISPR", "Synthetic Biology"], verifiedResearcher: true, stats: { approvedGeneEdits: 3, certificatesVerified: 2 } },
];

export default function Researchers() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API}/api/researchers`)
      .then((r) => r.json())
      .then((data) => setItems(data.items || []))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return items;
    return items.filter((item) => [
      item.displayName,
      item.walletAddress,
      item.institution,
      item.title,
      ...(item.researchAreas || []),
    ].filter(Boolean).join(" ").toLowerCase().includes(q));
  }, [items, search]);

  const display = filtered.length ? filtered : DEMO;
  const demo = !filtered.length && !loading;

  return (
    <div className="mx-auto max-w-7xl space-y-8 p-6">
      <PageHeader eyebrow="Researcher network" title="Public Researcher Profiles" description="Browse public GeneChain researcher profiles, institutions, research areas, and approved registry activity." />
      <FilterBar><input className="premium-input flex-1" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search researcher, wallet, institution, or research area" /></FilterBar>
      {demo && <div className="flex items-center gap-3"><DemoLabel /><p className="text-sm text-slate-500">No matching public profiles yet, showing frontend-only demo preview.</p></div>}
      {loading ? <div className="skeleton h-96" /> : display.length ? <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{display.map((researcher) => <ProfileCard key={researcher.walletAddress} researcher={researcher} stats={researcher.stats || {}} />)}</div> : <EmptyState title="No public profiles" description="Researchers appear here after wallet login and profile setup." />}
    </div>
  );
}
