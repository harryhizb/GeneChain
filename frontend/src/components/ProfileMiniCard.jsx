import { Link } from "react-router-dom";

function short(value) {
  return value ? `${value.slice(0, 6)}...${value.slice(-4)}` : "N/A";
}

export default function ProfileMiniCard({ profile, to }) {
  const seed = profile?.avatarSeed || profile?.walletAddress || "GC";
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-[#00ff88]/25 bg-[#00ff88]/10 text-xs font-black text-[#00ff88]">{seed.slice(2, 4).toUpperCase() || "GC"}</div>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <p className="truncate font-bold text-white">{profile?.displayName || short(profile?.walletAddress)}</p>
          {profile?.verifiedResearcher && <span className="rounded-full border border-[#00ff88]/30 bg-[#00ff88]/10 px-2 py-0.5 text-[10px] font-bold text-[#00ff88]">Verified</span>}
        </div>
        <p className="truncate font-mono text-xs text-slate-400">{short(profile?.walletAddress)}</p>
        <p className="truncate text-xs text-slate-500">{profile?.institution || "Not provided"}</p>
        {to && <Link className="text-xs font-bold text-[#22d3ee]" to={to}>View Profile</Link>}
      </div>
    </div>
  );
}
