export default function KmerOverlapViewer({ score = 0 }) {
  const filled = Math.round((Number(score) || 0) / 5);
  return (
    <div className="surface-card p-5">
      <h3 className="font-black text-white">K-mer Overlap Preview</h3>
      <div className="mt-4 grid gap-1" style={{ gridTemplateColumns: "repeat(20, minmax(0, 1fr))" }}>
        {Array.from({ length: 20 }).map((_, i) => <span key={i} className={`h-8 rounded-md border ${i < filled ? "border-[#00ff88]/30 bg-[#00ff88]/40" : i < filled + 4 ? "border-amber-400/30 bg-amber-400/20" : "border-white/10 bg-white/[0.04]"}`} />)}
      </div>
      <p className="mt-3 text-sm text-slate-400">Colored blocks summarize matched k-mer density without exposing raw sequence content.</p>
    </div>
  );
}
