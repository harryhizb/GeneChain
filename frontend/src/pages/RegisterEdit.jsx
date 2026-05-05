import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { getSigner, registerEdit as registerEditOnChain } from "../utils/contract.js";
import { deriveKeyFromSignature, encryptFile, hashSequence } from "../utils/encryption.js";
import { uploadMetadataJSON, uploadToIPFS } from "../utils/ipfs.js";
import { parseFasta } from "../utils/similarity.js";
import { useAuth } from "../context/AuthContext.jsx";
import NFTCard from "../components/NFTCard.jsx";
import { HashDisplay, NetworkBadge, PageHeader, Timeline } from "../components/ui.jsx";

const API = import.meta.env.VITE_BACKEND_URL || "http://localhost:3001";
const ORGANISMS = ["E. coli", "D. melanogaster", "S. cerevisiae", "H. sapiens", "Other"];
const CATEGORIES = ["CRISPR", "Base Editing", "Prime Editing", "Other"];
const LICENSES = ["CC-BY", "CC0", "MIT", "Custom"];
const STEPS = ["Upload", "Metadata", "Similarity", "Encrypt/IPFS", "Mint", "Review"];

export default function RegisterEdit() {
  const { getAuthHeader, walletAddress } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const fileRef = useRef(null);
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [checkingSimilarity, setCheckingSimilarity] = useState(false);
  const [similarityChecked, setSimilarityChecked] = useState(false);
  const [submittingTx, setSubmittingTx] = useState(false);
  const [submitted, setSubmitted] = useState(null);
  const [draftId, setDraftId] = useState(params.get("id"));
  const [file, setFile] = useState(null);
  const [fileContent, setFileContent] = useState("");
  const [matches, setMatches] = useState([]);
  const [progress, setProgress] = useState([]);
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
  const risk = highest >= 80 ? "High similarity risk" : highest >= 60 ? "Medium similarity risk" : "Low similarity risk";

  function update(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function mark(title, description, hash) {
    setProgress((items) => [{ title, description, time: new Date().toLocaleTimeString(), hash }, ...items].slice(0, 8));
  }

  function canOpenStep(nextStep) {
    if (submittingTx) return nextStep === step;
    if (nextStep === 1) return true;
    if (nextStep === 2) return Boolean(fileContent);
    if (nextStep === 3) return Boolean(fileContent && form.title.trim());
    return Boolean(fileContent && form.title.trim() && similarityChecked);
  }

  async function handleFile(nextFile) {
    if (!nextFile) return;
    const ok = [".fasta", ".fa", ".gbk", ".json", ".txt"].some((ext) => nextFile.name.toLowerCase().endsWith(ext));
    if (!ok) return toast.error("Use .fasta, .gbk, or .json sequence files.");
    const text = await nextFile.text();
    setFile(nextFile);
    setFileContent(text);
    setMatches([]);
    setSimilarityChecked(false);
    mark("Sequence uploaded", `${nextFile.name} ready for similarity analysis.`);
  }

  async function runSimilarity(text) {
    const source = text || fileContent;
    if (!source) return toast.error("Upload a sequence file before running similarity.");
    setCheckingSimilarity(true);
    try {
      const sequence = parseFasta(source) || source;
      const res = await fetch(`${API}/api/similarity`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sequence }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Similarity check failed.");
      const found = data.matches || data.results || [];
      setMatches(found);
      setSimilarityChecked(true);
      mark("Similarity check completed", `${found.length} potential matches returned.`);
    } catch {
      setMatches([]);
      setSimilarityChecked(false);
      toast.error("Similarity check failed. Please try again before submitting.");
    } finally {
      setCheckingSimilarity(false);
    }
  }

  async function saveDraft(extra = {}) {
    if (!form.title.trim()) {
      toast.error("Title is required before saving.");
      return null;
    }
    setSaving(true);
    try {
      const body = {
        ...form,
        ...extra,
        ...(similarityChecked ? { similarityScore: highest, similarityMatches: matches } : {}),
      };
      const res = await fetch(draftId ? `${API}/api/gene-edits/${draftId}` : `${API}/api/gene-edits`, {
        method: draftId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeader() },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Draft save failed");
      const id = data._id || data.geneEdit?._id || draftId;
      setDraftId(id);
      if (fileContent && similarityChecked) {
        fetch(`${API}/api/similarity/report`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sequence: parseFasta(fileContent) || fileContent, geneEditId: id, excludeGeneEditId: id }),
        }).catch(() => {});
      }
      mark("Draft saved", "MongoDB metadata and certificate draft updated.");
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
    mark("AES encryption completed", "Sequence payload sealed before storage.");
    const ipfsCID = await uploadToIPFS(encrypted, `${form.title || "gene-edit"}.enc`);
    mark("IPFS upload completed", "Encrypted payload pinned through IPFS.", ipfsCID);
    const metadataCID = await uploadMetadataJSON({ ...form, ipfsCID, createdAt: new Date().toISOString() });
    const sequenceHash = hashSequence(fileContent);
    mark("SHA/keccak hash computed", "Compact on-chain proof prepared.", sequenceHash);
    return { ipfsCID, metadataCID, sequenceHash };
  }

  async function submitReview() {
    try {
      if (!fileContent) return toast.error("Please upload a sequence file before submitting.");
      if (!similarityChecked) return toast.error("Run the similarity check before minting and submitting.");
      setSubmittingTx(true);
      setStep(4);
      const storage = await prepareStorage();
      const id = await saveDraft(storage);
      if (!id) return;
      setStep(5);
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
      mark("Waiting for MetaMask", "Researcher wallet pays Sepolia gas for NFT minting.");
      const chainResult = await registerEditOnChain(storage.ipfsCID || "", storage.sequenceHash, form.licenseType || "CC-BY", metadata);
      mark("Minting on Sepolia confirmed", `Token #${chainResult.tokenId} created.`, chainResult.txHash);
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
      setStep(6);
      const res = await fetch(`${API}/api/gene-edits/${id}/submit`, { method: "PATCH", headers: getAuthHeader() });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Submit failed");
      mark("Submitted for admin review", "Certificate is pending institutional verification.");
      toast.success("Registration minted on Sepolia and submitted for admin review.", { id: "submit" });
      setSubmitted(data.geneEdit);
    } catch (err) {
      toast.error(err.message, { id: "submit" });
    } finally {
      setSubmittingTx(false);
    }
  }

  if (submitted) {
    return (
      <div className="mx-auto max-w-6xl space-y-8 p-6">
        <PageHeader eyebrow="Registration submitted" title="NFT Minted, Admin Verification Pending" description="Your encrypted gene asset has been minted on Sepolia and queued for admin certificate verification." actions={<><Link to="/my-edits" className="premium-button">View My Submissions</Link><Link to="/dashboard" className="ghost-button">Dashboard</Link></>} />
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <NFTCard {...submitted} showActions={false} />
          <div className="surface p-5">
            <h2 className="mb-4 text-xl font-black text-white">Registration Details</h2>
            <div className="space-y-4">
              <HashDisplay label="Transaction ID" value={submitted.transactionHash} />
              <HashDisplay label="IPFS CID" value={submitted.ipfsCID} />
              <p className="text-sm text-slate-400">License: <span className="font-bold text-slate-50">{submitted.licenseType}</span></p>
              <p className="text-sm text-slate-400">Status: <span className="font-bold text-[#f59e0b]">Admin Verification Pending</span></p>
              <Timeline items={progress} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 p-6">
      <PageHeader eyebrow="Gene registration wizard" title="Register a Gene Edit" description="Upload a sample, check similarity, encrypt to IPFS, mint on Sepolia, then submit for admin verification." actions={<NetworkBadge />} />

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <aside className="surface h-fit p-5">
          <h2 className="text-lg font-black text-white">Workflow</h2>
          <div className="mt-5 space-y-3">
            {STEPS.map((label, index) => {
              const active = step === index + 1;
              const done = step > index + 1;
              return (
                <button key={label} disabled={!canOpenStep(index + 1)} onClick={() => setStep(index + 1)} className={`flex w-full items-center gap-3 rounded-2xl border px-3 py-3 text-left transition disabled:cursor-not-allowed disabled:opacity-40 ${active ? "border-[#00ff88]/40 bg-[#00ff88]/10 text-[#00ff88]" : done ? "border-[#22d3ee]/25 bg-[#22d3ee]/10 text-[#67e8f9]" : "border-white/10 bg-white/[0.03] text-slate-400"}`}>
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-current/30 font-black">{index + 1}</span>
                  <span className="font-semibold">{label}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-6 rounded-2xl border border-white/10 bg-black/20 p-4 text-sm leading-6 text-slate-400">
            The user wallet pays Sepolia gas at mint time. Admin review only verifies or rejects the submitted certificate.
          </div>
        </aside>

        <main className="space-y-6">
          <section className="surface p-5">
            {step === 1 && (
              <div className="space-y-5">
                <h2 className="text-2xl font-black text-white">Upload Sequence File</h2>
                <button onClick={() => fileRef.current?.click()} className="w-full rounded-3xl border-2 border-dashed border-white/10 bg-white/[0.03] p-12 text-center transition hover:border-[#00ff88]/50 hover:bg-[#00ff88]/5">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#00ff88]/25 bg-[#00ff88]/10 font-black text-[#00ff88]">DNA</div>
                  <p className="text-lg font-black text-white">Drag & drop sequence file or click to browse</p>
                  <p className="mt-2 text-sm text-slate-400">Supported formats: .fasta, .gbk, .json</p>
                </button>
                <input ref={fileRef} type="file" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
                {file && <div className="surface-card p-4 text-sm text-slate-300">{file.name} ({Math.round(file.size / 1024)} KB)</div>}
                <div className="flex justify-end"><button disabled={!fileContent} onClick={() => setStep(2)} className="premium-button">Continue to Metadata</button></div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <h2 className="text-2xl font-black text-white">Metadata & License</h2>
                <div className="grid gap-4 md:grid-cols-2">
                  <input className="premium-input md:col-span-2" placeholder="Gene edit title" value={form.title} onChange={(e) => update("title", e.target.value)} />
                  <select value={form.organism} onChange={(e) => update("organism", e.target.value)} className="premium-input">{ORGANISMS.map((o) => <option key={o}>{o}</option>)}</select>
                  <select value={form.category} onChange={(e) => update("category", e.target.value)} className="premium-input">{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
                  <input className="premium-input md:col-span-2" placeholder="Target loci" value={form.targetLoci} onChange={(e) => update("targetLoci", e.target.value)} />
                  <textarea className="premium-input min-h-28 md:col-span-2" placeholder="Scientific description" value={form.description} onChange={(e) => update("description", e.target.value)} />
                  <input className="premium-input md:col-span-2" placeholder="Keywords, comma separated" value={form.keywords.join(", ")} onChange={(e) => update("keywords", e.target.value.split(",").map((x) => x.trim()).filter(Boolean))} />
                </div>
                <div className="flex flex-wrap gap-3">{LICENSES.map((license) => <label key={license} className={`rounded-2xl border px-4 py-3 text-sm font-bold ${form.licenseType === license ? "border-[#00ff88]/40 bg-[#00ff88]/10 text-[#00ff88]" : "border-white/10 bg-white/[0.03] text-slate-300"}`}><input className="mr-2" type="radio" checked={form.licenseType === license} onChange={() => update("licenseType", license)} />{license}</label>)}</div>
                {form.licenseType === "Custom" && <textarea className="premium-input min-h-24 w-full" placeholder="Custom License Terms" value={form.customLicenseText} onChange={(e) => update("customLicenseText", e.target.value)} />}
                <div className="flex flex-wrap justify-between gap-3"><button onClick={() => saveDraft()} className="ghost-button">{saving ? "Saving..." : "Save as Draft"}</button><button disabled={!form.title.trim()} onClick={() => fileContent ? setStep(3) : setStep(1)} className="premium-button">{fileContent ? "Run Similarity Step" : "Upload Sequence"}</button></div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-6">
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                  <div><h2 className="text-2xl font-black text-white">Similarity Analysis</h2><p className="text-slate-400">{similarityChecked ? risk : "Run the check to compare against existing registered previews."}</p></div>
                  <div className={`rounded-3xl border px-6 py-4 text-center ${!similarityChecked ? "border-white/10 bg-white/[0.03]" : highest >= 80 ? "border-red-400/30 bg-red-400/10" : highest >= 60 ? "border-amber-400/30 bg-amber-400/10" : "border-[#00ff88]/30 bg-[#00ff88]/10"}`}><div className="text-4xl font-black text-white">{similarityChecked ? `${Math.round(highest)}%` : "--"}</div><div className="text-xs uppercase tracking-wider text-slate-400">Similar</div></div>
                </div>
                {!similarityChecked && <button onClick={() => runSimilarity()} disabled={checkingSimilarity || !fileContent} className="premium-button">{checkingSimilarity ? "Checking..." : "Run Similarity Check"}</button>}
                {similarityChecked && highest > 60 && <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm leading-6 text-amber-100">Proceed with caution. Medium or high similarity may require permission, licensing, or stronger review evidence.</div>}
                {draftId && <Link to={`/similarity/report/${draftId}`} className="inline-flex text-sm font-bold text-[#00ff88]">Open advanced similarity report</Link>}
                <div className="grid gap-3">
                  {(similarityChecked ? (matches.length ? matches : [{ title: "No high-confidence matches", similarity: 0 }]) : [{ title: "Similarity has not been checked yet", similarity: null }]).map((match, index) => (
                    <div key={index} className="surface-card flex items-center justify-between gap-4 p-4">
                      <div><p className="font-bold text-white">{match.title || match.name}</p><p className="text-sm text-slate-400">Potential overlap candidate</p></div>
                      <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-sm font-bold text-slate-200">{match.similarity == null ? "Pending" : `${Math.round(Number(match.similarity || 0))}%`}</span>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap justify-between gap-3"><button onClick={() => navigate("/dashboard")} className="ghost-button">Cancel Submission</button><button onClick={() => setStep(1)} className="ghost-button">Modify Upload</button><button disabled={!similarityChecked} onClick={() => setStep(6)} className="premium-button">Continue to Submit</button></div>
              </div>
            )}

            {(step === 4 || step === 5 || step === 6) && (
              <div className="space-y-5">
                <h2 className="text-2xl font-black text-white">Review & Submit</h2>
                <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm leading-6 text-amber-100">Submitting will create the Sepolia transaction from your connected wallet. Admin approval will not pay gas; it only marks this minted registration as approved or rejected.</div>
                <div className="grid gap-5 lg:grid-cols-[1fr_0.9fr]">
                  <pre className="max-h-[420px] overflow-auto rounded-2xl border border-white/10 bg-black/20 p-4 text-sm text-slate-300">{JSON.stringify({ ...form, file: file?.name, similarityScore: highest }, null, 2)}</pre>
                  <div className="surface-card p-4"><h3 className="mb-4 font-black text-white">Transaction Progress</h3><Timeline items={progress.length ? progress : [{ title: "Ready to submit", description: "Your workflow events will appear here as encryption, IPFS, minting, and review submission complete.", time: "Pending" }]} /></div>
                </div>
                {submittingTx && <div className="rounded-2xl border border-[#22d3ee]/30 bg-[#22d3ee]/10 p-4 text-sm text-[#bae6fd]">Waiting for encryption, IPFS upload, MetaMask confirmation, and Sepolia transaction receipt. Keep this page open.</div>}
                <div className="flex justify-between"><button disabled={submittingTx} onClick={() => saveDraft()} className="ghost-button">Save as Draft</button><button disabled={submittingTx} onClick={submitReview} className="premium-button">{submittingTx ? "Processing Transaction..." : "Mint on Sepolia & Submit"}</button></div>
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
