import { Link } from "react-router-dom";

export default function SimilarityMatchCard({ match }) {
  return (
    <article className="surface-card hover-lift p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-black text-white">{match.title || "Untitled match"}</h3>
          <p className="mt-1 font-mono text-xs text-slate-400">{match.owner || "Owner not available"}</p>
        </div>
        <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-sm font-black text-[#22d3ee]">{Math.round(match.matchPercentage || match.similarity || 0)}%</span>
      </div>
      <div className="mt-4 grid gap-2 text-sm text-slate-300 md:grid-cols-2">
        <p>Token: <span className="font-mono text-white">#{match.tokenId || "N/A"}</span></p>
        <p>Organism: <span className="text-white">{match.organism || "N/A"}</span></p>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {match.geneEditId && <Link to={`/similarity/report/${match.geneEditId}`} className="ghost-button px-3 py-2 text-xs">Open Match</Link>}
        {match.certificateId && <Link to={`/verify/${match.certificateId}`} className="ghost-button px-3 py-2 text-xs">Certificate</Link>}
      </div>
    </article>
  );
}
