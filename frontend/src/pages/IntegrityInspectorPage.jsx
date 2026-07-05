import { useState } from "react";
import DataIntegrityInspector from "../components/DataIntegrityInspector.jsx";
import { EmptyState, PageHeader } from "../components/ui.jsx";

const API = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");

export default function IntegrityInspectorPage() {
  const [query, setQuery] = useState("");
  const [geneEditId, setGeneEditId] = useState("");
  const [error, setError] = useState("");

  async function resolve(e) {
    e.preventDefault();
    setError("");
    setGeneEditId("");
    try {
      const res = await fetch(`${API}/api/certificates/verify?query=${encodeURIComponent(query)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Record not found.");
      setGeneEditId(data.geneEdit?._id || "");
      if (!data.geneEdit?._id) throw new Error("Certificate found, but no linked MongoDB gene edit record is available.");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 p-6">
      <PageHeader eyebrow="Admin integrity" title="Integrity Inspector" description="Resolve a token, certificate, transaction hash, sequence hash, or owner wallet into a GeneChain integrity comparison." />
      <form onSubmit={resolve} className="surface flex flex-col gap-3 p-3 md:flex-row">
        <input className="premium-input flex-1" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Token ID, certificate ID, tx hash, sequence hash, or wallet" />
        <button className="premium-button">Load Inspector</button>
      </form>
      {error && <div className="rounded-2xl border border-red-400/30 bg-red-400/10 p-4 text-red-100">{error}</div>}
      {geneEditId ? <DataIntegrityInspector geneEditId={geneEditId} /> : <EmptyState title="No record selected" description="Search for a public certificate or registry identifier to run integrity checks." />}
    </div>
  );
}
