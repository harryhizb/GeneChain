import { Link } from "react-router-dom";
import StatusBadge from "./StatusBadge.jsx";
import QRCodeBlock from "./QRCodeBlock.jsx";
import { HashDisplay } from "./ui.jsx";
import { getIPFSUrl } from "../utils/ipfs.js";
import { jsPDF } from "jspdf";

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
    `DID: ${g.ownerDid || payload?.owner?.did || "Not available"}`,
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
    const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    pdf.setDrawColor(20, 160, 110); pdf.setLineWidth(1.2); pdf.rect(10, 10, 277, 190);
    pdf.setTextColor(15, 55, 45); pdf.setFont("helvetica", "bold"); pdf.setFontSize(24); pdf.text("GeneChain", 20, 28);
    pdf.setFontSize(18); pdf.text("Gene Edit Registration Certificate", 20, 42);
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(10); pdf.setTextColor(70, 85, 80); pdf.text("Blockchain-based proof of registration · Sepolia Testnet", 20, 50);
    const rows = [["Certificate ID", certificateId], ["Gene edit", g.title || c.title], ["Researcher", researcher?.displayName], ["Owner wallet", c.ownerWallet || g.authorWallet], ["Demo DID", g.ownerDid || researcher?.did], ["Token ID", String(tokenId || "")], ["Sequence hash", g.sequenceHash], ["IPFS CID", ipfsCID], ["Transaction hash", txHash], ["Registration timestamp", c.verifiedAt ? new Date(c.verifiedAt).toLocaleString() : ""], ["License type", c.licenseType || g.licenseType], ["Verification URL", verifyUrl]];
    let y = 64;
    rows.forEach(([label, value]) => { pdf.setFont("helvetica", "bold"); pdf.setTextColor(20, 90, 70); pdf.text(`${label}:`, 20, y); pdf.setFont("helvetica", "normal"); pdf.setTextColor(35, 45, 42); pdf.text(String(value || "Not available").slice(0, 110), 62, y); y += 9; });
    pdf.setFillColor(225, 248, 238); pdf.roundedRect(196, 24, 72, 18, 3, 3, "F"); pdf.setTextColor(20, 130, 90); pdf.setFont("helvetica", "bold"); pdf.text("VERIFIED REGISTRATION", 203, 35);
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(8); pdf.setTextColor(90, 90, 90); pdf.text("Academic prototype only. Not a legal patent certificate, clinical genomic record, or authorization for sensitive human genetic data.", 20, 188);
    pdf.save(`${certificateId || "genechain-certificate"}.pdf`);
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
          ["Registration status", c.status],
          ["Registration date", c.verifiedAt ? new Date(c.verifiedAt).toLocaleString() : "Not available"],
          ["Institution", researcher?.institution || "Not available"],
          ["Researcher", researcher?.displayName || researcher?.walletAddress || "Not available"],
          ["Demo DID", g.ownerDid || researcher?.did],
          ["Wallet type", researcher?.walletType === "embedded" ? "Embedded DID Wallet" : "MetaMask"],
          ["Auth method", researcher?.authProvider === "google" ? "Google" : "MetaMask"],
        ].map(([label, value]) => <div key={label} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 break-words font-bold text-slate-50 print:text-black">{value || "Not available"}</p></div>)}
      </div>
      <p className="mt-5 rounded-2xl border border-amber-400/20 bg-amber-400/10 p-4 text-xs leading-5 text-amber-100">This DID is an academic prototype identity, not a government-issued or legally verified identity. No raw gene sequence or private wallet credential is displayed.</p>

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
