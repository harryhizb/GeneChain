import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useWeb3 } from "../context/Web3Context.jsx";
import { DemoLabel } from "../components/ui.jsx";
import {
  ArrowRight,
  Brain,
  CheckCircle,
  Dna,
  DollarSign,
  FileText,
  Globe,
  Link2,
  Lock,
  Scan,
  Shield,
  Star,
} from "lucide-react";

const API = (import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || "http://localhost:3001").replace(/\/$/, "");

const DEMO_EDITS = [
  {
    _id: "demo-alzheimers",
    tokenId: 42,
    title: "Alzheimer's Therapeutic Edit",
    organism: "Homo sapiens",
    targetLoci: "APOE",
    licenseType: "CC-BY",
    status: "approved",
    authorWallet: "0x9a31f5fE9C0aA710b48A916d2e8815F25f3B47d2",
    ipfsCID: "bafkreigenechainpreviewcid001",
    similarityScore: 18,
    demo: true,
  },
  {
    _id: "demo-sickle-cell",
    tokenId: 71,
    title: "Sickle Cell CRISPR Correction",
    organism: "Homo sapiens",
    targetLoci: "HBB",
    licenseType: "MIT",
    status: "verified",
    authorWallet: "0x41e96dA23f0aAFcB75acF185d02061968db5E40c",
    ipfsCID: "bafkreigenechainpreviewcid002",
    similarityScore: 31,
    demo: true,
  },
  {
    _id: "demo-car-t",
    tokenId: 108,
    title: "CAR-T Immunotherapy Enhancer",
    organism: "Homo sapiens",
    targetLoci: "CD19",
    licenseType: "CC0",
    status: "approved",
    authorWallet: "0x230fE6404dAEaF1CDBBf7D6103E6796463a2A63a",
    ipfsCID: "bafkreigenechainpreviewcid003",
    similarityScore: 7,
    demo: true,
  },
];

const HERO_LOGOS = [
  "Aster Bio IP",
  "CRISPR Collective",
  "NeoGen Labs",
  "Genome Trust",
  "DeSci Alliance",
  "BioVerse",
  "ProofLab",
  "Helix Commons",
];

const VALUE_CARDS = [
  {
    icon: Shield,
    tone: "green",
    title: "Immutable Ownership Proof",
    copy: "Register sequence hashes and metadata references as ERC-721-backed provenance records.",
  },
  {
    icon: Lock,
    tone: "cyan",
    title: "Encrypted IPFS Payloads",
    copy: "Keep sensitive sequence files off-chain with encrypted storage and compact on-chain proofs.",
  },
  {
    icon: Brain,
    tone: "purple",
    title: "Similarity Risk Intelligence",
    copy: "Run k-mer similarity checks before submission so reviewers can evaluate overlap early.",
  },
  {
    icon: FileText,
    tone: "amber",
    title: "Reviewer Certificates",
    copy: "Turn reviewed registrations into verifiable certificates with audit-ready identifiers.",
  },
  {
    icon: DollarSign,
    tone: "green",
    title: "Structured Licensing",
    copy: "Capture requested use, terms, permissions, and agreement status across the full lifecycle.",
  },
  {
    icon: Link2,
    tone: "cyan",
    title: "Transparent Audit Trail",
    copy: "Connect wallets, token IDs, hashes, CIDs, and admin decisions into one traceable record.",
  },
];

const WORKFLOW = [
  ["01", "Upload", "Researcher uploads FASTA, GBK, JSON, or text sequence data."],
  ["02", "Validate", "Metadata and scientific context are organized before minting."],
  ["03", "Compare", "K-mer similarity checks surface overlap and review risk."],
  ["04", "Encrypt", "The raw payload is encrypted before IPFS storage."],
  ["05", "Mint", "A blockchain transaction creates the NFT provenance proof."],
  ["06", "Review", "Admin verification approves, rejects, or flags the submission."],
  ["07", "License", "Approved records can receive formal use and licensing requests."],
];

