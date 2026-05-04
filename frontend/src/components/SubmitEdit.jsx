import { useState, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useApp } from "../App.jsx";
import { registerEdit as contractRegisterEdit, getAllEdits, getEtherscanUrl } from "../utils/contract.js";
import { encryptFile, hashSequence, deriveKeyFromSignature, normalizeSequence } from "../utils/encryption.js";
import { uploadToIPFS, isPinataConfigured } from "../utils/ipfs.js";
import { parseFasta, checkSimilarity, getSimilarityLevel, hasPotentialDuplicate } from "../utils/similarity.js";
import { getSigner } from "../utils/contract.js";

const LICENSE_OPTIONS = ["CC-BY", "CC-BY-NC", "All-Rights-Reserved", "Custom"];

const STEPS = [
  { id: 1, label: "Encrypting sequence..." },
  { id: 2, label: "Uploading to IPFS..." },
  { id: 3, label: "Computing hash..." },
  { id: 4, label: "Minting NFT on blockchain..." },
  { id: 5, label: "Registration complete!" },
];

function StepIndicator({ steps, currentStep, stepStatus }) {
  return (
    <div className="space-y-1">
      {steps.map((step) => {
        const status = stepStatus[step.id] || "pending";
        return (
          <div key={step.id} className="step-item">
            <div className={`step-icon ${
              status === "done" ? "step-done" :
              status === "loading" ? "step-loading" :
              status === "error" ? "step-error" : "step-pending"
            }`}>
              {status === "done" ? "✓" : status === "loading" ? <div className="spinner w-3 h-3" /> : status === "error" ? "✗" : step.id}
            </div>
            <div className="flex-1">
              <span className={`text-sm ${status === "done" ? "text-accent" : status === "loading" ? "text-info" : status === "error" ? "text-danger" : "text-text-dim"}`}>
                {step.label}
              </span>
              {stepStatus[`${step.id}_detail`] && (
                <div className="text-xs text-text-dim font-mono mt-0.5 truncate">
                  {stepStatus[`${step.id}_detail`]}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function SubmitEdit() {
  const { walletAddress, isConnected, networkId, connectWallet } = useApp();
  const navigate = useNavigate();

  // Step tracking: 1=upload, 2=similarity, 3=metadata, 4=register
  const [currentPhase, setCurrentPhase] = useState(1);

  // Phase 1 – File
  const [file, setFile] = useState(null);
  const [fileContent, setFileContent] = useState("");
  const [sequence, setSequence] = useState("");
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef();

  // Phase 2 – Similarity
  const [similarityResults, setSimilarityResults] = useState([]);
  const [similarityLoading, setSimilarityLoading] = useState(false);
  const [similarityChecked, setSimilarityChecked] = useState(false);

  // Phase 3 – Metadata
  const [form, setForm] = useState({ title: "", description: "", organism: "", loci: "", licenseType: "CC-BY", customLicense: "" });

  // Phase 4 – Registration
  const [registering, setRegistering] = useState(false);
  const [stepStatus, setStepStatus] = useState({});
  const [result, setResult] = useState(null);

  // Pagination for similarity results
  const [simPage, setSimPage] = useState(0);
  const SIM_PER_PAGE = 10;

  const setStep = (id, status, detail) => {
    setStepStatus((prev) => ({
      ...prev,
      [id]: status,
      ...(detail !== undefined ? { [`${id}_detail`]: detail } : {}),
    }));
  };

  // ─── File Handling ──────────────────────────────────────────────────────
  const handleFile = useCallback(async (f) => {
    if (!f) return;
    if (!f.name.endsWith(".fasta") && !f.name.endsWith(".txt") && !f.name.endsWith(".fa")) {
      toast.error("Please upload a .fasta, .fa, or .txt file");
      return;
    }
    const content = await f.text();
    const seq = parseFasta(content);
    if (!seq || seq.length < 10) {
      toast.error("File appears to contain no valid DNA sequence.");
      return;
    }
    setFile(f);
    setFileContent(content);
    setSequence(seq);
    setSimilarityChecked(false);
    setSimilarityResults([]);
    setCurrentPhase(2);
    runSimilarityCheck(seq);
  }, []);

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }, [handleFile]);

  // ─── Similarity Check ───────────────────────────────────────────────────
  async function runSimilarityCheck(seq) {
    setSimilarityLoading(true);
    try {
      const allEdits = await getAllEdits();
      // For similarity we need the raw sequences — use metadata-stored preview or skip if unavailable
      const editsWithSeq = allEdits.map((e) => ({
        ...e,
        sequence: e.metadata?.sequencePreview || "",
      }));
      const results = checkSimilarity(seq, editsWithSeq);
      setSimilarityResults(results);
    } catch (err) {
      console.warn("Similarity check error:", err);
      setSimilarityResults([]);
    } finally {
      setSimilarityLoading(false);
      setSimilarityChecked(true);
    }
  }

  // ─── Registration ────────────────────────────────────────────────────────
  async function handleRegister(e) {
    e.preventDefault();
    if (!isConnected) { connectWallet(); return; }
    if (!form.title.trim()) { toast.error("Title is required"); return; }
    if (!isPinataConfigured()) {
      toast.error("Pinata JWT not configured — set VITE_PINATA_JWT in frontend/.env");
      return;
    }

    setRegistering(true);
    setStepStatus({});
    setCurrentPhase(4);

    try {
      const signer = await getSigner();

      // Step 1 — Encrypt
      setStep(1, "loading");
      const encKey = await deriveKeyFromSignature(signer, "new");
      const encrypted = encryptFile(fileContent, encKey);
      setStep(1, "done");

      // Step 2 — Upload to IPFS
      setStep(2, "loading");
      const cid = await uploadToIPFS(encrypted, file.name + ".enc");
      setStep(2, "done", `CID: ${cid}`);

      // Step 3 — Hash
      setStep(3, "loading");
      const seqHash = hashSequence(fileContent);
      setStep(3, "done", seqHash.slice(0, 20) + "...");

      // Build metadata
      const licenseType = form.licenseType === "Custom" ? form.customLicense || "Custom" : form.licenseType;
      const metadata = JSON.stringify({
        title: form.title,
        description: form.description,
        organism: form.organism,
        loci: form.loci,
        sequencePreview: sequence.slice(0, 100),
        uploadedAt: new Date().toISOString(),
      });

      // Step 4 — Mint NFT
      setStep(4, "loading", "Waiting for MetaMask...");
      toast.loading("Waiting for MetaMask confirmation...", { id: "tx" });
      const { receipt, tokenId, txHash } = await contractRegisterEdit(cid, seqHash, licenseType, metadata);
      setStep(4, "done", `Tx: ${txHash?.slice(0, 16)}...`);
      toast.success("NFT minted successfully!", { id: "tx" });

      // Step 5 — Done
      setStep(5, "done");
      setResult({ cid, seqHash, txHash, tokenId, licenseType, title: form.title });

    } catch (err) {
      const msg = err.message || "Registration failed";
      toast.error(msg, { id: "tx" });
      // Mark current loading step as error
      const loadingStep = Object.entries(stepStatus).find(([k, v]) => v === "loading" && !isNaN(k));
      if (loadingStep) setStep(parseInt(loadingStep[0]), "error", msg);
      setCurrentPhase(3);
    } finally {
      setRegistering(false);
    }
  }

  // ─── Render ──────────────────────────────────────────────────────────────

  if (!isConnected) {
    return (
      <div className="p-6 flex flex-col items-center justify-center min-h-[60vh]">
        <div className="card text-center max-w-md">
          <div className="text-5xl mb-4">🔐</div>
          <h2 className="text-xl font-bold text-text mb-2">Wallet Required</h2>
          <p className="text-text-dim mb-4">Connect your MetaMask wallet to register gene edits.</p>
          <button onClick={connectWallet} className="btn-primary mx-auto">Connect Wallet</button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="page-title">Register Gene Edit</h1>
        <p className="page-subtitle">Upload, verify similarity, then mint your gene edit as an NFT</p>
      </div>

      {/* Phase stepper */}
      <div className="flex items-center gap-2 text-xs">
        {["Upload", "Similarity", "Metadata", "Register"].map((label, i) => (
          <div key={i} className="flex items-center gap-2">
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full font-medium transition-all ${
              currentPhase === i + 1 ? "bg-accent/10 text-accent border border-accent/30" :
              currentPhase > i + 1 ? "bg-green-500/10 text-green-400 border border-green-500/20" :
              "text-text-dim border border-border"
            }`}>
              <span>{currentPhase > i + 1 ? "✓" : i + 1}</span>
              <span>{label}</span>
            </div>
            {i < 3 && <span className="text-border">→</span>}
          </div>
        ))}
      </div>

      {/* Phase 1 — Upload */}
      {currentPhase === 1 && (
        <div
          className={`drop-zone p-10 text-center ${isDragOver ? "drag-over" : ""}`}
          onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={onDrop}
          onClick={() => fileInputRef.current?.click()}
          id="file-drop-zone"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".fasta,.fa,.txt"
            className="hidden"
            onChange={(e) => handleFile(e.target.files[0])}
          />
          <div className="text-5xl mb-4">🧬</div>
          <div className="text-text font-semibold mb-1">Drop your FASTA file here</div>
          <div className="text-text-dim text-sm">or click to browse — .fasta, .fa, .txt accepted</div>
        </div>
      )}

      {/* Phase 2 — Similarity */}
      {currentPhase === 2 && (
        <div className="space-y-4">
          {/* File info */}
          <div className="card flex items-center gap-4">
            <div className="text-3xl">📄</div>
            <div className="min-w-0 flex-1">
              <div className="font-medium text-text">{file?.name}</div>
              <div className="text-xs text-text-dim">{(file?.size / 1024).toFixed(1)} KB · {sequence.length} bases</div>
              <div className="font-mono text-xs text-text-dim mt-1 truncate">{sequence.slice(0, 200)}{sequence.length > 200 ? "..." : ""}</div>
            </div>
            <button onClick={() => { setCurrentPhase(1); setFile(null); }} className="btn-secondary text-xs">
              Change
            </button>
          </div>

          {/* Similarity results */}
          <div className="card">
            <h2 className="font-semibold text-text mb-3">Similarity Analysis</h2>
            {similarityLoading ? (
              <div className="flex items-center gap-3 py-4 text-text-dim">
                <div className="dna-loader"><span/><span/><span/><span/><span/></div>
                <span>Running k-mer similarity check against all registered sequences...</span>
              </div>
            ) : similarityResults.length === 0 ? (
              <div className="text-accent text-sm py-2">
                ✓ No registered sequences found to compare against — sequence appears unique.
              </div>
            ) : (
              <>
                {hasPotentialDuplicate(similarityResults) && (
                  <div className="mb-3 p-3 rounded-lg bg-danger/10 border border-danger/30 text-danger text-sm flex items-center gap-2">
                    ⚠ Warning: High similarity detected with existing registered sequence(s). Proceeding may indicate duplicate submission.
                  </div>
                )}
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Token</th>
                        <th>Title</th>
                        <th>Similarity</th>
                        <th>Risk</th>
                      </tr>
                    </thead>
                    <tbody>
                      {similarityResults.slice(simPage * SIM_PER_PAGE, (simPage + 1) * SIM_PER_PAGE).map((r) => {
                        const level = getSimilarityLevel(r.similarity);
                        return (
                          <tr key={r.tokenId}>
                            <td className="font-mono">#{r.tokenId}</td>
                            <td className="text-text">{r.title}</td>
                            <td>
                              <div className="flex items-center gap-2">
                                <div className="w-20 h-2 bg-border rounded-full overflow-hidden">
                                  <div className="h-full rounded-full" style={{ width: `${r.similarity}%`, background: level.color }} />
                                </div>
                                <span className="font-mono text-xs">{r.similarity}%</span>
                              </div>
                            </td>
                            <td>
                              <span className={`badge ${level.bgClass} text-xs`}>{level.level}</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {similarityResults.length > SIM_PER_PAGE && (
                  <div className="flex gap-2 mt-3">
                    <button disabled={simPage === 0} onClick={() => setSimPage(simPage - 1)} className="btn-secondary text-xs">← Prev</button>
                    <span className="text-xs text-text-dim py-2">Page {simPage + 1} of {Math.ceil(similarityResults.length / SIM_PER_PAGE)}</span>
                    <button disabled={(simPage + 1) * SIM_PER_PAGE >= similarityResults.length} onClick={() => setSimPage(simPage + 1)} className="btn-secondary text-xs">Next →</button>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="flex gap-3">
            <button id="proceed-btn" onClick={() => setCurrentPhase(3)} className="btn-primary" disabled={similarityLoading}>
              {hasPotentialDuplicate(similarityResults) ? "Proceed Anyway →" : "Continue →"}
            </button>
            <button onClick={() => { setCurrentPhase(1); setFile(null); }} className="btn-secondary">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Phase 3 — Metadata */}
      {currentPhase === 3 && (
        <form onSubmit={handleRegister} className="space-y-4">
          <div className="card space-y-4">
            <h2 className="font-semibold text-text">Gene Edit Metadata</h2>

            <div>
              <label className="label">Title <span className="text-danger">*</span></label>
              <input id="title-input" className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. CRISPR Edit for BRCA1 Mutation" required />
            </div>

            <div>
              <label className="label">Description</label>
              <textarea className="input min-h-[80px] resize-none" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Brief description of this gene edit and its purpose..." />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Organism</label>
                <input className="input" value={form.organism} onChange={(e) => setForm({ ...form, organism: e.target.value })} placeholder="e.g. Homo sapiens" />
              </div>
              <div>
                <label className="label">Target Loci</label>
                <input className="input" value={form.loci} onChange={(e) => setForm({ ...form, loci: e.target.value })} placeholder="e.g. BRCA1, TP53" />
              </div>
            </div>

            <div>
              <label className="label">License Type</label>
              <select id="license-select" className="input" value={form.licenseType} onChange={(e) => setForm({ ...form, licenseType: e.target.value })}>
                {LICENSE_OPTIONS.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>

            {form.licenseType === "Custom" && (
              <div>
                <label className="label">Custom License Text</label>
                <textarea className="input min-h-[80px] resize-none" value={form.customLicense} onChange={(e) => setForm({ ...form, customLicense: e.target.value })} placeholder="Describe your custom license terms..." />
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <button type="submit" id="register-submit-btn" className="btn-primary" disabled={registering}>
              {registering ? <><div className="spinner w-4 h-4" /> Registering...</> : "🧬 Register & Mint NFT"}
            </button>
            <button type="button" onClick={() => setCurrentPhase(2)} className="btn-secondary">← Back</button>
          </div>
        </form>
      )}

      {/* Phase 4 — Progress + Result */}
      {currentPhase === 4 && (
        <div className="card space-y-4">
          <h2 className="font-semibold text-text">Registration Progress</h2>
          <StepIndicator steps={STEPS} currentStep={0} stepStatus={stepStatus} />

          {result && (
            <div className="mt-4 p-4 rounded-xl bg-accent/5 border border-accent/20 space-y-3">
              <div className="flex items-center gap-2 text-accent font-bold">
                <span>🎉</span> Registration Complete — Token #{result.tokenId}
              </div>
              <div className="space-y-1 text-sm">
                <div className="flex gap-2"><span className="text-text-dim w-24">Title:</span><span className="text-text">{result.title}</span></div>
                <div className="flex gap-2"><span className="text-text-dim w-24">Token ID:</span><span className="font-mono text-accent">#{result.tokenId}</span></div>
                <div className="flex gap-2"><span className="text-text-dim w-24">IPFS CID:</span><a href={`https://gateway.pinata.cloud/ipfs/${result.cid}`} target="_blank" rel="noreferrer" className="font-mono text-info hover:underline truncate">{result.cid}</a></div>
                <div className="flex gap-2"><span className="text-text-dim w-24">License:</span><span className="text-text">{result.licenseType}</span></div>
                <div className="flex gap-2 items-center"><span className="text-text-dim w-24">Tx Hash:</span>
                  {networkId === 11155111 ? (
                    <a href={getEtherscanUrl(result.txHash, networkId)} target="_blank" rel="noreferrer" className="font-mono text-info hover:underline text-xs truncate">{result.txHash?.slice(0, 20)}...</a>
                  ) : (
                    <span className="font-mono text-xs text-text-dim truncate">{result.txHash?.slice(0, 20)}...</span>
                  )}
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => navigate("/my-edits")} className="btn-primary text-sm">View My Edits</button>
                <button onClick={() => { setCurrentPhase(1); setFile(null); setResult(null); setStepStatus({}); setForm({ title: "", description: "", organism: "", loci: "", licenseType: "CC-BY", customLicense: "" }); }} className="btn-secondary text-sm">Register Another</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
