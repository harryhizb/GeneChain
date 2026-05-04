import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { getAllEdits } from "../utils/contract.js";
import { parseFasta, checkSimilarity, getSimilarityLevel, hasPotentialDuplicate, getSimilaritySummary } from "../utils/similarity.js";
import toast from "react-hot-toast";

const PER_PAGE = 10;

export default function SimilarityChecker({ exploreMode = false }) {
  const navigate = useNavigate();
  const fileInputRef = useRef();

  const [sequence, setSequence] = useState("");
  const [inputMode, setInputMode] = useState("paste"); // paste | file
  const [fileName, setFileName] = useState("");
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [allEdits, setAllEdits] = useState(null);
  const [page, setPage] = useState(0);
  const [isDragOver, setIsDragOver] = useState(false);

  async function loadEdits() {
    if (allEdits) return allEdits;
    const data = await getAllEdits();
    setAllEdits(data);
    return data;
  }

  async function runCheck() {
    const seq = sequence.trim();
    if (!seq) { toast.error("Please enter or upload a DNA sequence."); return; }
    setLoading(true);
    setResults(null);
    setPage(0);
    try {
      const edits = await loadEdits();
      const editsWithSeq = edits.map((e) => ({
        ...e,
        sequence: e.metadata?.sequencePreview || "",
      }));
      const res = checkSimilarity(seq, editsWithSeq);
      setResults(res);
      if (res.length === 0) toast.success("No registered sequences to compare — sequence is unique.");
    } catch (err) {
      toast.error("Check failed: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleFile(f) {
    if (!f) return;
    const content = await f.text();
    const seq = parseFasta(content);
    if (!seq || seq.length < 5) { toast.error("No valid DNA sequence found in file."); return; }
    setFileName(f.name);
    setSequence(seq);
    setInputMode("file");
  }

  const summary = results ? getSimilaritySummary(results) : null;
  const paged = results ? results.slice(page * PER_PAGE, (page + 1) * PER_PAGE) : [];
  const totalPages = results ? Math.ceil(results.length / PER_PAGE) : 0;

  // Explore mode: show all edits in a grid
  if (exploreMode) {
    return <ExploreGrid allEdits={allEdits} setAllEdits={setAllEdits} navigate={navigate} />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {!exploreMode && (
        <div>
          <h1 className="page-title">Similarity Checker</h1>
          <p className="page-subtitle">Check your DNA sequence against all registered gene edits using k-mer analysis</p>
        </div>
      )}

      {/* Input mode toggle */}
      <div className="card space-y-4">
        <div className="flex gap-2">
          <button onClick={() => setInputMode("paste")} className={`tab ${inputMode === "paste" ? "tab-active" : "tab-inactive"}`}>Paste Sequence</button>
          <button onClick={() => setInputMode("file")} className={`tab ${inputMode === "file" ? "tab-active" : "tab-inactive"}`}>Upload File</button>
        </div>

        {inputMode === "paste" ? (
          <div>
            <label className="label">DNA Sequence (raw or FASTA format)</label>
            <textarea
              id="sequence-input"
              className="input min-h-[120px] resize-y font-mono text-xs"
              value={sequence}
              onChange={(e) => setSequence(e.target.value)}
              placeholder={">Header line (optional)\nATGCGATCGATCGATCGTAGCTAGCTAGCTAGCTGATCGATCGATCGATCGATCG..."}
            />
          </div>
        ) : (
          <div
            className={`drop-zone p-8 text-center ${isDragOver ? "drag-over" : ""}`}
            onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={(e) => { e.preventDefault(); setIsDragOver(false); handleFile(e.dataTransfer.files[0]); }}
            onClick={() => fileInputRef.current?.click()}
          >
            <input ref={fileInputRef} type="file" accept=".fasta,.fa,.txt" className="hidden" onChange={(e) => handleFile(e.target.files[0])} />
            {fileName ? (
              <div className="space-y-1">
                <div className="text-accent font-medium">✓ {fileName}</div>
                <div className="text-text-dim text-sm font-mono">{sequence.slice(0, 80)}...</div>
                <div className="text-xs text-text-dim">{sequence.length} bases loaded</div>
              </div>
            ) : (
              <div>
                <div className="text-3xl mb-2">🧬</div>
                <div className="text-text font-medium">Drop .fasta / .fa / .txt file</div>
                <div className="text-text-dim text-sm mt-1">or click to browse</div>
              </div>
            )}
          </div>
        )}

        <button id="run-similarity-btn" onClick={runCheck} className="btn-primary" disabled={loading || !sequence.trim()}>
          {loading ? <><div className="spinner w-4 h-4" /> Checking...</> : "Run Similarity Check"}
        </button>
      </div>

      {/* Results */}
      {loading && (
        <div className="card flex items-center gap-4 py-6">
          <div className="dna-loader"><span /><span /><span /><span /><span /></div>
          <span className="text-text-dim">Running k-mer analysis against all registered sequences...</span>
        </div>
      )}

      {results && !loading && (
        <div className="space-y-4 animate-slide-up">
          {/* Summary */}
          <div className="grid grid-cols-3 gap-4">
            <div className="card text-center">
              <div className="text-2xl font-bold text-text">{summary.count}</div>
              <div className="text-xs text-text-dim">Sequences Compared</div>
            </div>
            <div className={`card text-center ${summary.max >= 80 ? "border-danger/30" : summary.max >= 50 ? "border-warning/30" : "border-accent/30"}`}>
              <div className={`text-2xl font-bold ${summary.max >= 80 ? "text-danger" : summary.max >= 50 ? "text-warning" : "text-accent"}`}>{summary.max}%</div>
              <div className="text-xs text-text-dim">Highest Similarity</div>
            </div>
            <div className="card text-center">
              <div className={`text-2xl font-bold ${summary.duplicateCount > 0 ? "text-danger" : "text-accent"}`}>{summary.duplicateCount}</div>
              <div className="text-xs text-text-dim">Potential Duplicates (&gt;80%)</div>
            </div>
          </div>

          {hasPotentialDuplicate(results) && (
            <div className="p-3 rounded-lg bg-danger/10 border border-danger/30 text-danger text-sm">
              ⚠ <strong>Warning:</strong> Your sequence shows &gt;80% similarity with {summary.duplicateCount} existing registration(s). This may constitute a duplicate submission.
            </div>
          )}

          {results.length === 0 ? (
            <div className="card text-center py-8">
              <div className="text-3xl mb-2">✅</div>
              <div className="font-semibold text-accent">Sequence appears unique</div>
              <div className="text-text-dim text-sm mt-1">No registered sequences to compare against yet.</div>
            </div>
          ) : (
            <div className="card">
              <h2 className="font-semibold text-text mb-4">Similarity Results — sorted by match %</h2>
              <div className="table-container">
                <table className="table text-sm">
                  <thead>
                    <tr>
                      <th>Token</th>
                      <th>Title</th>
                      <th>Author</th>
                      <th>Similarity</th>
                      <th>Risk</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paged.map((r) => {
                      const level = getSimilarityLevel(r.similarity);
                      return (
                        <tr key={r.tokenId}>
                          <td className="font-mono text-accent">#{r.tokenId}</td>
                          <td className="text-text max-w-[160px] truncate">{r.title}</td>
                          <td className="font-mono text-xs text-text-dim">{r.author?.slice(0, 6)}...{r.author?.slice(-4)}</td>
                          <td>
                            <div className="flex items-center gap-2">
                              <div className="w-20 h-2 bg-border rounded-full overflow-hidden">
                                <div className="h-full rounded-full transition-all" style={{ width: `${r.similarity}%`, background: level.color }} />
                              </div>
                              <span className="font-mono text-xs font-bold" style={{ color: level.color }}>{r.similarity}%</span>
                            </div>
                          </td>
                          <td><span className={`badge ${level.bgClass}`}>{level.level}</span></td>
                          <td>
                            <button
                              onClick={() => navigate(`/provenance?id=${r.tokenId}`)}
                              className="text-xs text-info hover:underline"
                            >
                              View →
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {totalPages > 1 && (
                <div className="flex items-center gap-3 mt-3">
                  <button disabled={page === 0} onClick={() => setPage(page - 1)} className="btn-secondary text-xs">← Prev</button>
                  <span className="text-xs text-text-dim">Page {page + 1} of {totalPages}</span>
                  <button disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)} className="btn-secondary text-xs">Next →</button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Explore Grid ─────────────────────────────────────────────────────────────
function ExploreGrid({ allEdits, setAllEdits, navigate }) {
  const [loading, setLoading] = useState(false);
  const [edits, setEdits] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");

  async function load() {
    setLoading(true);
    try {
      const data = await getAllEdits();
      setEdits(data.reverse());
      setAllEdits(data);
      setLoaded(true);
    } catch (err) {
      toast.error("Failed to load: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  const filtered = edits.filter((e) =>
    !search || (e.metadata?.title || "").toLowerCase().includes(search.toLowerCase()) ||
    e.author?.toLowerCase().includes(search.toLowerCase())
  );
  const paged = filtered.slice(page * PER_PAGE, (page + 1) * PER_PAGE);

  if (!loaded) {
    return (
      <div className="card text-center py-12">
        <div className="text-4xl mb-4">🌐</div>
        <div className="font-semibold text-text mb-2">Browse all registered gene edits</div>
        <div className="text-text-dim text-sm mb-4">View publicly listed NFT registrations on the blockchain</div>
        <button onClick={load} className="btn-primary mx-auto" disabled={loading}>
          {loading ? <><div className="spinner w-4 h-4" /> Loading...</> : "Load All Registrations"}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <input className="input flex-1 max-w-sm" placeholder="Search by title or author..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} />
        <span className="text-text-dim text-sm">{filtered.length} results</span>
        <button onClick={load} className="btn-secondary text-xs">↻ Refresh</button>
      </div>

      {filtered.length === 0 ? (
        <div className="card text-center py-12">
          <div className="text-4xl mb-2">🔬</div>
          <div className="text-text-dim">No gene edits found.</div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {paged.map((e) => (
            <div key={e.tokenId} className="card-hover space-y-2">
              <div className="flex items-start justify-between">
                <span className="font-semibold text-text text-sm truncate">{e.metadata?.title || "Untitled"}</span>
                <span className="badge border-border text-text-dim ml-2 flex-shrink-0">{e.licenseType}</span>
              </div>
              <div className="font-mono text-xs text-text-dim">#{e.tokenId}</div>
              {e.metadata?.organism && <div className="text-xs text-text-dim">🧫 {e.metadata.organism}</div>}
              {e.metadata?.description && <p className="text-xs text-text-dim line-clamp-2">{e.metadata.description}</p>}
              <div className="text-xs text-muted">{new Date(e.timestamp * 1000).toLocaleDateString()}</div>
              <div className="flex gap-2 pt-1">
                <button onClick={() => navigate(`/provenance?id=${e.tokenId}`)} className="btn-secondary text-xs flex-1 justify-center">Provenance</button>
                <button onClick={() => navigate(`/my-edits`)} className="btn-primary text-xs flex-1 justify-center">License</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {Math.ceil(filtered.length / PER_PAGE) > 1 && (
        <div className="flex items-center gap-3">
          <button disabled={page === 0} onClick={() => setPage(page - 1)} className="btn-secondary text-xs">← Prev</button>
          <span className="text-xs text-text-dim">Page {page + 1} of {Math.ceil(filtered.length / PER_PAGE)}</span>
          <button disabled={(page + 1) * PER_PAGE >= filtered.length} onClick={() => setPage(page + 1)} className="btn-secondary text-xs">Next →</button>
        </div>
      )}
    </div>
  );
}
