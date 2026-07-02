import { useEffect, useState } from "react";
import { Activity, Cloud, Database, KeyRound, Network, Server } from "lucide-react";
import { PageHeader } from "../components/ui.jsx";
const API = import.meta.env.VITE_BACKEND_URL || "http://localhost:3001";
export default function SystemHealth() {
  const [health, setHealth] = useState(null);
  useEffect(() => { fetch(`${API}/api/health`).then((r) => r.json()).then(setHealth).catch(() => setHealth({ status: "offline" })); }, []);
  const rows = health ? [[Server, "Backend API", health.status], [Database, "MongoDB", health.mongodb?.status], [Cloud, "IPFS / Pinata", health.pinataConfigured ? "configured" : "missing"], [Network, "Sepolia RPC", health.sepolia?.status], [Activity, "Contract", health.contractAddress ? "loaded" : "missing"], [KeyRound, "Demo relayer", health.relayerConfigured ? "configured" : "missing"]] : [];
  return <div className="mx-auto max-w-6xl space-y-8 p-6"><PageHeader eyebrow="Live diagnostics" title="System Health" description="Read-only readiness checks for the API, database, storage, blockchain network, contract, and assisted transaction service." /><div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{rows.map(([Icon, name, value]) => { const ok = ["ok", "connected", "configured", "loaded"].includes(value); return <section key={name} className="surface p-5"><div className="flex items-center justify-between"><Icon className={ok ? "text-[#00ff88]" : "text-amber-300"} /><span className={`h-3 w-3 rounded-full ${ok ? "bg-[#00ff88]" : "bg-amber-300"}`} /></div><h2 className="mt-5 font-black text-white">{name}</h2><p className="mt-1 capitalize text-slate-400">{value || "checking"}</p></section>; })}</div>{health?.sepolia?.blockNumber && <div className="surface p-5 text-sm text-slate-300">Latest Sepolia block: <strong className="text-white">{health.sepolia.blockNumber}</strong><br />Contract: <span className="font-mono">{health.contractAddress}</span></div>}</div>;
}
