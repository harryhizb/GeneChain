import { useMemo, useState } from "react";
import LicenseAgreementPreview, { buildAgreementText } from "./LicenseAgreementPreview.jsx";

const USES = ["Research", "Commercial", "Educational", "Clinical prototype", "Other"];
const DURATIONS = ["30 days", "6 months", "1 year", "Perpetual prototype license"];
const PAYMENTS = ["Free", "Fixed fee", "Royalty percentage", "Custom terms"];

export default function LicenseAgreementBuilder({ edit = {}, requesterWallet = "", onSubmit, loading }) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    purpose: "",
    intendedUse: "Research",
    duration: "1 year",
    attributionRequired: true,
    commercialUseAllowed: false,
    redistributionAllowed: false,
    derivativeUseAllowed: false,
    organization: "",
    notes: "",
    paymentType: "Free",
    fixedFee: "",
    royaltyPercent: "",
    customTerms: "",
  });
  const agreementText = useMemo(() => buildAgreementText({ edit, form, requesterWallet }), [edit, form, requesterWallet]);
  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const steps = ["Purpose", "Rights", "Terms", "Preview & Submit"];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-4 gap-2">{steps.map((label, i) => <button key={label} onClick={() => setStep(i + 1)} className={`rounded-xl border px-2 py-2 text-xs font-bold ${step === i + 1 ? "border-[#00ff88]/40 bg-[#00ff88]/10 text-[#00ff88]" : "border-white/10 bg-white/[0.03] text-slate-300"}`}>{i + 1}. {label}</button>)}</div>
      {step === 1 && <div className="grid gap-3"><textarea className="premium-input min-h-28" placeholder="License purpose" value={form.purpose} onChange={(e) => set("purpose", e.target.value)} /><select className="premium-input" value={form.intendedUse} onChange={(e) => set("intendedUse", e.target.value)}>{USES.map((x) => <option key={x}>{x}</option>)}</select><input className="premium-input" placeholder="Research institution / organization" value={form.organization} onChange={(e) => set("organization", e.target.value)} /></div>}
      {step === 2 && <div className="grid gap-3 sm:grid-cols-2">{[["attributionRequired", "Attribution required"], ["commercialUseAllowed", "Commercial use allowed"], ["redistributionAllowed", "Redistribution allowed"], ["derivativeUseAllowed", "Modification/derivative use allowed"]].map(([key, label]) => <label key={key} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm font-bold text-white"><input type="checkbox" className="mr-3" checked={Boolean(form[key])} onChange={(e) => set(key, e.target.checked)} />{label}</label>)}</div>}
      {step === 3 && <div className="grid gap-3"><select className="premium-input" value={form.duration} onChange={(e) => set("duration", e.target.value)}>{DURATIONS.map((x) => <option key={x}>{x}</option>)}</select><select className="premium-input" value={form.paymentType} onChange={(e) => set("paymentType", e.target.value)}>{PAYMENTS.map((x) => <option key={x}>{x}</option>)}</select>{form.paymentType === "Fixed fee" && <input className="premium-input" placeholder="Fixed fee" value={form.fixedFee} onChange={(e) => set("fixedFee", e.target.value)} />}{form.paymentType === "Royalty percentage" && <input className="premium-input" type="number" placeholder="Royalty percentage" value={form.royaltyPercent} onChange={(e) => set("royaltyPercent", e.target.value)} />}{form.paymentType === "Custom terms" && <textarea className="premium-input" placeholder="Custom terms" value={form.customTerms} onChange={(e) => set("customTerms", e.target.value)} />}<textarea className="premium-input min-h-24" placeholder="Notes to owner" value={form.notes} onChange={(e) => set("notes", e.target.value)} /></div>}
      {step === 4 && <LicenseAgreementPreview edit={edit} form={form} requesterWallet={requesterWallet} />}
      <div className="flex justify-between gap-3"><button className="ghost-button px-4 py-2 text-sm" onClick={() => setStep(Math.max(1, step - 1))}>Back</button>{step < 4 ? <button className="premium-button px-4 py-2 text-sm" onClick={() => setStep(step + 1)}>Continue</button> : <button disabled={loading || !form.purpose.trim()} className="premium-button px-4 py-2 text-sm" onClick={() => onSubmit?.({ ...form, agreementText })}>{loading ? "Submitting..." : "Submit Agreement Request"}</button>}</div>
    </div>
  );
}
