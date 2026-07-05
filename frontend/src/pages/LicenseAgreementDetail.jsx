import { Link, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import LicenseAgreementCertificate, { licenseCertificateText } from "../components/LicenseAgreementCertificate.jsx";
import LicenseVerificationPanel from "../components/LicenseVerificationPanel.jsx";
import ProfileMiniCard from "../components/ProfileMiniCard.jsx";
import { EmptyState, PageHeader } from "../components/ui.jsx";

const API = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");

export default function LicenseAgreementDetail() {
  const { agreementId } = useParams();
  const [payload, setPayload] = useState(null);
  const [verification, setVerification] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      fetch(`${API}/api/licenses/agreement/${agreementId}`).then((r) => r.json().then((d) => ({ ok: r.ok, d }))),
      fetch(`${API}/api/licenses/verify/${agreementId}`).then((r) => r.json()),
    ])
      .then(([agreementRes, verifyRes]) => {
        if (!agreementRes.ok) throw new Error(agreementRes.d.error || "Agreement not found.");
        setPayload(agreementRes.d);
        setVerification(verifyRes.verification);
      })
      .catch((err) => setError(err.message));
  }, [agreementId]);

  function download() {
    fetch(`${API}/api/licenses/${agreementId}/certificate-downloaded`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ actor: "agreement_detail" }) }).catch(() => {});
    const blob = new Blob([licenseCertificateText(payload)], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${agreementId}.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 p-6">
      <PageHeader eyebrow="License certificate" title="License Agreement Detail" description="Official GeneChain license certificate issued after owner approval." />
      {error ? <EmptyState title="Agreement unavailable" description={error} /> : payload ? <>
        <div className="grid gap-5 md:grid-cols-2">
          <section className="surface p-5"><p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">Licensor</p><ProfileMiniCard profile={payload.owner} to={`/researchers/${payload.owner?.walletAddress}`} /></section>
          <section className="surface p-5"><p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">Licensee</p><ProfileMiniCard profile={payload.requester} to={`/researchers/${payload.requester?.walletAddress}`} /></section>
        </div>
        <LicenseAgreementCertificate payload={payload} />
        <LicenseVerificationPanel verification={verification} />
        <div className="flex flex-wrap gap-3">
          <button onClick={download} className="premium-button">Download License Certificate</button>
          <Link className="ghost-button" to={`/licenses/verify/${agreementId}`}>Verify License</Link>
          <Link className="ghost-button" to={`/licenses/${agreementId}/access`}>Access Gene File</Link>
          {payload.agreement?.txHash && <a className="ghost-button" target="_blank" rel="noreferrer" href={`https://sepolia.etherscan.io/tx/${payload.agreement.txHash}`}>View on Etherscan</a>}
        </div>
      </> : <div className="skeleton h-96" />}
    </div>
  );
}
