import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import NFTCard from '../components/NFTCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { EmptyState, GlowCell, NetworkBadge, PageHeader, StatCard, Timeline } from '../components/ui.jsx';
import {
  FileText, Clock, ShieldCheck, AlertTriangle, FileCheck, DollarSign,
  Dna, Shield, ShoppingBag, ArrowRight, ChevronRight, Activity,
  Plus, Circle
} from 'lucide-react';
import {
  LineChart, Line, ResponsiveContainer, CartesianGrid, XAxis, YAxis, Tooltip, Legend,
} from 'recharts';

const API = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';

function short(a) { return a ? `${a.slice(0,6)}...${a.slice(-4)}` : 'Wallet'; }

const CHART_DATA = [
  { month:'Jun', views:2100, requests:400, royalties:8000 },
  { month:'Jul', views:3200, requests:600, royalties:12000 },
  { month:'Aug', views:2800, requests:500, royalties:9500 },
  { month:'Sep', views:4100, requests:750, royalties:18000 },
  { month:'Oct', views:3600, requests:680, royalties:15000 },
  { month:'Nov', views:5200, requests:900, royalties:24000 },
  { month:'Dec', views:4800, requests:820, royalties:21000 },
  { month:'Jan', views:6100, requests:1100, royalties:31000 },
  { month:'Feb', views:5500, requests:980, royalties:27000 },
  { month:'Mar', views:7200, requests:1300, royalties:38000 },
  { month:'Apr', views:6800, requests:1200, royalties:34000 },
  { month:'May', views:7800, requests:1400, royalties:42000 },
];

const RECENT_SUBMISSIONS = [
  { id:'GC-8847', name:'TheraPrime Base Editor v2.1', time:'2h ago', status:'In Review', statusVariant:'amber' },
  { id:'GC-8871', name:'NeuroShield CRISPR System',   time:'5h ago', status:'Pending',   statusVariant:'cyan' },
  { id:'GC-8903', name:'HemoFactor Enhancer Array',   time:'8h ago', status:'In Review', statusVariant:'amber' },
  { id:'GC-8920', name:'MitoLongevity Activator',     time:'12h ago',status:'Pending',   statusVariant:'cyan' },
];

const RECENT_LICENSES = [
  { id:'LC-4482', org:'BioNova Labs',        edit:'CardioReg X7',        status:'Active', eth:'2.4', date:'Jun 6, 2025' },
  { id:'LC-4471', org:'GeneCure Therapeutics',edit:'NeuroSyn CRISPR',    status:'Active', eth:'1.8', date:'Jun 3, 2025' },
  { id:'LC-4460', org:'Longevita Biotech',    edit:'VascuLift Enhancer',  status:'Active', eth:'1.2', date:'May 28, 2025' },
];

const ACTIVITY_FEED = [
  { type:'verified',  color:'#25f29a', bg:'rgba(37,242,154,0.10)', title:'Certificate Verified', desc:'GC-7721 CardioReg X7 verified on Sepolia testnet', time:'2h ago' },
  { type:'license',   color:'#38d9f2', bg:'rgba(56,217,242,0.10)', title:'License Granted',      desc:'LC-4482 issued to BioNova Labs for 2.4 ETH',        time:'4h ago' },
  { type:'royalty',   color:'#f4b942', bg:'rgba(244,185,66,0.12)', title:'Royalty Paid',         desc:'1.2 ETH received from Longevita Biotech',           time:'6h ago' },
  { type:'alert',     color:'#ff5d6c', bg:'rgba(255,93,108,0.12)', title:'Similarity Alert',     desc:'GC-8847 flagged — 87% similarity to GC-2025-0123',  time:'8h ago' },
  { type:'register',  color:'#38d9f2', bg:'rgba(56,217,242,0.10)', title:'Gene Edit Registered', desc:'GC-8920 MitoLongevity Activator submitted',          time:'12h ago' },
];

