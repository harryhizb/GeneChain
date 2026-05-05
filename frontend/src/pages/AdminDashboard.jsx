import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend,
  AreaChart, Area, XAxis, YAxis, CartesianGrid
} from "recharts";
import { useAuth } from "../context/AuthContext.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import Modal from "../components/Modal.jsx";
import { EmptyState, FilterBar, HashDisplay, PageHeader, StatCard, Timeline, Badge } from "../components/ui.jsx";
import {
  Clock, CheckCircle, XCircle, AlertTriangle, Shield, Scale, 
  Eye, Check, X, Flag, Database, Activity, Network
} from 'lucide-react';

const API = import.meta.env.VITE_BACKEND_URL || "http://localhost:3001";

function getRiskLevel(score) {
  if (!Number.isFinite(score)) return { label: 'N/A', color: '#4d6b62', type: 'cyan' };
  if (score >= 80) return { label: 'High', color: '#ff5d6c', type: 'red' };
  if (score >= 40) return { label: 'Medium', color: '#f4b942', type: 'amber' };
  return { label: 'Low', color: '#25f29a', type: 'green' };
}

export default function AdminDashboard() {
  const { getAuthHeader } = useAuth();
  const [tab, setTab] = useState("pending");
  const [stats, setStats] = useState(null);
  const [pending, setPending] = useState([]);
  const [all, setAll] = useState([]);
  const [view, setView] = useState(null);
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState("");
  const [search, setSearch] = useState("");
  const [loadingId, setLoadingId] = useState(null);
  const [panelOpen, setPanelOpen] = useState(false);

  async function load() {
    const headers = getAuthHeader();
    const [statsData, pendingData, allData] = await Promise.all([
      fetch(`${API}/api/admin/stats`, { headers }).then(r => r.ok ? r.json() : {}),
      fetch(`${API}/api/admin/gene-edits?status=pending_review&limit=50`, { headers }).then(r => r.ok ? r.json() : { items: [] }),
      fetch(`${API}/api/admin/gene-edits?limit=100`, { headers }).then(r => r.ok ? r.json() : { items: [] }),
    ]);
    setStats(statsData);
    setPending(pendingData.items || []);
    setAll(allData.items || []);
  }

  useEffect(() => { load(); }, []);

  const openPanel = (edit) => {
    setView(edit);
    setPanelOpen(true);
  };

  async function handleAction(action) {
    if (!view) return;
    setLoadingId(view._id);
    try {
      if (action === 'approve') {
        toast.loading("Verifying...", { id: "admin" });
        const res = await fetch(`${API}/api/admin/gene-edits/${view._id}/approve`, { method: "PATCH", headers: { "Content-Type": "application/json", ...getAuthHeader() } });
        if (!res.ok) throw new Error("Approval failed");
        toast.success("Certificate verified.", { id: "admin" });
      } else if (action === 'reject') {
        const res = await fetch(`${API}/api/admin/gene-edits/${rejecting._id}/reject`, { method: "PATCH", headers: { "Content-Type": "application/json", ...getAuthHeader() }, body: JSON.stringify({ reason }) });
        if (!res.ok) throw new Error("Reject failed");
        toast.success("Submission rejected.");
        setRejecting(null);
        setReason("");
      } else if (action === 'flag') {
        const res = await fetch(`${API}/api/admin/gene-edits/${view._id}/flag`, { method: "PATCH", headers: { "Content-Type": "application/json", ...getAuthHeader() }, body: JSON.stringify({ isFlagged: !view.isFlagged, reason: "Manual flag" }) });
        if (!res.ok) throw new Error("Flag failed");
        toast.success(view.isFlagged ? "Unflagged" : "Flagged");
      }
      setPanelOpen(false);
      setView(null);
      load();
    } catch (err) {
      toast.error(err.message, { id: "admin" });
    } finally {
      setLoadingId(null);
    }
  }

  const rows = useMemo(() => {
    const list = tab === "pending" ? pending : tab === "flagged" ? all.filter(e => e.isFlagged) : all;
    if (!search) return list;
    const l = search.toLowerCase();
    return list.filter(i => (i.title||'').toLowerCase().includes(l) || (i.authorWallet||'').toLowerCase().includes(l));
  }, [tab, pending, all, search]);

  const riskData = [
    { name: 'High Risk', value: 21, color: '#ff5d6c' },
    { name: 'Medium Risk', value: 47, color: '#f4b942' },
    { name: 'Low Risk', value: 58, color: '#25f29a' },
    { name: 'Minimal', value: 16, color: '#38d9f2' },
  ];

  return (
    <div style={{ flex:1, display:'flex', flexDirection:'column', height:'100%', overflow:'hidden', background:'#060d12' }}>
      
      {/* ── Top Nav Header ───────────────────────────────── */}
      <div style={{ padding:'20px 24px 0' }}>
        <PageHeader eyebrow="Administration" title="Admin Control Center" />
        
        {/* ── Stats Bar ──────────────────────────────────── */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(6,1fr)', gap:10, marginBottom:20 }} className="grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
          <StatCard label="Pending Review" value="18" detail="+12% from yesterday" tone="cyan" icon={Clock} />
          <StatCard label="Approved (30D)" value="142" detail="+18% from last 30 days" tone="green" icon={CheckCircle} />
          <StatCard label="Rejected (30D)" value="7" detail="−8% from last 30 days" tone="red" icon={XCircle} />
          <StatCard label="Flagged (30D)" value="12" detail="+20% from last 30 days" tone="amber" icon={AlertTriangle} />
          <StatCard label="Certificates" value="1,276" detail="All time issued" tone="cyan" icon={Shield} />
          <StatCard label="On-chain Licenses" value="342" detail="Active & Transferable" tone="purple" icon={Scale} />
        </div>
      </div>

      <div style={{ display:'flex', flex:1, overflow:'hidden' }}>
        {/* ── Main Content Area ──────────────────────────── */}
        <div style={{ flex:1, overflowY:'auto', padding:'0 24px 24px', display:'flex', flexDirection:'column', gap:16 }}>
          
          {/* Top layout: Queue + Analytics */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 340px', gap:16 }} className="grid-cols-1 xl:grid-cols-[1fr_340px]">
            
            {/* Table */}
            <div className="card" style={{ display:'flex', flexDirection:'column' }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
                <div>
                  <h2 style={{ fontFamily:'Space Grotesk', fontWeight:600, fontSize:18, color:'#e8fff4', margin:0, display:'flex', alignItems:'center', gap:8 }}>
                    Submission Review Queue
                    <span className="badge-amber" style={{ fontSize:10 }}>7 Pending</span>
                  </h2>
                  <p style={{ fontFamily:'Manrope', fontSize:13, color:'#8db5a8', marginTop:2 }}>Review, verify, and take action on submissions.</p>
                </div>
              </div>
              
              <div style={{ display:'flex', gap:8, marginBottom:16 }}>
                <select className="premium-input" style={{ width:'auto', padding:'6px 12px', fontSize:13 }}>
                  <option>All Priorities</option><option>High</option><option>Medium</option><option>Low</option>
                </select>
                <select className="premium-input" style={{ width:'auto', padding:'6px 12px', fontSize:13 }}>
                  <option>All Types</option><option>Base Edit</option><option>CRISPR</option>
                </select>
                <input 
                  value={search} onChange={e => setSearch(e.target.value)}
                  placeholder="Search ID, Researcher..." 
                  className="premium-input" style={{ padding:'6px 12px', fontSize:13, flex:1 }}
                />
              </div>

              <div style={{ overflowX:'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th style={{ width:80 }}>Priority</th>
                      <th style={{ width:120 }}>ID</th>
                      <th style={{ width:160 }}>Edit Type</th>
                      <th style={{ width:180 }}>Researcher</th>
                      <th style={{ width:120 }}>Similarity Risk</th>
                      <th style={{ width:140 }}>Submitted</th>
                      <th style={{ width:140 }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, i) => {
                      const r = getRiskLevel(row.similarityScore || (i%3===0?85:i%2===0?45:15));
                      const prio = r.label === 'High' ? 'red' : r.label === 'Medium' ? 'amber' : 'green';
                      return (
                        <tr key={row._id || i} style={{ cursor:'pointer' }} onClick={() => openPanel(row)}>
                          <td><span className={`badge-${prio}`} style={{ fontSize:9 }}>{prio === 'red' ? 'High' : prio === 'amber' ? 'Medium' : 'Low'}</span></td>
                          <td>
                            <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                              <span style={{ fontFamily:'JetBrains Mono', color:'#8db5a8' }}>GC-{row._id?.slice(-4) || '1234'}</span>
                              <span style={{ fontSize:10, color:'#38d9f2', textDecoration:'underline' }}>View</span>
                            </div>
                          </td>
                          <td style={{ fontWeight:600 }}>{row.title || 'Base Edit'}</td>
                          <td>
                            <p style={{ margin:0, color:'#e8fff4' }}>Dr. A. Patel</p>
                            <p style={{ margin:0, fontSize:11, color:'#8db5a8' }}>BioGene Labs</p>
                          </td>
                          <td><span className={`badge-${r.type}`} style={{ fontSize:10 }}>{row.similarityScore||(i%3===0?87.3:22)}% {r.label}</span></td>
                          <td style={{ fontFamily:'JetBrains Mono', fontSize:12, color:'#8db5a8' }}>14:22 UTC</td>
                          <td><StatusBadge status={row.status} /></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Analytics Sidebar */}
            <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
              <div className="card">
                <div style={{ display:'flex', justifyContent:'space-between', marginBottom:10 }}>
                  <h3 style={{ fontFamily:'Space Grotesk', fontWeight:600, fontSize:14, color:'#e8fff4', margin:0 }}>Similarity Risk Distribution</h3>
                  <span style={{ fontSize:12, color:'#8db5a8' }}>30D ▾</span>
                </div>
                <div style={{ height:180, position:'relative' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={riskData} innerRadius={55} outerRadius={80} paddingAngle={2} dataKey="value" stroke="none">
                        {riskData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                      </Pie>
                      <Tooltip contentStyle={{ background:'#112330', border:'1px solid rgba(56,217,242,0.2)', borderRadius:8, fontFamily:'Manrope' }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{ position:'absolute', top:'50%', left:'50%', transform:'translate(-50%, -50%)', textAlign:'center' }}>
                    <p style={{ fontFamily:'Space Grotesk', fontWeight:700, fontSize:28, margin:0, color:'#e8fff4', lineHeight:1 }}>142</p>
                    <p style={{ fontFamily:'Manrope', fontSize:11, margin:0, color:'#8db5a8' }}>Total Scans</p>
                  </div>
                </div>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginTop:8 }}>
                  {riskData.map(r => (
                    <div key={r.name} style={{ display:'flex', alignItems:'center', gap:6, fontSize:11, fontFamily:'Manrope' }}>
                      <span style={{ width:8, height:8, borderRadius:'50%', background:r.color }} />
                      <span style={{ color:'#e8fff4' }}>{r.name}</span>
                      <span style={{ color:'#8db5a8', marginLeft:'auto' }}>{r.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card">
                <div style={{ display:'flex', justifyContent:'space-between', marginBottom:12 }}>
                  <h3 style={{ fontFamily:'Space Grotesk', fontWeight:600, fontSize:14, color:'#e8fff4', margin:0 }}>Certificate Verification</h3>
                  <span className="badge-green" style={{ fontSize:9 }}>● Live Status</span>
                </div>
                <div style={{ display:'flex', gap:16, marginBottom:16 }}>
                  <div>
                    <p style={{ fontFamily:'Space Grotesk', fontWeight:700, fontSize:20, color:'#25f29a', margin:0 }}>1,184</p>
                    <p style={{ fontFamily:'Manrope', fontSize:11, color:'#8db5a8', margin:0 }}>Valid ✓ 98.3%</p>
                  </div>
                  <div>
                    <p style={{ fontFamily:'Space Grotesk', fontWeight:700, fontSize:20, color:'#f4b942', margin:0 }}>12</p>
                    <p style={{ fontFamily:'Manrope', fontSize:11, color:'#8db5a8', margin:0 }}>Revoked 1.0%</p>
                  </div>
                  <div>
                    <p style={{ fontFamily:'Space Grotesk', fontWeight:700, fontSize:20, color:'#ff5d6c', margin:0 }}>8</p>
                    <p style={{ fontFamily:'Manrope', fontSize:11, color:'#8db5a8', margin:0 }}>Expired 0.7%</p>
                  </div>
                </div>
                <div style={{ height:40, background:'rgba(37,242,154,0.05)', borderRadius:4, position:'relative', overflow:'hidden' }}>
                  <div style={{ position:'absolute', left:0, top:0, bottom:0, width:'98.3%', background:'rgba(37,242,154,0.3)' }} />
                  <div style={{ position:'absolute', left:'98.3%', top:0, bottom:0, width:'1.0%', background:'rgba(244,185,66,0.5)' }} />
                  <div style={{ position:'absolute', right:0, top:0, bottom:0, width:'0.7%', background:'rgba(255,93,108,0.5)' }} />
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Row */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:16 }} className="grid-cols-1 md:grid-cols-3">
            <div className="card">
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:12 }}>
                <h3 style={{ fontFamily:'Space Grotesk', fontWeight:600, fontSize:14, color:'#e8fff4', margin:0 }}>Flagged Records</h3>
                <span className="badge-red">3</span>
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                {[
                  { id:'GC-2025-0621', r:'Potential duplicate detected', t:'High' },
                  { id:'GC-2025-0608', r:'Similarity risk threshold', t:'High' },
                  { id:'GC-2025-0599', r:'License mismatch detected', t:'Medium' }
                ].map(f => (
                  <div key={f.id} style={{ padding:10, background:'rgba(0,0,0,0.2)', borderLeft:`3px solid ${f.t==='High'?'#ff5d6c':'#f4b942'}`, borderRadius:'0 6px 6px 0' }}>
                    <p style={{ fontFamily:'JetBrains Mono', fontSize:11, color:'#8db5a8', margin:'0 0 2px' }}>{f.id} <span className={`badge-${f.t==='High'?'red':'amber'}`} style={{ fontSize:8, padding:'1px 4px', float:'right' }}>{f.t}</span></p>
                    <p style={{ fontFamily:'Manrope', fontSize:12, color:'#e8fff4', margin:0 }}>{f.r}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <h3 style={{ fontFamily:'Space Grotesk', fontWeight:600, fontSize:14, color:'#e8fff4', margin:'0 0 12px' }}>Network & Infrastructure</h3>
              <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                {[
                  { n:'Ethereum Sepolia', c:'#9b8cff' },
                  { n:'IPFS / Filecoin', c:'#38d9f2' },
                  { n:'Chainlink Oracle', c:'#25f29a' },
                  { n:'The Graph Indexer', c:'#9b8cff' }
                ].map(i => (
                  <div key={i.n} style={{ display:'flex', alignItems:'center', gap:12 }}>
                    <div style={{ width:28, height:28, borderRadius:6, background:`${i.c}20`, display:'flex', alignItems:'center', justifyContent:'center' }}>
                      <Database size={14} style={{ color:i.c }} />
                    </div>
                    <div style={{ flex:1 }}>
                      <p style={{ fontFamily:'Manrope', fontWeight:600, fontSize:12, color:'#e8fff4', margin:0 }}>{i.n}</p>
                      <p style={{ fontFamily:'Manrope', fontSize:10, color:'#25f29a', margin:0 }}>● Healthy</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:12 }}>
                <h3 style={{ fontFamily:'Space Grotesk', fontWeight:600, fontSize:14, color:'#e8fff4', margin:0 }}>Audit Logs</h3>
                <span style={{ fontSize:10, color:'#25f29a', display:'flex', alignItems:'center', gap:4 }}>
                  <span style={{ width:6, height:6, borderRadius:'50%', background:'#25f29a', animation:'pulse-dot 2s ease-in-out infinite' }} />
                  Live Feed
                </span>
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                {[
                  { m:'Dr. Elena approved GC-0638', t:'14:10', i:Check, c:'#25f29a' },
                  { m:'License transferred to 0x7bA', t:'13:52', i:Activity, c:'#38d9f2' },
                  { m:'Certificate verified on-chain', t:'13:41', i:Shield, c:'#25f29a' },
                  { m:'Similarity scan completed', t:'12:22', i:Network, c:'#f4b942' },
                ].map((l,i) => (
                  <div key={i} style={{ display:'flex', alignItems:'center', gap:8, borderBottom:'1px solid rgba(56,217,242,0.06)', paddingBottom:8 }}>
                    <l.i size={14} style={{ color:l.c }} />
                    <p style={{ flex:1, margin:0, fontFamily:'Manrope', fontSize:11, color:'#e8fff4', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{l.m}</p>
                    <p style={{ margin:0, fontFamily:'JetBrains Mono', fontSize:10, color:'#8db5a8' }}>{l.t}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>

        {/* ── Right Slide Drawer (Submission Details) ────────────── */}
        {panelOpen && (
          <div style={{ width:360, flexShrink:0, background:'#0c1a22', borderLeft:'1px solid rgba(56,217,242,0.15)', height:'100%', overflowY:'auto', boxShadow:'-10px 0 40px rgba(0,0,0,0.5)', zIndex:100 }} className="animate-fade-in">
            <div style={{ padding:'20px 24px', borderBottom:'1px solid rgba(56,217,242,0.08)' }}>
              <button onClick={() => setPanelOpen(false)} style={{ background:'none', border:'none', color:'#8db5a8', fontSize:13, fontFamily:'Manrope', cursor:'pointer', padding:0, display:'flex', alignItems:'center', gap:4, marginBottom:16 }}>
                ← Back to Queue
              </button>
              
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
                <div>
                  <h3 style={{ fontFamily:'JetBrains Mono', fontWeight:600, fontSize:18, color:'#e8fff4', margin:'0 0 6px' }}>GC-{view?._id?.slice(-4) || '0647'}</h3>
                  <p style={{ fontFamily:'Manrope', fontSize:13, color:'#8db5a8', margin:0 }}>{view?.title || 'Base Edit • Prime Editing'}</p>
                  <p style={{ fontFamily:'JetBrains Mono', fontSize:11, color:'#4d6b62', margin:'4px 0 0' }}>Submitted: Apr 26 14:22 UTC</p>
                </div>
                <div style={{ display:'flex', flexDirection:'column', gap:4, alignItems:'flex-end' }}>
                  <StatusBadge status={view?.status || 'pending_review'} />
                  <span className="badge-red" style={{ fontSize:9 }}>High Priority</span>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div style={{ display:'flex', borderBottom:'1px solid rgba(56,217,242,0.08)' }}>
              {['Overview', 'Provenance', 'Analysis'].map((t, i) => (
                <div key={t} style={{ flex:1, textAlign:'center', padding:'12px 0', fontSize:13, fontFamily:'Manrope', fontWeight:600, color: i===0 ? '#25f29a' : '#8db5a8', borderBottom: i===0 ? '2px solid #25f29a' : 'none', cursor:'pointer' }}>
                  {t}
                </div>
              ))}
            </div>

            <div style={{ padding:24, display:'flex', flexDirection:'column', gap:24 }}>
              
              {/* Researcher */}
              <div>
                <SectionLabel>Researcher</SectionLabel>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, background:'rgba(0,0,0,0.2)', padding:12, borderRadius:8 }}>
                  <div>
                    <p style={{ margin:0, fontFamily:'Manrope', fontWeight:600, fontSize:13, color:'#e8fff4' }}>Dr. Arjun Patel <span className="badge-green" style={{ fontSize:8, padding:'1px 4px' }}>Verified</span></p>
                    <p style={{ margin:0, fontFamily:'Manrope', fontSize:11, color:'#8db5a8' }}>BioGene Labs</p>
                  </div>
                  <div>
                    <p style={{ margin:0, fontFamily:'Manrope', fontSize:11, color:'#4d6b62' }}>Wallet</p>
                    <p style={{ margin:0, fontFamily:'JetBrains Mono', fontSize:11, color:'#38d9f2' }}>0x7bA9...9F2c</p>
                  </div>
                </div>
              </div>

              {/* Summary */}
              <div>
                <SectionLabel>Edit Summary</SectionLabel>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'12px 16px' }}>
                  {[['Target Gene','CEP290'], ['Organism','Homo sapiens'], ['Edit Type','Base Edit'], ['Risk Level','High', '#ff5d6c']].map(([k,v,c]) => (
                    <div key={k}>
                      <p style={{ margin:0, fontFamily:'Manrope', fontSize:11, color:'#4d6b62', marginBottom:2 }}>{k}</p>
                      <p style={{ margin:0, fontFamily:'Manrope', fontWeight:600, fontSize:13, color: c || '#e8fff4' }}>{v}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Scan */}
              <div style={{ background:'rgba(255,93,108,0.05)', border:'1px solid rgba(255,93,108,0.2)', borderRadius:8, padding:16 }}>
                <SectionLabel style={{ padding:0 }}>Similarity Scan</SectionLabel>
                <div style={{ display:'flex', alignItems:'center', gap:16, marginTop:8 }}>
                  <div style={{ width:60, height:60, borderRadius:'50%', border:'4px solid #ff5d6c', display:'flex', alignItems:'center', justifyContent:'center' }}>
                    <p style={{ margin:0, fontFamily:'Space Grotesk', fontWeight:700, fontSize:18, color:'#ff5d6c' }}>87%</p>
                  </div>
                  <div style={{ flex:1 }}>
                    <p style={{ margin:0, fontFamily:'Manrope', fontSize:13, color:'#e8fff4', fontWeight:600 }}>High Risk Match</p>
                    <p style={{ margin:0, fontFamily:'Manrope', fontSize:11, color:'#8db5a8' }}>Close match to GC-2025-0123</p>
                    <button style={{ background:'none', border:'none', color:'#38d9f2', fontSize:11, fontWeight:600, padding:0, marginTop:4, cursor:'pointer' }}>View Report →</button>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div>
                <SectionLabel>Actions</SectionLabel>
                <div style={{ display:'flex', gap:8, marginBottom:12 }}>
                  <button onClick={() => handleAction('approve')} className="btn-primary" style={{ flex:1, justifyContent:'center', padding:'8px', fontSize:13 }}><Check size={14}/> Approve</button>
                  <button onClick={() => setRejecting(view)} className="btn-danger" style={{ flex:1, justifyContent:'center', padding:'8px', fontSize:13 }}><X size={14}/> Reject</button>
                  <button onClick={() => handleAction('flag')} className="btn-secondary" style={{ flex:1, justifyContent:'center', padding:'8px', fontSize:13, color:'#f4b942', borderColor:'rgba(244,185,66,0.3)' }}><Flag size={14}/> Flag</button>
                </div>
                <textarea className="premium-input" placeholder="Add notes, comments, or requisition details..." style={{ width:'100%', minHeight:80, fontSize:13, padding:12 }} />
                <button className="premium-button" style={{ width:'100%', justifyContent:'center', marginTop:12, padding:'10px' }}>Submit Decision 🔒</button>
              </div>

            </div>
          </div>
        )}
      </div>

      <Modal open={Boolean(rejecting)} title="Reject Submission" onClose={() => setRejecting(null)} footer={
        <div style={{ display:'flex', justifyContent:'flex-end', gap:12 }}>
          <button onClick={() => setRejecting(null)} className="btn-secondary">Cancel</button>
          <button onClick={() => handleAction('reject')} className="btn-danger">Confirm Reject</button>
        </div>
      }>
        <textarea className="premium-input" style={{ minHeight: 120, width: '100%' }} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason for rejection (sent to researcher)" />
      </Modal>
    </div>
  );
}

function SectionLabel({ children, style }) {
  return <p style={{ fontFamily:'Manrope', fontSize:10, fontWeight:600, color:'#8db5a8', textTransform:'uppercase', letterSpacing:'0.06em', margin:'0 0 12px', ...style }}>{children}</p>;
}