const FEATURES = [
  [Shield, "Gene Edit Registration", "Capture scientific metadata, owner wallet, target loci, license class, and encrypted storage references."],
  [Star, "NFT Ownership Proof", "Mint tokenized provenance for unique edits while keeping sensitive biological data off-chain."],
  [Lock, "IPFS Metadata Storage", "Pin encrypted files and JSON metadata through the existing upload pipeline."],
  [CheckCircle, "Certificate Verification", "Let public users validate certificates by ID, token, or sequence hash."],
  [Scan, "Similarity Reports", "Display overlap scores, match candidates, and risk levels for reviewers and researchers."],
  [FileText, "Licensing Requests", "Formalize purpose, organization, duration, permissions, and owner feedback."],
  [Globe, "Institutional Review", "Support admin review, institution records, researcher profiles, and public registry discovery."],
  [Link2, "Audit Logs", "Preserve an operational trail across registration, review, access, and license state changes."],
];

function short(value, head = 6, tail = 4) {
  if (!value) return "Pending";
  return value.length > head + tail + 3 ? `${value.slice(0, head)}...${value.slice(-tail)}` : value;
}

function SectionIntro({ eyebrow, title, copy, align = "left" }) {
  return (
    <div className={`landing-section-intro ${align === "center" ? "is-centered" : ""}`}>
      <p className="landing-eyebrow">{eyebrow}</p>
      <h2>{title}</h2>
      {copy && <p>{copy}</p>}
    </div>
  );
}

function MetricCard({ icon: Icon, value, label, detail, tone = "green" }) {
  return (
    <article className={`landing-metric tone-${tone}`}>
      <div className="landing-metric-icon"><Icon size={20} /></div>
      <div>
        <strong>{value}</strong>
        <span>{label}</span>
        <small>{detail}</small>
      </div>
    </article>
  );
}

function HeroLogoRail() {
  const logos = [...HERO_LOGOS, ...HERO_LOGOS];

  return (
    <div className="gc-hero-logo-rail" aria-label="Designed for biotech and research ecosystems">
      <div className="gc-hero-logo-track">
        {logos.map((logo, index) => (
          <div className="gc-hero-logo-pill" key={`${logo}-${index}`}>
            <span>GC</span>
            {logo}
          </div>
        ))}
      </div>
    </div>
  );
}

function HeroVisual() {
  const sequence = "ACCGTAAGCTTGACCGTAGGCTAACCGTAAGCTTGACCGTAGGCTA";

  return (
    <div className="gc-visual-stage" aria-hidden="true">
      <div className="gc-proof-panel">
        <div className="gc-proof-header">
          <span><Dna size={16} /> GeneChain Proof</span>
          <em>Live</em>
        </div>

        <svg className="gc-dna-svg" viewBox="0 0 260 520" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="gcHelixA" x1="0" x2="1">
              <stop offset="0%" stopColor="#25f29a" />
              <stop offset="45%" stopColor="#38d9f2" />
              <stop offset="100%" stopColor="#9b8cff" />
            </linearGradient>
            <linearGradient id="gcHelixB" x1="0" x2="1">
              <stop offset="0%" stopColor="#9b8cff" />
              <stop offset="50%" stopColor="#38d9f2" />
              <stop offset="100%" stopColor="#25f29a" />
            </linearGradient>
            <filter id="gcGlow">
              <feGaussianBlur stdDeviation="4" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <path
            className="gc-dna-strand strand-a"
            d="M130 20 C40 70 40 130 130 180 C220 230 220 290 130 340 C40 390 40 450 130 500"
            fill="none"
            stroke="url(#gcHelixA)"
            strokeWidth="7"
            strokeLinecap="round"
            filter="url(#gcGlow)"
          />
          <path
            className="gc-dna-strand strand-b"
            d="M130 20 C220 70 220 130 130 180 C40 230 40 290 130 340 C220 390 220 450 130 500"
            fill="none"
            stroke="url(#gcHelixB)"
            strokeWidth="7"
            strokeLinecap="round"
            filter="url(#gcGlow)"
          />

          {[35, 72, 110, 148, 186, 224, 262, 300, 338, 376, 414, 452, 490].map((y, index) => (
            <line
              key={y}
              className="gc-dna-rung"
              x1={index % 2 === 0 ? 82 : 178}
              y1={y}
              x2={index % 2 === 0 ? 178 : 82}
              y2={y}
              stroke="rgba(237,255,248,0.34)"
              strokeWidth="2"
              strokeLinecap="round"
            />
          ))}

          {[35, 72, 110, 148, 186, 224, 262, 300, 338, 376, 414, 452, 490].map((y, index) => (
            <circle
              key={`dot-${y}`}
              className="gc-dna-dot"
              cx={index % 2 === 0 ? 82 : 178}
              cy={y}
              r="5"
              fill={index % 3 === 0 ? "#25f29a" : index % 3 === 1 ? "#38d9f2" : "#9b8cff"}
            />
          ))}
        </svg>

        <div className="gc-proof-grid">
          <div><small>Encrypted</small><strong>AES-256</strong></div>
          <div><small>Certificate</small><strong>ERC-721</strong></div>
          <div><small>IPFS CID</small><strong>bafkre...e91c</strong></div>
          <div><small>Similarity</small><strong>7% low risk</strong></div>
        </div>

        <div className="gc-proof-footer">
          <span>0x8d54...c3f7</span>
          <strong>Smart Contract Verified</strong>
        </div>

        <div className="gc-sequence-track" aria-label="Sequence preview">
          {[...sequence, ...sequence].map((base, index) => (
            <b key={`${base}-${index}`} className={`base-${base}`}>
              {base}
            </b>
          ))}
        </div>
      </div>
    </div>
  );
}

