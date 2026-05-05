import { Link } from "react-router-dom";
import StatusBadge from "./StatusBadge.jsx";
import QRCodeBlock from "./QRCodeBlock.jsx";
import { HashDisplay } from "./ui.jsx";
import { getIPFSUrl } from "../utils/ipfs.js";

const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS || "";

function text(payload) {
  const c = payload?.certificate || {};
  const g = payload?.geneEdit || {};
  return [
    "GeneChain Certificate of Registration",
    `Certificate ID: ${payload?.certificateId || "Not available"}`,
    `Title: ${g.title || c.title || "Untitled"}`,
    `Organism: ${g.organism || "Not available"}`,
    `Target loci: ${g.targetLoci || "Not available"}`,
    `Owner: ${c.ownerWallet || g.authorWallet || "Not available"}`,
    `Token ID: ${c.tokenId || g.tokenId || "Not available"}`,
    `Contract: ${c.contractAddress || g.contractAddress || CONTRACT_ADDRESS || "Not available"}`,
    `Network: Sepolia`,
    `Transaction: ${c.transactionHash || g.transactionHash || "Not available"}`,
    `Sequence hash: ${g.sequenceHash || "Not available"}`,
    `IPFS CID: ${g.ipfsCID || "Not available"}`,
    `License: ${c.licenseType || g.licenseType || "Not available"}`,
    `Status: ${c.status || "Not available"}`,
  ].join("\n");
}

export default function CertificateCard({ payload }) {
  const c = payload?.certificate || {};
  const g = payload?.geneEdit || {};
  const researcher = payload?.owner;
  const certificateId = payload?.certificateId || c.certificateNumber || c._id;
  const verifyUrl = `${window.location.origin}/verify/${certificateId || ""}`;
  const tokenId = c.tokenId || g.tokenId;
  const txHash = c.transactionHash || g.transactionHash;
  const contract = c.contractAddress || g.contractAddress || CONTRACT_ADDRESS;
  const ipfsCID = g.ipfsCID || g.metadataCID;

  function download() {
    const blob = new Blob([text(payload)], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${certificateId || "genechain-certificate"}.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="surface gradient-border p-6 print:bg-white print:text-black">
      <div className="flex flex-col justify-between gap-5 sm:flex-row">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.28em] text-[#00ff88]">GeneChain Certificate</p>
          <h2 className="mt-3 text-3xl font-black text-white print:text-black">{g.title || c.title || "Untitled Gene Edit"}</h2>
          <div className="mt-3 flex flex-wrap gap-2"><StatusBadge status={c.status || "draft"} /><span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-bold text-slate-200">Sepolia</span></div>
        </div>
        <QRCodeBlock value={verifyUrl} />
      </div>

      <div className="mt-7 grid gap-4 md:grid-cols-2">
        {[
          ["Certificate ID", certificateId],
          ["Organism", g.organism],
          ["Target loci", g.targetLoci],
          ["License type", c.licenseType || g.licenseType],
          ["Admin status", c.status],
          ["Verified date", c.verifiedAt ? new Date(c.verifiedAt).toLocaleString() : "Not available"],
          ["Institution", researcher?.institution || "Not available"],
          ["Researcher", researcher?.displayName || researcher?.walletAddress || "Not available"],
        ].map(([label, value]) => <div key={label} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 break-words font-bold text-slate-50 print:text-black">{value || "Not available"}</p></div>)}
      </div>

      <div className="mt-5 grid gap-3 lg:grid-cols-2">
        <HashDisplay label="Owner wallet" value={c.ownerWallet || g.authorWallet} />
        <HashDisplay label="Token ID" value={tokenId ? String(tokenId) : ""} />
        <HashDisplay label="Contract address" value={contract} />
        <HashDisplay label="Transaction hash" value={txHash} />
        <HashDisplay label="Sequence hash" value={g.sequenceHash} />
        <HashDisplay label="IPFS CID / Metadata URI" value={ipfsCID} />
      </div>

      {(c.verificationNote || g.flagReason || g.adminReviewNote) && <div className="mt-5 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-100">{c.verificationNote || g.flagReason || g.adminReviewNote}</div>}

      <div className="mt-6 flex flex-wrap gap-3">
        {researcher?.walletAddress && <Link to={`/researchers/${researcher.walletAddress}`} className="ghost-button">Researcher Profile</Link>}
        {g._id && <Link to={`/similarity/report/${g._id}`} className="ghost-button">Similarity Report</Link>}
        <button onClick={() => navigator.clipboard.writeText(verifyUrl)} className="ghost-button">Copy Verification Link</button>
        <button onClick={download} className="premium-button">Download Certificate</button>
        <button onClick={() => window.print()} className="ghost-button">Print Certificate</button>
        {txHash && <a href={`https://sepolia.etherscan.io/tx/${txHash}`} target="_blank" rel="noreferrer" className="ghost-button">View on Etherscan</a>}
        {ipfsCID && <a href={getIPFSUrl(ipfsCID)} target="_blank" rel="noreferrer" className="ghost-button">View IPFS</a>}
      </div>
    </section>
  );
}
