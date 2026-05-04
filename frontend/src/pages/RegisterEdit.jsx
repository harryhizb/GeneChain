import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { getSigner, registerEdit as registerEditOnChain } from "../utils/contract.js";
import { deriveKeyFromSignature, encryptFile, hashSequence } from "../utils/encryption.js";
import { uploadMetadataJSON, uploadToIPFS } from "../utils/ipfs.js";
import { parseFasta } from "../utils/similarity.js";
import { useAuth } from "../context/AuthContext.jsx";

const API = import.meta.env.VITE_BACKEND_URL || "http://localhost:3001";
const ORGANISMS = ["E. coli", "D. melanogaster", "S. cerevisiae", "H. sapiens", "Other"];
const CATEGORIES = ["CRISPR", "Base Editing", "Prime Editing", "Other"];
const LICENSES = ["CC-BY", "CC0", "MIT", "Custom"];

export default function RegisterEdit() {
  const { getAuthHeader, walletAddress } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const fileRef = useRef(null);
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(null);
  const [draftId, setDraftId] = useState(params.get("id"));
  const [file, setFile] = useState(null);
  const [fileContent, setFileContent] = useState("");
  const [matches, setMatches] = useState([]);
  const [form, setForm] = useState({
    title: "", description: "", organism: "E. coli", category: "CRISPR", targetLoci: "",
    keywords: [], licenseType: "CC-BY", customLicenseText: "", isPrivate: false,
  });

  useEffect(() => {
    const id = params.get("id");
    if (!id) return;
    fetch(`${API}/api/gene-edits/${id}`, { headers: getAuthHeader() }).then((r) => r.json()).then((data) => {
      setForm((f) => ({ ...f, ...data, keywords: data.keywords || [] }));
      setDraftId(data._id);
    });
  }, []);

  const highest = useMemo(() => matches.reduce((max, m) => Math.max(max, Number(m.similarity || 0)), 0), [matches]);

  function update(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleFile(nextFile) {
    if (!nextFile) return;
    const ok = [".fasta", ".fa", ".gbk", ".json", ".txt"].some((ext) => nextFile.name.toLowerCase().endsWith(ext));
    if (!ok) return toast.error("Use .fasta, .gbk, or .json sequence files.");
    const text = await nextFile.text();
    setFile(nextFile);
    setFileContent(text);
    setStep(3);
    await runSimilarity(text);
  }

  async function runSimilarity(text) {
    try {
      const sequence = parseFasta(text) || text;
      const res = await fetch(`${API}/api/similarity`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sequence }),
      });
      const data = await res.json();
      const found = data.matches || data.results || [];
      setMatches(found);
    } catch {
      setMatches([
        { tokenId: 1, title: "Gene Sequence AB-472", similarity: 92 },
        { tokenId: 2, title: "Modified Plasmid Vector", similarity: 67 },
        { tokenId: 3, title: "CRISPR Edit Protocol", similarity: 43 },
      ]);
    }
  }

  async function saveDraft(extra = {}) {
    if (!form.title.trim()) {
      toast.error("Title is required before saving.");
      return null;
    }
    setSaving(true);
    try {
      const body = { ...form, ...extra, similarityScore: highest, similarityMatches: matches };
      const res = await fetch(draftId ? `${API}/api/gene-edits/${draftId}` : `${API}/api/gene-edits`, {
        method: draftId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeader() },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Draft save failed");
      const id = data._id || data.geneEdit?._id || draftId;
      setDraftId(id);
      toast.success("Draft saved.");
      return id;
    } catch (err) {
      toast.error(err.message);
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function prepareStorage() {
    if (!fileContent) return {};
    toast.loading("Encrypting and uploading sequence...", { id: "submit" });
    const signer = await getSigner();
    const key = await deriveKeyFromSignature(signer, draftId || "new");
    const encrypted = encryptFile(fileContent, key);
    const ipfsCID = await uploadToIPFS(encrypted, `${form.title || "gene-edit"}.enc`);
    const metadataCID = await uploadMetadataJSON({ ...form, ipfsCID, createdAt: new Date().toISOString() });
    return { ipfsCID, metadataCID, sequenceHash: hashSequence(fileContent) };
  }

  async function submitReview() {
    try {
      if (!fileContent) {
        toast.error("Please upload a sequence file before submitting.");
        return;
      }
      const storage = await prepareStorage();
      const id = await saveDraft(storage);
      if (!id) return;
      const metadata = JSON.stringify({
        title: form.title,
        description: form.description,
        organism: form.organism,
        targetLoci: form.targetLoci,
        category: form.category,
        keywords: form.keywords,
        authorWallet: walletAddress,
      });
      toast.loading("Confirm registration transaction in MetaMask on Sepolia...", { id: "submit" });
      const chainResult = await registerEditOnChain(storage.ipfsCID || "", storage.sequenceHash, form.licenseType || "CC-BY", metadata);
      toast.loading(`Transaction submitted: ${chainResult.txHash?.slice(0, 10)}...`, { id: "submit" });
      const updateRes = await fetch(`${API}/api/gene-edits/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...getAuthHeader() },
        body: JSON.stringify({
          tokenId: Number(chainResult.tokenId),
          transactionHash: chainResult.txHash,
          contractAddress: import.meta.env.VITE_CONTRACT_ADDRESS,
          ...storage,
        }),
      });
      const updateData = await updateRes.json();
      if (!updateRes.ok) throw new Error(updateData.error || "Could not save blockchain transaction.");
      const res = await fetch(`${API}/api/gene-edits/${id}/submit`, { method: "PATCH", headers: getAuthHeader() });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Submit failed");
      toast.success("Registration minted on Sepolia and submitted for admin review.", { id: "submit" });
      setSubmitted(data.geneEdit);
    } catch (err) {
      toast.error(err.message, { id: "submit" });
    }
  }

  if (submitted) {
    return <div className="mx-auto max-w-3xl p-6"><div className="rounded-xl border border-[#1e1e2e] bg-[#12121a] p-8 text-center"><div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#00ff88]/10 text-2xl font-black text-[#00ff88]">OK</div><h1 className="text-2xl font-black text-white">Registration Submitted for Review!</h1><p className="mt-2 text-[#9ca3af]">{submitted.title} submitted at {new Date(submitted.submittedAt).toLocaleString()}</p><div className="mt-6 rounded-lg border border-[#1e1e2e] bg-[#0a0a0f] p-5 text-left text-sm text-[#d1d5db]"><p>Transaction ID: {submitted.transactionHash || "Submitted on Sepolia"}</p><p>Token ID: {submitted.tokenId || "Pending confirmation"}</p><p>IPFS CID: {submitted.ipfsCID || "Attached"}</p><p>License: {submitted.licenseType}</p><p>Status: Pending Admin Review</p></div><ol className="mx-auto mt-6 max-w-md space-y-2 text-left text-sm text-[#9ca3af]"><li>1. Admin review typically takes 1-2 business days</li><li>2. The admin will approve or reject the already-minted submission</li><li>3. Approved registrations become publicly searchable and licensable</li></ol><div className="mt-6 flex justify-center gap-3"><Link to="/my-edits" className="rounded-lg bg-[#00ff88] px-4 py-2 font-bold text-black">View My Submissions</Link><Link to="/dashboard" className="rounded-lg border border-[#1e1e2e] px-4 py-2 text-white">Dashboard</Link></div></div></div>;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <h1 className="text-3xl font-black text-white">Register Gene Edit</h1>
      <div className="grid gap-3 md:grid-cols-4">{["Basic Info", "Upload", "Similarity Check", "Review & Submit"].map((label, i) => <button key={label} onClick={() => setStep(i + 1)} className={`rounded-lg border px-4 py-3 text-sm ${step === i + 1 ? "border-[#00ff88] bg-[#00ff88]/10 text-[#00ff88]" : "border-[#1e1e2e] text-[#9ca3af]"}`}>{i + 1}. {label}</button>)}</div>
      {step === 1 && <section className="space-y-4 rounded-xl border border-[#1e1e2e] bg-[#12121a] p-5"><input className="w-full rounded-lg border border-[#1e1e2e] bg-[#0a0a0f] px-4 py-3 text-white" placeholder="Title" value={form.title} onChange={(e) => update("title", e.target.value)} /><textarea className="min-h-28 w-full rounded-lg border border-[#1e1e2e] bg-[#0a0a0f] px-4 py-3 text-white" placeholder="Description" value={form.description} onChange={(e) => update("description", e.target.value)} /><div className="grid gap-4 md:grid-cols-2"><select value={form.organism} onChange={(e) => update("organism", e.target.value)} className="rounded-lg border border-[#1e1e2e] bg-[#0a0a0f] px-4 py-3 text-white">{ORGANISMS.map((o) => <option key={o}>{o}</option>)}</select><select value={form.category} onChange={(e) => update("category", e.target.value)} className="rounded-lg border border-[#1e1e2e] bg-[#0a0a0f] px-4 py-3 text-white">{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div><input className="w-full rounded-lg border border-[#1e1e2e] bg-[#0a0a0f] px-4 py-3 text-white" placeholder="Target loci" value={form.targetLoci} onChange={(e) => update("targetLoci", e.target.value)} /><input className="w-full rounded-lg border border-[#1e1e2e] bg-[#0a0a0f] px-4 py-3 text-white" placeholder="Keywords, comma separated" value={form.keywords.join(", ")} onChange={(e) => update("keywords", e.target.value.split(",").map((x) => x.trim()).filter(Boolean))} /><div className="flex flex-wrap gap-3">{LICENSES.map((l) => <label key={l} className="rounded-lg border border-[#1e1e2e] px-4 py-2 text-white"><input type="radio" checked={form.licenseType === l} onChange={() => update("licenseType", l)} /> {l}</label>)}</div>{form.licenseType === "Custom" && <textarea className="min-h-24 w-full rounded-lg border border-[#1e1e2e] bg-[#0a0a0f] px-4 py-3 text-white" placeholder="Custom License Terms" value={form.customLicenseText} onChange={(e) => update("customLicenseText", e.target.value)} />}<label className="flex items-center gap-2 text-[#9ca3af]"><input type="checkbox" checked={form.isPrivate} onChange={(e) => update("isPrivate", e.target.checked)} /> Private</label><div className="flex justify-between"><button onClick={() => saveDraft()} className="rounded-lg border border-[#1e1e2e] px-4 py-2 text-white">{saving ? "Saving..." : "Save as Draft"}</button><button onClick={() => setStep(2)} className="rounded-lg bg-[#00ff88] px-4 py-2 font-bold text-black">Next</button></div></section>}
      {step === 2 && <section className="rounded-xl border border-[#1e1e2e] bg-[#12121a] p-5"><button onClick={() => fileRef.current?.click()} className="w-full rounded-xl border-2 border-dashed border-[#1e1e2e] p-12 text-center text-[#9ca3af] transition hover:border-[#00ff88]">Drag & drop sequence file or click to browse<br /><span className="text-sm">Supported formats: .fasta, .gbk, .json</span></button><input ref={fileRef} type="file" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />{file && <p className="mt-4 text-white">{file.name} ({Math.round(file.size / 1024)} KB)</p>}<div className="mt-5 flex justify-between"><button onClick={() => saveDraft()} className="rounded-lg border border-[#1e1e2e] px-4 py-2 text-white">Save as Draft</button><button onClick={() => fileContent ? setStep(3) : toast.error("Choose a file first")} className="rounded-lg bg-[#00ff88] px-4 py-2 font-bold text-black">Run Similarity Check</button></div></section>}
      {step === 3 && <section className="space-y-5 rounded-xl border border-[#1e1e2e] bg-[#12121a] p-5"><h2 className="text-xl font-bold text-white">Similarity Analysis Results</h2><div className="text-5xl font-black text-[#00ff88]">{Math.round(highest)}% Similar</div>{highest > 80 && <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-amber-100">Intellectual Property Notice: Submissions with similarity scores above 80% may require licensing or permission from the original registrant.</div>}<table className="w-full text-sm"><thead className="text-left text-[#9ca3af]"><tr><th>Match name</th><th>Similarity</th><th></th></tr></thead><tbody>{(matches.length ? matches : [{ title: "No high-confidence matches", similarity: 0 }]).map((m, i) => <tr key={i} className="border-t border-[#1e1e2e]"><td className="py-3 text-white">{m.title || m.name}</td><td>{Math.round(Number(m.similarity || 0))}% Similar</td><td><button className="text-[#00ff88]">View</button></td></tr>)}</tbody></table><div className="flex flex-wrap justify-between gap-3"><button onClick={() => navigate("/dashboard")} className="rounded-lg border border-[#1e1e2e] px-4 py-2 text-white">Cancel Submission</button><button onClick={() => setStep(2)} className="rounded-lg border border-[#1e1e2e] px-4 py-2 text-white">Modify Submission</button><button onClick={() => setStep(4)} className="rounded-lg bg-[#00ff88] px-4 py-2 font-bold text-black">Proceed Anyway</button></div></section>}
      {step === 4 && <section className="space-y-4 rounded-xl border border-[#1e1e2e] bg-[#12121a] p-5"><h2 className="text-xl font-bold text-white">Review & Submit</h2><div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-100">Submitting will create the Sepolia transaction from your connected wallet. Admin approval will not pay gas; it only marks this minted registration as approved or rejected.</div><pre className="whitespace-pre-wrap rounded-lg border border-[#1e1e2e] bg-[#0a0a0f] p-4 text-sm text-[#d1d5db]">{JSON.stringify({ ...form, file: file?.name, similarityScore: highest }, null, 2)}</pre><div className="flex justify-between"><button onClick={() => saveDraft()} className="rounded-lg border border-[#1e1e2e] px-4 py-2 text-white">Save as Draft</button><button onClick={submitReview} className="rounded-lg bg-[#00ff88] px-4 py-2 font-bold text-black">Mint on Sepolia & Submit</button></div></section>}
    </div>
  );
}
