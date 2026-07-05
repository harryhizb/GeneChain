import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { ensureCorrectNetwork, getSigner, registerEdit as registerEditOnChain } from "../utils/contract.js";
import { deriveKeyFromSignature, encryptFile, generateKey, hashSequence } from "../utils/encryption.js";
import { uploadMetadataJSON, uploadToIPFS } from "../utils/ipfs.js";
import { useAuth } from "../context/AuthContext.jsx";
import NFTCard from "../components/NFTCard.jsx";
import { HashDisplay, NetworkBadge, PageHeader, Timeline } from "../components/ui.jsx";

const API = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");
const ORGANISMS = ["E. coli", "D. melanogaster", "S. cerevisiae", "H. sapiens", "Other"];
const CATEGORIES = ["CRISPR", "Base Editing", "Prime Editing", "Other"];
const LICENSES = ["CC-BY", "CC0", "MIT", "Custom"];
const STEPS = ["Upload", "Metadata", "Duplicate Check", "IPFS", "Mint"];

export default function RegisterEdit() {
  const { getAuthHeader, walletAddress, authProvider, walletType, did } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const fileRef = useRef(null);
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [submittingTx, setSubmittingTx] = useState(false);
  const [submitted, setSubmitted] = useState(null);
  const [draftId, setDraftId] = useState(params.get("id"));
  const [file, setFile] = useState(null);
  const [fileContent, setFileContent] = useState("");
  const [progress, setProgress] = useState([]);
  const [duplicateRecord, setDuplicateRecord] = useState(null);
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
    return Boolean(fileContent && form.title.trim());
  }

  async function handleFile(nextFile) {
    if (!nextFile) return;
    try {
      const ok = [".fasta", ".fa", ".txt"].some((ext) => nextFile.name.toLowerCase().endsWith(ext));
      if (!ok) throw new Error("Use a .fasta, .fa, or .txt sequence file.");
      if (nextFile.size === 0) throw new Error("The selected sequence file is empty.");
      const text = await nextFile.text();
      hashSequence(text);
      setFile(nextFile);
      setFileContent(text);
      setDuplicateRecord(null);
      mark("Sequence uploaded", `${nextFile.name} ready for hashing, encryption, and minting.`);
      toast.success(`${nextFile.name} loaded successfully.`);
    } catch (error) {
      setFile(null);
      setFileContent("");
      toast.error(error.message || "The sequence file could not be loaded.");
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
    toast.loading("Hashing sequence before encrypted upload...", { id: "submit" });
    if (authProvider !== "google") await ensureCorrectNetwork();
    const sequenceHash = hashSequence(fileContent);
    mark("Sequence hash computed", "Normalized sequence hashed for exact duplicate checking.", sequenceHash);
    const check = await fetch(`${API}/api/gene-edits/check-duplicate`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sequenceHash }) });
    const duplicate = await check.json();
    if (!check.ok) throw new Error(duplicate.error || "Duplicate check failed.");
    setDuplicateRecord(duplicate.exists ? duplicate : null);
    if (duplicate.exists) throw new Error("Duplicate Gene Edit Detected. Registration stopped before encryption, IPFS upload, and minting.");
    mark("Hash duplicate check passed", "MongoDB and smart contract found no exact SHA-256 match.");
    const key = authProvider === "google" ? generateKey() : await deriveKeyFromSignature(await getSigner(), draftId || "new");
    const encrypted = encryptFile(fileContent, key);
    mark("AES encryption completed", "Sequence payload sealed before storage.");
    const ipfsCID = await uploadToIPFS(encrypted, `${form.title || "gene-edit"}.enc`);
    mark("IPFS upload completed", "Encrypted payload pinned through IPFS.", ipfsCID);
    const metadataCID = await uploadMetadataJSON({ ...form, ipfsCID, createdAt: new Date().toISOString() });
    return { ipfsCID, metadataCID, sequenceHash };
  }

  async function submitReview() {
    try {
      if (!fileContent) return toast.error("Please upload a sequence file before submitting.");
      setSubmittingTx(true);
      setStep(3);
      const storage = await prepareStorage();
      const id = await saveDraft(storage);
      if (!id) return;
      setStep(4);
      const metadata = JSON.stringify({
        title: form.title,
        description: form.description,
        organism: form.organism,
        targetLoci: form.targetLoci,
        category: form.category,
        keywords: form.keywords,
        authorWallet: walletAddress,
      });
      let chainResult;
      if (authProvider === "google") {
        toast.loading("Demo relayer is preparing the Sepolia transaction...", { id: "submit" });
        mark("Preparing transaction", "DID identity and embedded wallet verified.");
        mark("Relayer signing transaction", "Private relayer credentials remain on the backend.");
        const relayerRes = await fetch(`${API}/api/relayer/mint`, { method: "POST", headers: { "Content-Type": "application/json", ...getAuthHeader() }, body: JSON.stringify({ ...storage, licenseType: form.licenseType, metadata }) });
        const relayerData = await relayerRes.json();
        if (!relayerRes.ok) throw new Error(relayerData.error || "Relayer mint failed.");
        chainResult = { tokenId: relayerData.tokenId, txHash: relayerData.transactionHash };
        mark("Relayer transaction confirmed", "Sepolia included the assisted registration.", chainResult.txHash);
      } else {
        toast.loading("Confirm registration transaction in MetaMask on Sepolia...", { id: "submit" });
        mark("Waiting for MetaMask", "Researcher wallet pays Sepolia gas for NFT minting.");
        chainResult = await registerEditOnChain(storage.ipfsCID || "", storage.sequenceHash, form.licenseType || "CC-BY", metadata);
      }
      mark("Minting on Sepolia confirmed", `Token #${chainResult.tokenId} created.`, chainResult.txHash);
      toast.loading(`Transaction submitted: ${chainResult.txHash?.slice(0, 10)}...`, { id: "submit" });
      const updateRes = await fetch(`${API}/api/gene-edits/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...getAuthHeader() },
        body: JSON.stringify({
          tokenId: Number(chainResult.tokenId),
          transactionHash: chainResult.txHash,
          contractAddress: import.meta.env.VITE_CONTRACT_ADDRESS,
          ownerDid: did,
          transactionMode: authProvider === "google" ? "did_assisted" : "metamask_direct",
          ...storage,
        }),
      });
      const updateData = await updateRes.json();
      if (!updateRes.ok) throw new Error(updateData.error || "Could not save blockchain transaction.");
      setStep(5);
      const res = await fetch(`${API}/api/gene-edits/${id}/register`, { method: "PATCH", headers: getAuthHeader() });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Submit failed");
      mark("Registration completed", `Certificate ${data.certificateId} generated automatically.`);
      toast.success("Gene edit registered and certificate generated.", { id: "submit" });
      setSubmitted({ ...data.geneEdit, certificateId: data.certificateId });
    } catch (err) {
      toast.error(err.message, { id: "submit" });
    } finally {
      setSubmittingTx(false);
    }
  }

  if (submitted) {
    return (
      <div className="mx-auto max-w-6xl space-y-8 p-6">
        <PageHeader eyebrow="Registration complete" title="NFT Minted & Certificate Generated" description="Your encrypted gene asset is registered automatically and active." actions={<><Link to={`/verify/${submitted.certificateId}`} className="premium-button">View Certificate</Link><Link to="/dashboard" className="ghost-button">Go to Dashboard</Link></>} />
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <NFTCard {...submitted} showActions={false} />
          <div className="surface p-5">
            <h2 className="mb-4 text-xl font-black text-white">Registration Details</h2>
            <div className="space-y-4">
              <HashDisplay label="Transaction ID" value={submitted.transactionHash} />
              <HashDisplay label="Certificate ID" value={submitted.certificateId} />
              <HashDisplay label="Token ID" value={String(submitted.tokenId)} />
              <HashDisplay label="Owner Wallet" value={submitted.authorWallet} />
              <HashDisplay label="Sequence Hash" value={submitted.sequenceHash} />
              <HashDisplay label="IPFS CID" value={submitted.ipfsCID} />
              <p className="text-sm text-slate-400">License: <span className="font-bold text-slate-50">{submitted.licenseType}</span></p>
              <p className="text-sm text-slate-400">Status: <span className="font-bold text-[#00ff88]">Registered</span></p>
              <a className="ghost-button inline-flex" href={`https://sepolia.etherscan.io/tx/${submitted.transactionHash}`} target="_blank" rel="noreferrer">View on Etherscan</a>
              <Timeline items={progress} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 p-6">
      <PageHeader eyebrow="Gene registration wizard" title="Register a Gene Edit" description="Validate, generate a SHA-256 hash, check duplicates, encrypt to IPFS, and mint on Sepolia." actions={<div className="flex gap-2"><span className="badge-green">{authProvider === "google" ? "DID Assisted Mode" : "MetaMask Direct Mode"}</span>{authProvider !== "google" && <NetworkBadge />}</div>} />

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
            The raw sequence is encrypted before IPFS storage. The blockchain stores its hash for exact duplicate detection and integrity proof.
            <div className="mt-3 font-bold text-[#00ff88]">{walletType === "embedded" ? "Transactions are submitted through the demo Sepolia relayer." : "You sign transactions directly with MetaMask."}</div>
          </div>
        </aside>

        <main className="space-y-6">
          <section className="surface p-5">
            {step === 1 && (
              <div className="space-y-5">
                <h2 className="text-2xl font-black text-white">Upload Sequence File</h2>
                <button type="button" onClick={() => fileRef.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); handleFile(e.dataTransfer.files?.[0]); }} className="w-full rounded-3xl border-2 border-dashed border-white/10 bg-white/[0.03] p-12 text-center transition hover:border-[#00ff88]/50 hover:bg-[#00ff88]/5">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#00ff88]/25 bg-[#00ff88]/10 font-black text-[#00ff88]">DNA</div>
                  <p className="text-lg font-black text-white">Drag & drop sequence file or click to browse</p>
                  <p className="mt-2 text-sm text-slate-400">Supported formats: .fasta, .fa, .txt</p>
                </button>
                <input ref={fileRef} type="file" accept=".fasta,.fa,.txt,text/plain" className="hidden" onClick={(e) => { e.currentTarget.value = ""; }} onChange={(e) => handleFile(e.target.files?.[0])} />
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
                <div className="flex flex-wrap justify-between gap-3"><button onClick={() => saveDraft()} className="ghost-button">{saving ? "Saving..." : "Save as Draft"}</button><button disabled={!form.title.trim()} onClick={() => fileContent ? setStep(3) : setStep(1)} className="premium-button">{fileContent ? "Review Hash & Submit" : "Upload Sequence"}</button></div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <h2 className="text-2xl font-black text-white">Hash, Encrypt & Submit</h2>
                <div className="rounded-2xl border border-[#22d3ee]/30 bg-[#22d3ee]/10 p-4 text-sm leading-6 text-[#bae6fd]">
                  GeneChain creates a SHA-256 hash and checks MongoDB plus the smart contract before encryption. Similarity is advisory; only an exact hash match blocks registration.
                </div>
                <div className="grid gap-5 lg:grid-cols-[1fr_0.9fr]">
                  <pre className="max-h-[420px] overflow-auto rounded-2xl border border-white/10 bg-black/20 p-4 text-sm text-slate-300">{JSON.stringify({ ...form, file: file?.name, duplicateCheck: "SHA-256 in MongoDB and on-chain" }, null, 2)}</pre>
                  <div className="surface-card p-4"><h3 className="mb-4 font-black text-white">Transaction Progress</h3><Timeline items={progress.length ? progress : [{ title: "Ready to submit", description: "Hashing, encryption, IPFS upload, minting, and review submission will appear here.", time: "Pending" }]} /></div>
                </div>
                {submittingTx && <div className="rounded-2xl border border-[#22d3ee]/30 bg-[#22d3ee]/10 p-4 text-sm text-[#bae6fd]">Waiting for hashing, encryption, IPFS upload, MetaMask confirmation, and Sepolia transaction receipt. Keep this page open.</div>}
                {duplicateRecord && <div className="rounded-2xl border border-red-400/30 bg-red-400/10 p-5 text-red-100"><h3 className="font-black">Duplicate Gene Edit Detected</h3><p className="mt-2 text-sm">Certificate: {duplicateRecord.certificateId || "On-chain record"} · Token: {duplicateRecord.tokenId || "N/A"} · Owner: {duplicateRecord.ownerWallet || "N/A"}</p></div>}
                <div className="flex flex-wrap justify-between gap-3"><button onClick={() => navigate("/dashboard")} disabled={submittingTx} className="ghost-button">Cancel Submission</button><button onClick={() => setStep(1)} disabled={submittingTx} className="ghost-button">Modify Upload</button><button disabled={submittingTx} onClick={submitReview} className="premium-button">{submittingTx ? "Processing Transaction..." : "Mint on Sepolia & Submit"}</button></div>
              </div>
            )}

            {(step === 4 || step === 5) && (
              <div className="space-y-5">
                <h2 className="text-2xl font-black text-white">Review & Submit</h2>
                <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm leading-6 text-amber-100">Submitting creates the Sepolia transaction from your connected wallet. If the same sequence hash already exists, the smart contract rejects the duplicate.</div>
                <div className="grid gap-5 lg:grid-cols-[1fr_0.9fr]">
                  <pre className="max-h-[420px] overflow-auto rounded-2xl border border-white/10 bg-black/20 p-4 text-sm text-slate-300">{JSON.stringify({ ...form, file: file?.name }, null, 2)}</pre>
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
