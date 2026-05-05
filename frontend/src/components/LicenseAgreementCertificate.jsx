import QRCodeBlock from "./QRCodeBlock.jsx";
import { HashDisplay } from "./ui.jsx";

export function licenseCertificateText(payload) {
  const a = payload?.agreement || {};
  const g = payload?.geneEdit || {};
  return [
    "GeneChain License Agreement",
    `Agreement ID: ${a.agreementId}`,
    `Gene edit title: ${g.title || "N/A"}`,
    `Token ID: ${a.tokenId}`,
    `Licensor: ${a.ownerAddress}`,
    `Licensee: ${a.requesterAddress}`,
    `Purpose: ${a.purpose}`,
    `Intended use: ${a.intendedUse || "N/A"}`,
    `Duration: ${a.duration || "N/A"}`,
    `Status: ${a.status}`,
    `Verification status: ${a.verificationStatus}`,
    `Verification hash: ${a.verificationHash}`,
    `Transaction hash: ${a.txHash || "N/A"}`,
    `Issued date: ${a.issuedAt ? new Date(a.issuedAt).toLocaleString() : "N/A"}`,
  ].join("\n");
}

export default function LicenseAgreementCertificate({ payload }) {
  const a = payload?.agreement || {};
  const g = payload?.geneEdit || {};
  const link = a.verificationLink || `${window.location.origin}/licenses/verify/${a.agreementId || ""}`;
  return (
    <section className="surface gradient-border p-6">
      <div className="flex flex-col justify-between gap-5 sm:flex-row">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.28em] text-[#00ff88]">GeneChain License Agreement</p>
          <h2 className="mt-3 text-3xl font-black text-white">{a.agreementId}</h2>
          <p className="mt-2 text-slate-400">{g.title || "Licensed Gene Edit"} | Token #{a.tokenId}</p>
        </div>
        <QRCodeBlock value={link} />
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"><p className="text-xs text-slate-500">Purpose</p><p className="mt-1 font-bold text-white">{a.purpose}</p></div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"><p className="text-xs text-slate-500">Duration</p><p className="mt-1 font-bold text-white">{a.duration || "N/A"}</p></div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"><p className="text-xs text-slate-500">Rights</p><p className="mt-1 font-bold text-white">{a.commercialUseAllowed ? "Commercial allowed" : "Non-commercial"}; {a.derivativeUseAllowed ? "derivatives allowed" : "no derivatives"}</p></div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"><p className="text-xs text-slate-500">Issued</p><p className="mt-1 font-bold text-white">{a.issuedAt ? new Date(a.issuedAt).toLocaleString() : "N/A"}</p></div>
      </div>
      <div className="mt-5 grid gap-3 md:grid-cols-2">
        <HashDisplay label="Licensor" value={a.ownerAddress} />
        <HashDisplay label="Licensee" value={a.requesterAddress} />
        <HashDisplay label="Verification hash" value={a.verificationHash} />
        <HashDisplay label="On-chain transaction" value={a.txHash} />
      </div>
    </section>
  );
}
