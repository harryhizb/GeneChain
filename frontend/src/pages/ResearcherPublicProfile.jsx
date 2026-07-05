import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import NFTCard from "../components/NFTCard.jsx";
import ProfileCard from "../components/ProfileCard.jsx";
import { EmptyState, PageHeader, StatCard, Timeline } from "../components/ui.jsx";

const API = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");

export default function ResearcherPublicProfile() {
  const { address } = useParams();
  const [payload, setPayload] = useState(null);
  useEffect(() => { fetch(`${API}/api/researchers/${address}`).then((r) => r.json()).then(setPayload); }, [address]);
  const stats = payload?.stats || {};
  return (
    <div className="mx-auto max-w-7xl space-y-8 p-6">
      <PageHeader eyebrow="Public researcher" title={payload?.researcher?.displayName || "Researcher Profile"} description="Audit-safe public profile showing approved registry activity only. Private encrypted sequence data is never exposed." />
      {payload ? <><div className="grid gap-6 lg:grid-cols-[380px_1fr]"><ProfileCard researcher={payload.researcher} stats={stats} /><div className="grid gap-4 md:grid-cols-3"><StatCard label="Approved edits" value={stats.approvedGeneEdits || 0} /><StatCard label="Verified certificates" value={stats.certificatesVerified || 0} tone="cyan" /><StatCard label="Licenses granted" value={stats.licensesGranted || 0} tone="purple" /></div></div><section className="surface p-6"><h2 className="mb-5 text-xl font-black text-white">Approved Gene Edits</h2><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{payload.approvedGeneEdits?.length ? payload.approvedGeneEdits.map((edit) => <NFTCard key={edit._id} {...edit} showActions={false} />) : <EmptyState title="No public records" description="This researcher has no approved public gene edits yet." />}</div></section><section className="surface p-6"><h2 className="mb-5 text-xl font-black text-white">Public Activity Timeline</h2><Timeline items={(payload.activity || []).map((a) => ({ title: a.action, description: a.title, time: a.timestamp ? new Date(a.timestamp).toLocaleString() : "" }))} /></section></> : <div className="skeleton h-96" />}
    </div>
  );
}
