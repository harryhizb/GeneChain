import { useEffect, useState } from "react";
import InstitutionCard from "../components/InstitutionCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { EmptyState, PageHeader } from "../components/ui.jsx";

const API = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");

export default function Institutions() {
  const { role, getAuthHeader } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: "", type: "University", country: "", website: "" });
  async function load() {
    setLoading(true);
    fetch(`${API}/api/institutions`).then((r) => r.json()).then((d) => setItems(d.items || [])).finally(() => setLoading(false));
  }
  useEffect(() => { load(); }, []);
  async function createInstitution() {
    if (!form.name.trim()) return;
    await fetch(`${API}/api/admin/institutions`, { method: "POST", headers: { "Content-Type": "application/json", ...getAuthHeader() }, body: JSON.stringify(form) });
    setForm({ name: "", type: "University", country: "", website: "" });
    load();
  }
  async function verifyInstitution(id) {
    await fetch(`${API}/api/admin/institutions/${id}/verify`, { method: "PATCH", headers: { "Content-Type": "application/json", ...getAuthHeader() }, body: JSON.stringify({ verifiedInstitution: true }) });
    load();
  }
  return (
    <div className="mx-auto max-w-7xl space-y-8 p-6">
      <PageHeader eyebrow="Institution registry" title="Research Institutions" description="Browse universities, labs, startups, and hospitals linked to public GeneChain researcher profiles." />
      {role === "admin" && <section className="surface p-4"><h2 className="mb-3 text-lg font-black text-white">Admin Institution Setup</h2><div className="grid gap-3 md:grid-cols-5"><input className="premium-input" placeholder="Name" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} /><select className="premium-input" value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}>{["University", "Research Lab", "Biotech Startup", "Hospital", "Other"].map((x) => <option key={x}>{x}</option>)}</select><input className="premium-input" placeholder="Country" value={form.country} onChange={(e) => setForm((p) => ({ ...p, country: e.target.value }))} /><input className="premium-input" placeholder="Website" value={form.website} onChange={(e) => setForm((p) => ({ ...p, website: e.target.value }))} /><button onClick={createInstitution} className="premium-button">Create</button></div></section>}
      {loading ? <div className="skeleton h-96" /> : items.length ? <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{items.map((item) => <div key={item._id} className="space-y-3"><InstitutionCard institution={item} />{role === "admin" && !item.verifiedInstitution && !item.fromProfiles && <button onClick={() => verifyInstitution(item._id)} className="ghost-button w-full px-3 py-2 text-sm">Verify Institution</button>}</div>)}</div> : <EmptyState title="No institutions yet" description="Add an institution from the admin setup or update a researcher profile with an institution name." />}
    </div>
  );
}