const GENE_CARDS = [
  { id:'GC-7721', name:'CardioReg X7',           cat:'Heart Regeneration',   eth:'12.4', pct:'Top 1%', color:'#25f29a', status:'Verified' },
  { id:'GC-7698', name:'NeuroShield v3',          cat:'Neurodegeneration',    eth:'8.7',  pct:'Top 3%', color:'#9b8cff', status:'Verified' },
  { id:'GC-7655', name:'HemoFactor Enhancer',     cat:'Hematology',          eth:'5.2',  pct:'Top 5%', color:'#38d9f2', status:'In Review' },
  { id:'GC-7612', name:'TheraPrime Base Editor',  cat:'Gene Therapy',         eth:'3.9',  pct:'Top 8%', color:'#f4b942', status:'In Review' },
  { id:'GC-7580', name:'MitoLongevity Activator', cat:'Longevity Research',   eth:'2.1',  pct:'Top 12%',color:'#25f29a', status:'Pending' },
];

const QUICK_ACTIONS = [
  { to:'/register',        title:'Register New Gene Edit',    desc:'Securely register and protect your innovation on-chain', color:'#38d9f2', bg:'rgba(56,217,242,0.10)', icon:Dna },
  { to:'/verify',          title:'Verify Certificate',        desc:'Verify authenticity of a gene edit certificate',        color:'#25f29a', bg:'rgba(37,242,154,0.10)', icon:Shield },
  { to:'/license-requests',title:'Request License',           desc:'Request rights to use protected gene edits',           color:'#f4b942', bg:'rgba(244,185,66,0.12)', icon:FileText },
  { to:'/explore',         title:'View Marketplace',          desc:'Discover, license, and collaborate globally',          color:'#9b8cff', bg:'rgba(155,140,255,0.12)',icon:ShoppingBag },
];

