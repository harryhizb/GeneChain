export default function QRCodeBlock({ value = "" }) {
  const seed = Array.from(value || "genechain").reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return (
    <div className="grid h-28 w-28 grid-cols-7 gap-1 rounded-2xl border border-white/10 bg-black/25 p-2" aria-label="Decorative verification QR block">
      {Array.from({ length: 49 }).map((_, i) => (
        <span key={i} className={`rounded-[3px] ${(i + seed) % 4 === 0 || i % 13 === 0 ? "bg-[#00ff88]" : (i + seed) % 5 === 0 ? "bg-[#22d3ee]" : "bg-white/10"}`} />
      ))}
    </div>
  );
}
