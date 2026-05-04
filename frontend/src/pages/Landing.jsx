import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useWeb3 } from "../context/Web3Context.jsx";
import NFTCard from "../components/NFTCard.jsx";

const API = import.meta.env.VITE_BACKEND_URL || "http://localhost:3001";

export default function Landing() {
  const { connectWallet, isConnecting } = useWeb3();
  const [recent, setRecent] = useState([]);
  const [count, setCount] = useState(0);

  useEffect(() => {
    fetch(`${API}/api/gene-edits?status=approved&limit=4`).then((r) => r.json()).then((data) => { setRecent(data.items || []); setCount(data.total || 0); }).catch(() => {});
  }, []);

  return (
    <div className="bg-[#0a0a0f] text-white">
      <section className="relative min-h-[calc(100vh-64px)] overflow-hidden px-6 py-20">
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "linear-gradient(#00ff8820 1px, transparent 1px), linear-gradient(90deg, #00ff8820 1px, transparent 1px)", backgroundSize: "48px 48px" }} />
        <div className="relative mx-auto max-w-6xl">
          <div className="max-w-3xl pt-16">
            <h1 className="text-5xl font-black leading-tight md:text-7xl">Blockchain-Powered Gene IP Protection</h1>
            <p className="mt-6 text-xl text-[#d1d5db]">Register, protect, and license your CRISPR edits instantly. Immutable. Decentralized. Yours.</p>
            <div className="mt-8 flex flex-wrap gap-4">
              <button onClick={() => connectWallet(true)} className="rounded-lg bg-[#00ff88] px-6 py-3 font-bold text-black transition hover:scale-[1.02]">{isConnecting ? "Connecting..." : "Connect Wallet"}</button>
              <Link to="/explore" className="rounded-lg border border-white/30 px-6 py-3 font-bold text-white transition hover:scale-[1.02]">Explore Gene Edits</Link>
            </div>
            <div className="mt-12 grid gap-4 sm:grid-cols-3"><div>{count} Gene Edits Registered</div><div>100% On-Chain</div><div>Sepolia Testnet</div></div>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="text-3xl font-black">How It Works</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-5">{["Upload .fasta / .gbk / .json file", "AES-256 Encryption", "Store on IPFS", "Admin Review & Approval", "NFT Minted, License & Protect"].map((s, i) => <div key={s} className="rounded-xl border border-[#1e1e2e] bg-[#12121a] p-5"><div className="mb-3 text-2xl font-black text-[#00ff88]">{i + 1}</div>{s}</div>)}</div>
      </section>
      <section className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="text-3xl font-black">Features</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">{["AES-256 Encryption", "ERC-721 NFT Ownership", "Admin-Verified Registry", "K-mer Similarity Detection", "Smart Contract Licensing", "Decentralized IPFS Storage"].map((f) => <div key={f} className="rounded-xl border border-[#1e1e2e] bg-[#12121a] p-5 font-semibold">{f}</div>)}</div>
      </section>
      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="mb-6 flex items-center justify-between"><h2 className="text-3xl font-black">Recent Gene Edits</h2><Link to="/explore" className="text-[#00ff88]">View All</Link></div>
        {recent.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{recent.map((e) => <NFTCard key={e._id} {...e} />)}</div> : <div className="rounded-xl border border-[#1e1e2e] bg-[#12121a] p-10 text-center text-[#9ca3af]">Approved edits will appear here.</div>}
      </section>
      <section className="mx-auto max-w-6xl px-6 py-16"><div className="rounded-xl border border-[#00ff88]/30 bg-[#00ff88]/10 p-8 text-center"><h2 className="text-3xl font-black">Start protecting your research today</h2><button onClick={() => connectWallet(true)} className="mt-5 rounded-lg bg-[#00ff88] px-6 py-3 font-bold text-black">Connect Wallet</button></div></section>
      <footer className="border-t border-[#1e1e2e] px-6 py-8 text-center text-sm text-[#9ca3af]">GeneChain | Explore | Provenance | Built on Ethereum Sepolia<br />FYP - COMSATS University Islamabad, Abbottabad Campus 2026<br />Team: Hizbullah Khan | Hajira Shahid | Naseeba Bukhsh | Supervisor: Ahsan Khan</footer>
    </div>
  );
}
