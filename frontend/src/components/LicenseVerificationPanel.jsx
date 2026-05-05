import StatusBadge from "./StatusBadge.jsx";

export default function LicenseVerificationPanel({ verification }) {
  const result = verification?.result || "Pending Verification";
  const status = result === "Verified License" ? "verified" : result.includes("Invalid") ? "rejected" : "pending_verification";
  return (
    <section className="surface p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-black text-white">{result}</h2>
        <StatusBadge status={status} />
      </div>
      <div className="mt-5 grid gap-3 md:grid-cols-2">
        {(verification?.checks || []).map((check) => (
          <div key={check.label} className={`rounded-2xl border p-4 ${check.passed ? "border-[#00ff88]/30 bg-[#00ff88]/10" : check.optional ? "border-amber-400/30 bg-amber-400/10" : "border-red-400/30 bg-red-400/10"}`}>
            <p className="font-bold text-white">{check.passed ? "Passed" : check.optional ? "Optional" : "Failed"}</p>
            <p className="mt-1 text-sm text-slate-300">{check.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
