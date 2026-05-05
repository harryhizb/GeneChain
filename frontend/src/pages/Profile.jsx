import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import NFTCard from "../components/NFTCard.jsx";
import ProfileCard from "../components/ProfileCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { EmptyState, PageHeader, StatCard } from "../components/ui.jsx";

const API = import.meta.env.VITE_BACKEND_URL || "http://localhost:3001";

export default function Profile() {
  const { walletAddress, getAuthHeader } = useAuth();
  const [payload, setPayload] = useState(null);
  const [form, setForm] = useState({ displayName: "", institution: "", department: "", title: "", country: "", bio: "", researchAreas: "", website: "", orcid: "" });

  async function load() {
    if (!walletAddress) return;
    const data = await fetch(`${API}/api/users/${walletAddress}`).then((r) => r.json());
    setPayload(data);
    const r = data.researcher || {};
    setForm({ displayName: r.displayName || "", institution: r.institution || "", department: r.department || "", title: r.title || "", country: r.country || "", bio: r.bio || "", researchAreas: (r.researchAreas || []).join(", "), website: r.website || "", orcid: r.orcid || "" });
  }

  useEffect(() => { load(); }, [walletAddress]);

  async function save() {
    const res = await fetch(`${API}/api/users/profile`, { method: "PATCH", headers: { "Content-Type": "application/json", ...getAuthHeader() }, body: JSON.stringify(form) });
    const data = await res.json();
    if (!res.ok) return toast.error(data.error || "Profile update failed.");
    toast.success("Researcher profile updated.");
    load();
  }

  const stats = payload?.stats || {};
  return (
    <div className="mx-auto max-w-7xl space-y-8 p-6">
      <PageHeader eyebrow="Researcher profile" title="Profile & Institution" description="Maintain public researcher identity, affiliations, research areas, and registry-facing profile data." />
      <div className="grid gap-5 md:grid-cols-4"><StatCard label="Submitted" value={stats.totalGeneEdits || 0} /><StatCard label="Approved" value={stats.approvedGeneEdits || 0} tone="cyan" /><StatCard label="Certificates" value={stats.certificatesVerified || 0} tone="purple" /><StatCard label="Avg risk" value={`${stats.similarityRiskAverage || 0}%`} tone="amber" /></div>
      <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <ProfileCard researcher={payload?.researcher} stats={stats} />
        <section className="surface p-5"><h2 className="mb-4 text-xl font-black text-white">Edit Public Profile</h2><div className="grid gap-3 md:grid-cols-2">{["displayName", "institution", "department", "title", "country", "website", "orcid", "researchAreas"].map((key) => <input key={key} className="premium-input" placeholder={key} value={form[key]} onChange={(e) => setForm((p) => ({ ...p, [key]: e.target.value }))} />)}<textarea className="premium-input min-h-28 md:col-span-2" placeholder="Bio" value={form.bio} onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))} /></div><button onClick={save} className="mt-4 premium-button">Save Profile</button></section>
      </div>
      <section className="surface p-6"><h2 className="mb-5 text-xl font-black text-white">Public Approved Gene Edits</h2><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{payload?.approvedGeneEdits?.length ? payload.approvedGeneEdits.map((edit) => <NFTCard key={edit._id} {...edit} showActions={false} />) : <EmptyState title="No public gene edits" description="Approved public records linked to your wallet will appear here." />}</div></section>
    </div>
  );
}
