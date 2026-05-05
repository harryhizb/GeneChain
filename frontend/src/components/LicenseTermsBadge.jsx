export default function LicenseTermsBadge({ children, enabled = true }) {
  return <span className={`rounded-full border px-3 py-1 text-xs font-bold ${enabled ? "border-[#00ff88]/30 bg-[#00ff88]/10 text-[#00ff88]" : "border-red-400/30 bg-red-400/10 text-red-200"}`}>{children}</span>;
}
