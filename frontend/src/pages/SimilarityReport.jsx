import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import KmerOverlapViewer from "../components/KmerOverlapViewer.jsx";
import SimilarityGauge from "../components/SimilarityGauge.jsx";
import SimilarityMatchCard from "../components/SimilarityMatchCard.jsx";
import { EmptyState, HashDisplay, PageHeader, StatCard } from "../components/ui.jsx";

const API = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");

export default function SimilarityReport() {
  const { geneEditId } = useParams();
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API}/api/similarity/report/${geneEditId}`)
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => { if (!ok) throw new Error(d.error || "Report not found."); setReport(d); })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [geneEditId]);

  return (
    <div className="mx-auto max-w-7xl space-y-8 p-6">
      <PageHeader eyebrow="Bioinformatics analysis" title="Advanced Similarity Analysis Report" description="K-mer overlap, Jaccard similarity, risk classification, and top related GeneChain records." />
      {loading ? <div className="skeleton h-96" /> : error ? <EmptyState title="Similarity report unavailable" description={error} action={<Link to="/explore" className="premium-button">Open Registry</Link>} /> : report && <>
        <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
          <SimilarityGauge score={report.score} riskLevel={report.riskLevel} />
          <div className="grid gap-4 md:grid-cols-4"><StatCard label="K-mer size" value={report.kmerSize || 5} tone="cyan" /><StatCard label="Total k-mers" value={report.totalKmers || 0} tone="green" /><StatCard label="Matching k-mers" value={report.matchingKmers || 0} tone="amber" /><StatCard label="Jaccard" value={report.jaccard || 0} tone="purple" /></div>
        </div>
        <KmerOverlapViewer score={report.score} />
        <section className="surface p-6"><h2 className="mb-4 text-xl font-black text-white">Top 5 Similar Gene Edits</h2><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{(report.matches || []).length ? report.matches.map((match, i) => <SimilarityMatchCard key={`${match.tokenId}-${i}`} match={match} />) : <EmptyState title="No close matches" description="No high-confidence overlap candidates were returned for this report." />}</div></section>
        <section className="surface p-6"><h2 className="mb-4 text-xl font-black text-white">Threshold Explanation</h2><p className="text-sm leading-6 text-slate-400">Less than 70% is classified as likely novel. Higher similarity produces a warning for researcher review, but only an exact sequence hash blocks registration.</p><HashDisplay className="mt-4" label="Sequence hash" value={report.sequenceHash} /></section>
      </>}
    </div>
  );
}
