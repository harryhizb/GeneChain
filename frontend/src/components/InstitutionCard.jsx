import { Link } from "react-router-dom";

export default function InstitutionCard({ institution = {} }) {
  const stats = institution.stats || {};
  return (
    <article className="surface-card hover-lift p-5">
      <div className="flex items-start justify-between gap-3">
        <div><h2 className="text-xl font-black text-white">{institution.name}</h2><p className="mt-1 text-sm text-slate-400">{institution.type || "Other"} | {institution.country || "Global"}</p></div>
        {institution.verifiedInstitution && <span className="rounded-full border border-[#00ff88]/30 bg-[#00ff88]/10 px-3 py-1 text-xs font-bold text-[#00ff88]">Verified</span>}
      </div>
      <div className="mt-5 grid grid-cols-3 gap-2 text-center text-sm"><div className="rounded-xl border border-white/10 bg-white/[0.03] p-3"><p className="font-black text-white">{stats.researchers || 0}</p><p className="text-xs text-slate-500">Researchers</p></div><div className="rounded-xl border border-white/10 bg-white/[0.03] p-3"><p className="font-black text-white">{stats.totalGeneEdits || 0}</p><p className="text-xs text-slate-500">Gene edits</p></div><div className="rounded-xl border border-white/10 bg-white/[0.03] p-3"><p className="font-black text-white">{stats.approvedCertificates || 0}</p><p className="text-xs text-slate-500">Certificates</p></div></div>
      <div className="mt-4 flex gap-3">{institution.website && <a href={institution.website} target="_blank" rel="noreferrer" className="ghost-button px-3 py-2 text-xs">Website</a>}<Link to={`/institutions/${institution._id}`} className="premium-button px-3 py-2 text-xs">Open</Link></div>
    </article>
  );
}
