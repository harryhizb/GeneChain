import { Link, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import LicenseAgreementCertificate, { licenseCertificateText } from "../components/LicenseAgreementCertificate.jsx";
import LicenseVerificationPanel from "../components/LicenseVerificationPanel.jsx";
import { EmptyState, PageHeader } from "../components/ui.jsx";

const API = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");

export default function LicenseVerify() {
  const { agreementId } = useParams();
  const [payload, setPayload] = useState(null);
  const [error, setError] = useState("");
  const [verifying, setVerifying] = useState(false);

  async function load(mark = false) {
    setVerifying(mark);
    try {
      const res = await fetch(`${API}/api/licenses/verify/${agreementId}`, { method: mark ? "PATCH" : "GET", headers: { "Content-Type": "application/json" }, body: mark ? JSON.stringify({ actor: "public_verify_page" }) : undefined });
      const data = await res.json();
      if (!res.ok && res.status !== 409) throw new Error(data.error || "Verification failed.");
      setPayload(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setVerifying(false);
    }
  }

  useEffect(() => { load(false); }, [agreementId]);

  function download() {
    fetch(`${API}/api/licenses/${agreementId}/certificate-downloaded`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ actor: "license_verify_page" }) }).catch(() => {});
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
      <PageHeader eyebrow="License verification" title="Verify GeneChain License" description="Validate approved license agreement integrity before gene file access." />
      {error ? <EmptyState title="License unavailable" description={error} /> : payload ? <>
        <LicenseVerificationPanel verification={payload.verification} />
        <LicenseAgreementCertificate payload={payload} />
        <div className="flex flex-wrap gap-3">
          <button onClick={() => navigator.clipboard.writeText(window.location.href)} className="ghost-button">Copy Verification Link</button>
          <button onClick={download} className="premium-button">Download License Certificate</button>
          <Link className="ghost-button" to={`/verify/token/${payload.agreement?.tokenId}`}>View Original Gene Edit</Link>
          {payload.agreement?.txHash && <a className="ghost-button" target="_blank" rel="noreferrer" href={`https://sepolia.etherscan.io/tx/${payload.agreement.txHash}`}>View on Etherscan</a>}
          <button disabled={verifying || payload.agreement?.verificationStatus === "verified"} onClick={() => load(true)} className="premium-button">{payload.agreement?.verificationStatus === "verified" ? "Already Verified" : verifying ? "Verifying..." : "Mark License Verified"}</button>
          {payload.agreement?.verificationStatus === "verified" && <Link className="premium-button" to={`/licenses/${agreementId}/access`}>Access Licensed Gene File</Link>}
        </div>
      </> : <div className="skeleton h-96" />}
    </div>
  );
}
