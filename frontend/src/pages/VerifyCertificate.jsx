import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import CertificateCard from "../components/CertificateCard.jsx";
import DataIntegrityInspector from "../components/DataIntegrityInspector.jsx";
import VerificationTimeline from "../components/VerificationTimeline.jsx";
import { EmptyState, PageHeader } from "../components/ui.jsx";

const API = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");

export default function VerifyCertificate() {
  const params = useParams();
  const direct = params.certificateId || params.tokenId || params.sequenceHash;
  const [query, setQuery] = useState(direct || "");
  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function search(nextQuery = query) {
    if (!String(nextQuery || "").trim()) return;
    setLoading(true);
    setError("");
    setPayload(null);
    try {
      const res = params.certificateId && nextQuery === params.certificateId
        ? await fetch(`${API}/api/certificates/${encodeURIComponent(nextQuery)}`)
        : await fetch(`${API}/api/certificates/verify?query=${encodeURIComponent(nextQuery)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Certificate not found.");
      setPayload(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { if (direct) search(direct); }, [direct]);

  return (
    <div className="mx-auto max-w-7xl space-y-8 p-6">
      <PageHeader eyebrow="Public verification" title="Verify GeneChain Certificate" description="Search by certificate ID, token ID, transaction hash, sequence hash, or owner wallet without signing in." />
      <form onSubmit={(e) => { e.preventDefault(); search(); }} className="surface flex flex-col gap-3 p-3 md:flex-row">
        <input className="premium-input flex-1" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Certificate ID, token ID, tx hash, sequence hash, or owner wallet" />
        <button className="premium-button min-w-36" disabled={loading}>{loading ? "Verifying..." : "Verify"}</button>
      </form>
      {error && <div className="rounded-2xl border border-red-400/30 bg-red-400/10 p-4 text-red-100">{error}</div>}
      {payload ? <><CertificateCard payload={payload} /><DataIntegrityInspector geneEditId={payload.geneEdit?._id} /><section className="surface p-6"><h2 className="mb-5 text-xl font-black text-white">Full Provenance Timeline</h2><VerificationTimeline certificate={payload.certificate} auditLogs={payload.auditLogs} /></section></> : !loading && !error ? <EmptyState title="Ready to verify" description="Paste a public identifier to render certificate status, linked metadata, integrity checks, and provenance history." /> : null}
    </div>
  );
}
