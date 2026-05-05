export default function SimilarityGauge({ score = 0, riskLevel = "Likely Novel" }) {
  const value = Math.max(0, Math.min(100, Number(score) || 0));
  const tone = value >= 90 ? "#ef4444" : value >= 70 ? "#f59e0b" : "#00ff88";
  return (
    <div className="surface-card flex flex-col items-center p-6">
      <div className="relative grid h-44 w-44 place-items-center rounded-full" style={{ background: `conic-gradient(${tone} ${value * 3.6}deg, rgba(255,255,255,0.08) 0deg)` }}>
        <div className="grid h-32 w-32 place-items-center rounded-full bg-[#0b1020]">
          <div className="text-center"><p className="text-4xl font-black text-white">{Math.round(value)}%</p><p className="text-xs uppercase tracking-wider text-slate-400">Similarity</p></div>
        </div>
      </div>
      <p className="mt-5 text-lg font-black text-white">{riskLevel}</p>
      <div className="mt-4 grid w-full grid-cols-3 gap-2 text-center text-xs font-bold">
        <span className="rounded-xl border border-[#00ff88]/30 bg-[#00ff88]/10 p-2 text-[#00ff88]">Novel</span>
        <span className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-2 text-amber-200">Warning</span>
        <span className="rounded-xl border border-red-400/30 bg-red-400/10 p-2 text-red-200">Infringement</span>
      </div>
    </div>
  );
}
