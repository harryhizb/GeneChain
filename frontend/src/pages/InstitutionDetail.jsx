import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import InstitutionCard from "../components/InstitutionCard.jsx";
import ProfileCard from "../components/ProfileCard.jsx";
import { EmptyState, PageHeader } from "../components/ui.jsx";

const API = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");

export default function InstitutionDetail() {
  const { id } = useParams();
  const [institution, setInstitution] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { fetch(`${API}/api/institutions/${id}`).then((r) => r.json().then((d) => ({ ok: r.ok, d }))).then(({ ok, d }) => { if (!ok) throw new Error(d.error || "Institution not found."); setInstitution(d); }).catch((err) => setError(err.message)); }, [id]);
  return (
    <div className="mx-auto max-w-7xl space-y-8 p-6">
      <PageHeader eyebrow="Institution detail" title={institution?.name || "Institution"} description="Institution-linked researchers and aggregate GeneChain registry activity." />
      {error ? <EmptyState title="Institution unavailable" description={error} /> : institution ? <><InstitutionCard institution={institution} /><section className="surface p-6"><h2 className="mb-5 text-xl font-black text-white">Linked Researchers</h2><div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{institution.researchers?.length ? institution.researchers.map((r) => <ProfileCard key={r.walletAddress || r._id} researcher={r} compact />) : <EmptyState title="No linked researchers" description="Researchers can link themselves by updating their profile institution." />}</div></section></> : <div className="skeleton h-96" />}
    </div>
  );
}
