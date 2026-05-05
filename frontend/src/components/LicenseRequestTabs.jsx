export default function LicenseRequestTabs({ tab, setTab, incomingCount, outgoingCount }) {
  return (
    <div className="surface flex flex-wrap gap-2 p-2">
      {[["incoming", `Incoming Requests (${incomingCount || 0})`], ["outgoing", `Outgoing Requests (${outgoingCount || 0})`]].map(([id, label]) => (
        <button key={id} onClick={() => setTab(id)} className={`rounded-2xl px-4 py-2 text-sm font-bold transition ${tab === id ? "bg-[#00ff88] text-black" : "border border-white/10 bg-white/[0.03] text-white"}`}>{label}</button>
      ))}
    </div>
  );
}
