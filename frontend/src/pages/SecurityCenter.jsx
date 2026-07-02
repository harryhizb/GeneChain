import { Database, FileKey, Fingerprint, Lock, ScrollText, ShieldCheck, Wallet, Workflow } from "lucide-react";
import { PageHeader } from "../components/ui.jsx";

const controls = [
  [Lock, "AES encryption", "Sequence payloads are encrypted before decentralized storage."],
  [Fingerprint, "Hash-only blockchain proof", "Only the normalized SHA-256 digest is stored on-chain."],
  [Database, "Encrypted IPFS payload", "IPFS receives ciphertext; public pages never expose raw sequences."],
  [Wallet, "Wallet ownership", "NFT ownership links each registration to a MetaMask or embedded DID wallet."],
  [Workflow, "Duplicate prevention", "MongoDB and the smart contract are checked before upload or minting."],
  [FileKey, "JWT sessions", "Protected APIs require signed, expiring authentication tokens."],
  [ScrollText, "Audit history", "Identity, registration, certificate, licensing, and integrity events are recorded."],
  [ShieldCheck, "Public safe verification", "Certificates expose proofs and safe metadata without raw sequence content."],
];

export default function SecurityCenter() {
  return <div className="mx-auto max-w-7xl space-y-8 p-6"><PageHeader eyebrow="Security & privacy" title="How GeneChain Protects Research Data" description="A transparent view of the prototype security controls spanning browser, API, IPFS, MongoDB, and Sepolia." /><div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">{controls.map(([Icon, title, body]) => <section key={title} className="surface p-5"><div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#00ff88]/25 bg-[#00ff88]/10 text-[#00ff88]"><Icon size={21} /></div><h2 className="mt-4 font-black text-white">{title}</h2><p className="mt-2 text-sm leading-6 text-slate-400">{body}</p></section>)}</div><section className="rounded-3xl border border-amber-400/25 bg-amber-400/10 p-6 text-sm leading-7 text-amber-100"><strong>Academic use only.</strong> GeneChain is an academic prototype for demonstrating blockchain-based proof-of-registration, encrypted decentralized storage, and licensing workflow concepts for synthetic or non-sensitive gene edit data. It is not a legal patent registration system, not a clinical genomic platform, and must not be used for real sensitive human genetic data.</section></div>;
}