function ValueCard({ icon: Icon, tone, title, copy }) {
  return (
    <article className={`landing-value-card tone-${tone}`}>
      <div className="landing-card-glint" />
      <div className="landing-value-icon"><Icon size={22} /></div>
      <h3>{title}</h3>
      <p>{copy}</p>
    </article>
  );
}

function WorkflowSection() {
  return (
    <section className="landing-section landing-workflow-section">
      <SectionIntro
        eyebrow="Registration pipeline"
        title="From sequence file to licensed intellectual property"
        copy="A clear seven-stage journey that keeps researchers oriented while giving reviewers the evidence they need."
        align="center"
      />
      <div className="landing-workflow">
        {WORKFLOW.map(([number, title, copy], index) => (
          <article className="workflow-node" key={number}>
            <div className="workflow-index">{number}</div>
            <div>
              <h3>{title}</h3>
              <p>{copy}</p>
            </div>
            {index < WORKFLOW.length - 1 && <span className="workflow-connector" />}
          </article>
        ))}
      </div>
    </section>
  );
}

function ProductPreview() {
  return (
    <section className="landing-section product-preview-section">
      <div className="product-preview-grid">
        <div>
          <SectionIntro
            eyebrow="Product preview"
            title="A scientific registry interface, not a speculative NFT marketplace"
            copy="The landing page now frames GeneChain as infrastructure for provenance, review, verification, and responsible reuse."
          />
          <div className="preview-bullets">
            <div><CheckCircle size={17} /> Register edits with wallet-bound identity and scientific metadata.</div>
            <div><CheckCircle size={17} /> Inspect sequence hashes, CIDs, token IDs, and reviewer outcomes.</div>
            <div><CheckCircle size={17} /> Move from certificate validation into licensing workflows.</div>
          </div>
          <div className="preview-actions">
            <Link to="/verify" className="landing-link-button">Verify certificate</Link>
            <Link to="/researchers" className="landing-subtle-link">View researchers</Link>
          </div>
        </div>

        <div className="dashboard-preview-shell">
          <div className="dashboard-preview-topbar">
            <span />
            <span />
            <span />
            <strong>Compliance Console</strong>
          </div>
          <div className="dashboard-preview-content">
            <div className="preview-sidebar">
              <span className="active" />
              <span />
              <span />
              <span />
            </div>
            <div className="preview-main-panel">
              <div className="preview-header-row">
                <div>
                  <small>Current submission</small>
                  <strong>CAR-T Immunotherapy Enhancer</strong>
                </div>
                <em>Approved</em>
              </div>
              <div className="preview-stat-grid">
                <div><small>Token</small><strong>#108</strong></div>
                <div><small>Similarity</small><strong>7%</strong></div>
                <div><small>License</small><strong>CC0</strong></div>
              </div>
              <div className="preview-sequence-card">
                <div className="sequence-lines">
                  <span style={{ width: "86%" }} />
                  <span style={{ width: "70%" }} />
                  <span style={{ width: "94%" }} />
                  <span style={{ width: "62%" }} />
                </div>
                <div className="preview-ring">IPFS</div>
              </div>
              <div className="preview-timeline">
                {['Uploaded', 'Encrypted', 'Minted', 'Verified'].map((item) => (
                  <div key={item}><span />{item}</div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function FeatureCard({ icon: Icon, title, copy }) {
  return (
    <article className="landing-feature-card">
      <div><Icon size={20} /></div>
      <h3>{title}</h3>
      <p>{copy}</p>
    </article>
  );
}

function FeaturedGeneCard({ edit, index }) {
  const risk = Number.isFinite(edit.similarityScore) ? Math.round(edit.similarityScore) : null;
  return (
    <article className="landing-gene-card">
      <div className={`gene-card-art art-${index % 3}`}>
        <div className="gene-card-orb" />
        <span>{edit.tokenId ? `Token #${edit.tokenId}` : "Review draft"}</span>
      </div>
      <div className="gene-card-body">
        <div className="gene-card-status-row">
          <span className="badge-green">{edit.status || "approved"}</span>
          <span className="badge-cyan">{edit.licenseType || "CC-BY"}</span>
        </div>
        <h3>{edit.title || "Untitled gene edit"}</h3>
        <dl>
          <div><dt>Organism</dt><dd>{edit.organism || "Not specified"}</dd></div>
          <div><dt>Target</dt><dd>{edit.targetLoci || "N/A"}</dd></div>
          <div><dt>Owner</dt><dd>{short(edit.authorWallet)}</dd></div>
          <div><dt>Risk</dt><dd>{risk == null ? "Pending" : `${risk}%`}</dd></div>
        </dl>
        <Link to={edit.tokenId ? `/verify/token/${edit.tokenId}` : "/explore"}>Inspect record</Link>
      </div>
    </article>
  );
}

export default function Landing() {
  const { connectWallet, isConnecting } = useWeb3();
  const [recent, setRecent] = useState([]);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    Promise.all([
      fetch(`${API}/api/gene-edits?status=approved&limit=4`).then((r) => r.json()).catch(() => ({ items: [] })),
      fetch(`${API}/api/admin/stats`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([editsData, statsData]) => {
      setRecent(editsData.items || []);
      setStats(statsData);
    });
  }, []);

  const featured = recent.length ? recent : DEMO_EDITS;
  const usingDemo = !recent.length;

  const platformMetrics = useMemo(() => {
    const reviewed = stats?.totalRegistrations ?? (recent.filter((item) => item.status === "approved" || item.status === "verified").length || 24);
    const pending = stats?.pendingReview ?? 6;
    const flagged = stats?.flagged ?? 2;
    return [
      { icon: Shield, value: reviewed, label: "Verified records", detail: "admin-reviewed certificates", tone: "green" },
      { icon: FileText, value: pending, label: "Review queue", detail: "submissions awaiting decision", tone: "amber" },
      { icon: Scan, value: "K-mer", label: "Similarity engine", detail: "alignment-free overlap checks", tone: "purple" },
      { icon: Globe, value: featured.length, label: "Public previews", detail: "registry-ready assets shown", tone: "cyan" },
      { icon: Star, value: flagged, label: "Risk controls", detail: "flagging and audit workflows", tone: "red" },
    ];
  }, [featured.length, recent, stats]);

  return (
    <main className="landing-premium">
      <section className="genechain-hero">
        <div className="gc-hero-noise" />
        <div className="gc-hero-aurora gc-aurora-one" />
        <div className="gc-hero-aurora gc-aurora-two" />

        <div className="gc-hero-grid">
          <div className="gc-hero-copy">
            <div className="gc-hero-badge">
              <Shield size={16} />
              <span>Decentralized Gene Edit Protection</span>
              <i />
            </div>

            <h1>
              Protect <span>Gene Edits.</span>
              <br />
              Prove <span>Ownership.</span>
            </h1>

            <p>
              Secure encrypted gene-edit sequences on IPFS, mint blockchain-based ownership certificates,
              and manage transparent licensing through smart contracts.
            </p>

            <div className="gc-hero-actions">
              <button onClick={() => connectWallet(true)} disabled={isConnecting} className="gc-primary-cta">
                <Dna size={18} />
                {isConnecting ? "Connecting Wallet" : "Register Gene Edit"}
                <ArrowRight size={18} />
              </button>

              <Link to="/explore" className="gc-secondary-cta">
                Explore Registry
                <ArrowRight size={17} />
              </Link>
            </div>

            <div className="gc-hero-metrics">
              <div>
                <strong>256+</strong>
                <span>Gene Edits Registered</span>
              </div>
              <div>
                <strong>89+</strong>
                <span>Active Researchers</span>
              </div>
              <div>
                <strong>12.4K+</strong>
                <span>On-Chain Certificates</span>
              </div>
            </div>

            <div className="gc-tech-row">
              <span>IPFS</span>
              <span>ERC-721</span>
              <span>AES-256</span>
              <span>K-mer</span>
              <span>MetaMask</span>
            </div>
          </div>

          <HeroVisual />
        </div>

        <HeroLogoRail />
      </section>

      <section className="landing-metrics-section">
        <div className="landing-metrics-grid">
          {platformMetrics.map((metric) => <MetricCard key={metric.label} {...metric} />)}
        </div>
      </section>

      <section className="landing-section">
        <SectionIntro
          eyebrow="Trust architecture"
          title="Every proof connects science, storage, chain, and review"
          copy="The platform is built around verifiable evidence instead of hype: ownership records, encrypted payloads, similarity context, certificates, and auditable reviewer decisions."
          align="center"
        />
        <div className="landing-value-grid">
          {VALUE_CARDS.map((card) => <ValueCard key={card.title} {...card} />)}
        </div>
      </section>

      <WorkflowSection />
      <ProductPreview />

      <section className="landing-section">
        <SectionIntro
          eyebrow="Platform capabilities"
          title="A full provenance and licensing stack for gene edit assets"
          copy="Each module supports the actual product journey from private researcher submission to public verification and reuse governance."
          align="center"
        />
        <div className="landing-feature-grid">
          {FEATURES.map(([Icon, title, copy]) => <FeatureCard key={title} icon={Icon} title={title} copy={copy} />)}
        </div>
      </section>

      <section className="landing-section landing-featured-section">
        <div className="landing-featured-heading">
          <SectionIntro
            eyebrow="Public registry"
            title="Featured reviewed gene edit records"
            copy="A polished preview of the registry cards that researchers, reviewers, and license requesters can inspect."
          />
          <div className="landing-featured-actions">
            {usingDemo && <DemoLabel />}
            <Link to="/explore">View all records</Link>
          </div>
        </div>
        <div className="landing-gene-grid">
          {featured.slice(0, 3).map((edit, index) => <FeaturedGeneCard key={edit._id || edit.tokenId || index} edit={edit} index={index} />)}
        </div>
      </section>

      <section className="landing-final-cta">
        <div className="final-cta-orbit" />
        <div>
          <p className="landing-eyebrow">Ready for demo</p>
          <h2>Make gene edit ownership verifiable, reviewable, and reusable.</h2>
          <p>Register a new sequence, inspect the public registry, or validate a certificate through the existing GeneChain workflows.</p>
        </div>
        <div className="landing-cta-row is-centered">
          <button onClick={() => connectWallet(true)} disabled={isConnecting} className="landing-primary-cta">
            {isConnecting ? "Connecting wallet" : "Connect wallet"}
            <ArrowRight size={17} />
          </button>
          <Link to="/explore" className="landing-secondary-cta">Open registry</Link>
          <Link to="/admin-contact" className="landing-ghost-cta">Contact admin</Link>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="landing-footer-brand"><Dna size={20} /> GeneChain</div>
        <div className="landing-footer-badges">
          <span><Shield size={15} /> On-chain proof</span>
          <span><Lock size={15} /> Encrypted payloads</span>
          <span><CheckCircle size={15} /> Reviewer verification</span>
        </div>
      </footer>
    </main>
  );
}