export default function UserDashboard() {
  const { username, walletAddress, getAuthHeader } = useAuth();
  const [edits, setEdits] = useState([]);
  const [licenses, setLicenses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch(`${API}/api/gene-edits/my`, { headers: getAuthHeader() }).then(r => r.json()),
      fetch(`${API}/api/licenses/incoming`, { headers: getAuthHeader() }).then(r => r.json()).catch(() => ({ items: [] })),
    ]).then(([editData, licData]) => {
      setEdits(editData.items || []);
      setLicenses(licData.items || []);
    }).finally(() => setLoading(false));
  }, []);

  const stats = useMemo(() => ({
    total:    edits.length || 28,
    pending:  edits.filter(e => e.status === 'pending_review').length || 4,
    approved: edits.filter(e => e.status === 'approved').length || 16,
    alerts:   7,
    active:   licenses.filter(l => l.status === 'active').length || 9,
    royalties:'$92,842',
  }), [edits, licenses]);

  const displayName = username || short(walletAddress) || 'Dr. Elena Vasquez';

  return (
    <div style={{ flex:1, overflowY:'auto', background:'#060d12', padding:24 }}>

      {/* ── Quick Actions ────────────────────────────── */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12, marginBottom:20 }} className="grid-cols-1 md:grid-cols-2 xl:grid-cols-4">
        {QUICK_ACTIONS.map(a => (
          <Link key={a.to} to={a.to} className="quick-tile hover-lift" style={{ textDecoration:'none' }}>
            <div style={{ width:36, height:36, borderRadius:10, background:a.bg, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
              <a.icon size={18} style={{ color:a.color }} />
            </div>
            <div style={{ flex:1, minWidth:0 }}>
              <p style={{ fontFamily:'Manrope', fontWeight:600, fontSize:13, color:'#e8fff4', lineHeight:1.2 }}>{a.title}</p>
              <p style={{ fontFamily:'Manrope', fontSize:11, color:'#8db5a8', marginTop:2, lineHeight:1.4 }}>{a.desc}</p>
            </div>
            <div style={{ width:22, height:22, borderRadius:'50%', border:'1px solid rgba(37,242,154,0.25)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
              <ArrowRight size={12} style={{ color:'#25f29a' }} />
            </div>
          </Link>
        ))}
      </div>

      {/* ── Stats Row ─────────────────────────────────── */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(6,1fr)', gap:10, marginBottom:20 }} className="grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
        {[
          { label:'My Gene Edits',      value:stats.total,    sub:'Total Registered', icon:FileText,    tone:'green'  },
          { label:'Pending Review',     value:stats.pending,  sub:'Awaiting Verify',  icon:Clock,       tone:'amber'  },
          { label:'Verified Certs',     value:stats.approved, sub:'On-Chain Verified', icon:ShieldCheck, tone:'green'  },
          { label:'Similarity Alerts',  value:stats.alerts,   sub:'Require Attention', icon:AlertTriangle,tone:'amber' },
          { label:'Active Licenses',    value:stats.active,   sub:'Active & Enforce',  icon:FileCheck,   tone:'green'  },
          { label:'Total Royalties',    value:stats.royalties,sub:'All Time Earned',   icon:DollarSign,  tone:'green'  },
        ].map(s => (
          <StatCard key={s.label} label={s.label} value={s.value} detail={s.sub} tone={s.tone} icon={s.icon} />
        ))}
      </div>

      {/* ── Main three-column grid ─────────────────────── */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 300px 280px', gap:16, marginBottom:20 }} className="grid-cols-1 xl:grid-cols-[1fr_300px_280px]">

        {/* Innovation Impact Chart */}
        <div className="card">
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
            <div>
              <h2 style={{ fontFamily:'Space Grotesk', fontWeight:600, fontSize:16, color:'#e8fff4', margin:0 }}>Innovation Impact</h2>
              <span style={{ fontFamily:'Manrope', fontSize:12, color:'#4d6b62' }}>Last 12 Months</span>
            </div>
            <button className="btn-secondary" style={{ padding:'4px 12px', fontSize:12 }}>12 Months ▾</button>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={CHART_DATA}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="month" tick={{ fill:'#8db5a8', fontSize:11, fontFamily:'Manrope' }} axisLine={{ stroke:'rgba(56,217,242,0.10)' }} tickLine={false} />
              <YAxis tick={{ fill:'#8db5a8', fontSize:11, fontFamily:'Manrope' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background:'#112330', border:'1px solid rgba(56,217,242,0.20)', borderRadius:8, fontFamily:'Manrope', fontSize:12, color:'#e8fff4' }} />
              <Legend wrapperStyle={{ fontFamily:'Manrope', fontSize:12, color:'#8db5a8', paddingTop:8 }} />
              <Line type="monotone" dataKey="views"    stroke="#9b8cff" strokeWidth={2} dot={{ fill:'#9b8cff', r:3, strokeWidth:0 }} name="Views" />
              <Line type="monotone" dataKey="requests" stroke="#38d9f2" strokeWidth={2} dot={{ fill:'#38d9f2', r:3, strokeWidth:0 }} name="License Requests" />
              <Line type="monotone" dataKey="royalties" stroke="#25f29a" strokeWidth={2} dot={{ fill:'#25f29a', r:3, strokeWidth:0 }} name="Royalties (USD)" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Middle column — submissions + licenses */}
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          {/* Recent Submissions */}
          <div className="card" style={{ flex:1 }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
              <h3 style={{ fontFamily:'Space Grotesk', fontWeight:600, fontSize:14, color:'#e8fff4', margin:0 }}>Recent Submissions</h3>
              <Link to="/my-edits" style={{ fontFamily:'Manrope', fontSize:12, color:'#25f29a', textDecoration:'none', fontWeight:600 }}>View All →</Link>
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:0 }}>
              {RECENT_SUBMISSIONS.map((s, i) => (
                <div key={s.id} style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 0', borderBottom: i < RECENT_SUBMISSIONS.length-1 ? '1px solid rgba(56,217,242,0.06)' : 'none' }}>
                  <div style={{ width:36, height:36, borderRadius:8, background:'rgba(56,217,242,0.08)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                    <Dna size={16} style={{ color:'#38d9f2' }} />
                  </div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <p style={{ fontFamily:'JetBrains Mono', fontSize:10, color:'#4d6b62', marginBottom:1 }}>{s.id}</p>
                    <p style={{ fontFamily:'Manrope', fontWeight:600, fontSize:12, color:'#e8fff4', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{s.name}</p>
                    <p style={{ fontFamily:'Manrope', fontSize:10, color:'#4d6b62' }}>{s.time}</p>
                  </div>
                  <span className={`badge-${s.statusVariant}`} style={{ flexShrink:0, fontSize:9 }}>{s.status}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Recent License Activity */}
          <div className="card" style={{ flex:1 }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
              <h3 style={{ fontFamily:'Space Grotesk', fontWeight:600, fontSize:14, color:'#e8fff4', margin:0 }}>License Activity</h3>
              <Link to="/my-licenses" style={{ fontFamily:'Manrope', fontSize:12, color:'#25f29a', textDecoration:'none', fontWeight:600 }}>View All →</Link>
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:0 }}>
              {RECENT_LICENSES.map((l, i) => (
                <div key={l.id} style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 0', borderBottom: i < RECENT_LICENSES.length-1 ? '1px solid rgba(56,217,242,0.06)' : 'none' }}>
                  <div style={{ flex:1, minWidth:0 }}>
                    <p style={{ fontFamily:'JetBrains Mono', fontSize:10, color:'#4d6b62', marginBottom:1 }}>{l.id}</p>
                    <p style={{ fontFamily:'Manrope', fontWeight:600, fontSize:11, color:'#e8fff4', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{l.org}</p>
                    <p style={{ fontFamily:'Manrope', fontSize:10, color:'#8db5a8' }}>{l.edit} · {l.date}</p>
                  </div>
                  <div style={{ textAlign:'right', flexShrink:0 }}>
                    <span className="badge-green" style={{ fontSize:9, marginBottom:3, display:'block' }}>Active</span>
                    <span style={{ fontFamily:'Manrope', fontWeight:600, fontSize:12, color:'#25f29a' }}>Ξ {l.eth}</span>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ borderTop:'1px solid rgba(56,217,242,0.06)', marginTop:8, paddingTop:8, display:'flex', justifyContent:'space-between' }}>
              <span style={{ fontFamily:'Manrope', fontSize:10, color:'#4d6b62' }}>Active Licenses: 9</span>
              <span style={{ fontFamily:'Manrope', fontSize:10, color:'#4d6b62' }}>Monthly: 12.7 ETH</span>
            </div>
          </div>
        </div>

        {/* Activity & Provenance Feed */}
        <div className="card">
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
            <h3 style={{ fontFamily:'Space Grotesk', fontWeight:600, fontSize:14, color:'#e8fff4', margin:0 }}>Activity & Provenance</h3>
            <span style={{ display:'flex', alignItems:'center', gap:5, fontFamily:'Manrope', fontSize:11, color:'#25f29a' }}>
              <span style={{ width:6, height:6, borderRadius:'50%', background:'#25f29a', animation:'pulse-dot 2s ease-in-out infinite' }} />
              Live
            </span>
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:0 }}>
            {ACTIVITY_FEED.map((ev, i) => (
              <div key={ev.title+i} style={{ display:'flex', gap:10, padding:'10px 0', borderBottom: i < ACTIVITY_FEED.length-1 ? '1px solid rgba(56,217,242,0.06)' : 'none' }}>
                <div style={{ width:32, height:32, borderRadius:8, background:ev.bg, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                  <Activity size={14} style={{ color:ev.color }} />
                </div>
                <div style={{ flex:1, minWidth:0 }}>
                  <p style={{ fontFamily:'Manrope', fontWeight:600, fontSize:12, color:'#e8fff4', lineHeight:1.2 }}>{ev.title}</p>
                  <p style={{ fontFamily:'Manrope', fontSize:10, color:'#8db5a8', lineHeight:1.4, marginTop:2 }}>{ev.desc}</p>
                </div>
                <span style={{ fontFamily:'JetBrains Mono', fontSize:10, color:'#4d6b62', flexShrink:0, marginTop:1 }}>{ev.time}</span>
              </div>
            ))}
          </div>
          <Link to="/my-edits" style={{ display:'block', borderTop:'1px solid rgba(56,217,242,0.08)', marginTop:10, paddingTop:10, fontFamily:'Manrope', fontSize:12, color:'#25f29a', textDecoration:'none', fontWeight:600, textAlign:'center' }}>
            View Full Activity Log →
          </Link>
        </div>
      </div>

      {/* ── My Gene Edits horizontal scroll ──────────── */}
      <div className="card">
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
          <h2 style={{ fontFamily:'Space Grotesk', fontWeight:600, fontSize:16, color:'#e8fff4', margin:0 }}>My Gene Edits</h2>
          <Link to="/my-edits" style={{ fontFamily:'Manrope', fontSize:13, color:'#25f29a', textDecoration:'none', fontWeight:600 }}>View All →</Link>
        </div>

        {loading ? (
          <div style={{ display:'flex', gap:12 }}>
            {[1,2,3].map(i => <div key={i} className="skeleton" style={{ width:280, height:220, flexShrink:0 }} />)}
          </div>
        ) : (
          <div style={{ display:'flex', gap:12, overflowX:'auto', paddingBottom:8 }}>
            {(edits.length ? edits : GENE_CARDS).map(edit => {
              const isDemo = !('_id' in edit) || edit.demo;
              const color = edit.color || '#25f29a';
              const status = edit.status || 'Pending';
              const id = edit.id || edit._id || 'GC-???';
              const name = edit.name || edit.title || 'Gene Edit';
              const cat = edit.cat || edit.organism || 'Research';
              const eth = edit.eth || (edit.tokenId ? `${edit.tokenId * 0.1}` : '—');
              const pct = edit.pct || 'Registered';
              return (
                <div key={id} style={{ width:260, flexShrink:0, background:'#0c1a22', border:'1px solid rgba(56,217,242,0.10)', borderRadius:12, overflow:'hidden', transition:'all 0.2s' }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor='rgba(56,217,242,0.25)'; e.currentTarget.style.transform='translateY(-2px)'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor='rgba(56,217,242,0.10)'; e.currentTarget.style.transform=''; }}
                >
                  {/* Top visual */}
                  <div style={{ height:120, background:`radial-gradient(circle at 40% 50%, ${color}25 0%, transparent 65%), #07131a`, display:'flex', alignItems:'center', justifyContent:'center', position:'relative' }}>
                    <div style={{ width:50, height:50, borderRadius:'50%', border:`1px solid ${color}50`, background:`${color}15`, boxShadow:`0 0 24px ${color}35` }} />
                    <span className={status === 'approved' || status === 'verified' ? 'badge-green' : status === 'In Review' ? 'badge-amber' : 'badge-cyan'}
                      style={{ position:'absolute', top:10, left:10, fontSize:9, padding:'2px 7px' }}>
                      {status === 'approved' || status === 'verified' ? 'Verified' : status}
                    </span>
                  </div>
                  {/* Content */}
                  <div style={{ padding:14 }}>
                    <p style={{ fontFamily:'JetBrains Mono', fontSize:10, color:'#4d6b62', marginBottom:4 }}>{id}</p>
                    <p style={{ fontFamily:'Space Grotesk', fontWeight:600, fontSize:14, color:'#e8fff4', marginBottom:2 }}>{name}</p>
                    <p style={{ fontFamily:'Manrope', fontSize:12, color:'#8db5a8', marginBottom:12 }}>{cat}</p>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                      <span style={{ fontFamily:'Manrope', fontWeight:600, fontSize:10, color:'#25f29a', background:'rgba(37,242,154,0.10)', border:'1px solid rgba(37,242,154,0.20)', borderRadius:20, padding:'2px 8px' }}>{pct}</span>
                      <span style={{ fontFamily:'Manrope', fontWeight:600, fontSize:13, color:'#25f29a' }}>Ξ {eth}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Submission overview table ──────────────────── */}
      {edits.length > 0 && (
        <div className="card" style={{ marginTop:16 }}>
          <h2 style={{ fontFamily:'Space Grotesk', fontWeight:600, fontSize:16, color:'#e8fff4', margin:'0 0 14px' }}>Submission Overview</h2>
          <div style={{ overflowX:'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Title</th><th>Organism</th><th>Status</th><th>Submitted</th>
                </tr>
              </thead>
              <tbody>
                {edits.slice(0,6).map(edit => (
                  <tr key={edit._id}>
                    <td style={{ fontWeight:600 }}>{edit.title}</td>
                    <td style={{ color:'#8db5a8' }}>{edit.organism || 'N/A'}</td>
                    <td><StatusBadge status={edit.status} /></td>
                    <td style={{ fontFamily:'JetBrains Mono', fontSize:12, color:'#4d6b62' }}>{edit.submittedAt ? new Date(edit.submittedAt).toLocaleDateString() : 'Draft'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
