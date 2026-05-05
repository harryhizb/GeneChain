import { Link } from "react-router-dom";
import ResearchAreaBadge from "./ResearchAreaBadge.jsx";

function avatar(seed = "GC") {
  return seed.slice(2, 4).toUpperCase() || "GC";
}

export default function ProfileCard({ researcher = {}, stats = {}, compact = false }) {
  return (
    <article className="surface-card p-5">
      <div className="flex items-start gap-4">
        <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border border-[#00ff88]/25 bg-[#00ff88]/10 font-black text-[#00ff88]">{avatar(researcher.avatarSeed || researcher.walletAddress || researcher.displayName)}</div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-xl font-black text-white">{researcher.displayName || researcher.username || "GeneChain Researcher"}</h2>
            {researcher.verifiedResearcher && <span className="rounded-full border border-[#00ff88]/30 bg-[#00ff88]/10 px-2 py-0.5 text-xs font-bold text-[#00ff88]">Verified</span>}
          </div>
          <p className="mt-1 truncate font-mono text-xs text-slate-400">{researcher.walletAddress}</p>
          <p className="mt-2 text-sm text-slate-300">{[researcher.title, researcher.department, researcher.institution?.name || researcher.institution].filter(Boolean).join(" | ") || "Institution not specified"}</p>
        </div>
      </div>
      {!compact && <p className="mt-4 text-sm leading-6 text-slate-400">{researcher.bio || "No public bio provided yet."}</p>}
      <div className="mt-4 flex flex-wrap gap-2">{(researcher.researchAreas || []).slice(0, 6).map((area) => <ResearchAreaBadge key={area}>{area}</ResearchAreaBadge>)}</div>
      {!compact && <div className="mt-5 grid grid-cols-3 gap-3 text-center text-sm"><div className="rounded-xl border border-white/10 bg-white/[0.03] p-3"><p className="font-black text-white">{stats.approvedGeneEdits || 0}</p><p className="text-xs text-slate-500">Approved</p></div><div className="rounded-xl border border-white/10 bg-white/[0.03] p-3"><p className="font-black text-white">{stats.certificatesVerified || 0}</p><p className="text-xs text-slate-500">Certificates</p></div><div className="rounded-xl border border-white/10 bg-white/[0.03] p-3"><p className="font-black text-white">{stats.licensesGranted || 0}</p><p className="text-xs text-slate-500">Granted</p></div></div>}
      {researcher.walletAddress && <Link to={`/researchers/${researcher.walletAddress}`} className="mt-4 inline-flex text-sm font-bold text-[#00ff88]">View public profile</Link>}
    </article>
  );
}
