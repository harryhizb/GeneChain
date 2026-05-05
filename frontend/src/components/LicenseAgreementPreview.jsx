import LicenseTermsBadge from "./LicenseTermsBadge.jsx";

export function buildAgreementText({ edit = {}, form = {}, requesterWallet = "" }) {
  return [
    "GeneChain Prototype License Agreement",
    `Licensor wallet: ${edit.authorWallet || edit.ownerWallet || "Not available"}`,
    `Licensee wallet: ${requesterWallet || "Connected wallet"}`,
    `Gene edit title: ${edit.title || "Untitled"}`,
    `Token ID: ${edit.tokenId || "Not minted"}`,
    `Certificate ID: ${edit.certificateId || "Pending"}`,
    `Purpose: ${form.purpose || "Not specified"}`,
    `Intended use: ${form.intendedUse}`,
    `Duration: ${form.duration}`,
    `Rights granted: ${form.derivativeUseAllowed ? "derivative use" : "no derivative use"}, ${form.commercialUseAllowed ? "commercial use" : "non-commercial use"}.`,
    `Restrictions: ${form.redistributionAllowed ? "redistribution permitted" : "redistribution prohibited"}; ${form.attributionRequired ? "attribution required" : "attribution not required"}.`,
    `Payment terms: ${form.paymentType}${form.fixedFee ? ` ${form.fixedFee}` : ""}${form.royaltyPercent ? ` ${form.royaltyPercent}%` : ""}${form.customTerms ? ` ${form.customTerms}` : ""}`,
    `Status: Requested`,
  ].join("\n");
}

export default function LicenseAgreementPreview({ edit = {}, form = {}, requesterWallet = "" }) {
  return (
    <div className="surface-card p-5">
      <div className="flex flex-wrap items-center gap-2">
        <LicenseTermsBadge enabled={form.attributionRequired}>Attribution {form.attributionRequired ? "Required" : "Waived"}</LicenseTermsBadge>
        <LicenseTermsBadge enabled={form.commercialUseAllowed}>Commercial {form.commercialUseAllowed ? "Allowed" : "Blocked"}</LicenseTermsBadge>
        <LicenseTermsBadge enabled={form.redistributionAllowed}>Redistribution {form.redistributionAllowed ? "Allowed" : "Blocked"}</LicenseTermsBadge>
        <LicenseTermsBadge enabled={form.derivativeUseAllowed}>Derivative {form.derivativeUseAllowed ? "Allowed" : "Blocked"}</LicenseTermsBadge>
      </div>
      <pre className="mt-4 max-h-80 overflow-auto whitespace-pre-wrap rounded-2xl border border-white/10 bg-black/25 p-4 text-sm leading-6 text-slate-200">{buildAgreementText({ edit, form, requesterWallet })}</pre>
    </div>
  );
}
