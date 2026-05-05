import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import {
  LayoutDashboard, Dna, Award, AlertTriangle, FileText,
  Grid, BarChart2, Users, FolderOpen, Settings,
  Home, List, Flag, Shield, Scale, Database,
  Building, UserCheck, Puzzle, Code2, Activity,
  Network, FileBarChart, Globe, ClipboardList,
  Lock, ChevronRight, Wifi
} from 'lucide-react';

// ─── User sidebar links ────────────────────────────────────────────────────────
const USER_LINKS = [
  { to: '/dashboard',         label: 'Dashboard',          icon: LayoutDashboard },
  { to: '/my-edits',          label: 'My Gene Edits',      icon: Dna },
  { to: '/verify',            label: 'Certificates',        icon: Award },
  { to: '/my-licenses',       label: 'License Activity',   icon: FileText },
  { to: '/explore',           label: 'Marketplace',        icon: Globe },
  { to: '/register',          label: 'Register Edit',      icon: Puzzle },
  { to: '/license-requests',  label: 'License Requests',   icon: Scale },
  { to: '/researchers',       label: 'Collaborators',      icon: Users },
  { to: '/profile',           label: 'Profile & Settings', icon: Settings },
  { to: '/admin-contact',     label: 'Contact Admin',      icon: ClipboardList },
];

// ─── Admin sidebar links ────────────────────────────────────────────────────────
const ADMIN_SECTIONS = [
  {
    label: 'Core Modules',
    links: [
      { to: '/admin',                              label: 'Control Center',   icon: LayoutDashboard, end: true },
      { to: '/admin/all-edits',                    label: 'Submissions',      icon: List,  badge: '18' },
      { to: '/admin/flagged',                      label: 'Review Queue',     icon: Flag,  badge: '7' },
      { to: '/admin/certificate-verification',     label: 'Certificates',     icon: Shield },
      { to: '/admin/license-agreements',           label: 'Licenses',         icon: Scale },
      { to: '/admin/integrity-inspector',          label: 'Compliance',       icon: Database },
      { to: '/admin/flagged',                      label: 'Flagged Records',  icon: AlertTriangle, badge: '3' },
    ]
  },
  {
    label: 'Management',
    links: [
      { to: '/admin/institutions',       label: 'Institutions',       icon: Building },
      { to: '/researchers',              label: 'Researchers',        icon: UserCheck },
      { to: '/admin/integrity-inspector',label: 'API & Integrations', icon: Code2 },
      { to: '/admin/stats',              label: 'Smart Contracts',    icon: Network },
    ]
  },
  {
    label: 'Analytics',
    links: [
      { to: '/admin/similarity-reports', label: 'Similarity Scans',  icon: Activity },
      { to: '/admin/stats',              label: 'Risk Intelligence',  icon: BarChart2 },
      { to: '/admin/all-edits',          label: 'Network Activity',   icon: Wifi },
      { to: '/admin/stats',              label: 'Reports',            icon: FileBarChart },
    ]
  },
];

// ─── Nav item ─────────────────────────────────────────────────────────────────
function SideNavItem({ to, label, icon: Icon, badge, end = false }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `nav-item ${isActive ? 'active' : ''}`
      }
    >
      {({ isActive }) => (
        <>
          {Icon && <Icon size={16} style={{ flexShrink: 0, opacity: isActive ? 1 : 0.7 }} />}
          <span className="flex-1 text-sm">{label}</span>
          {badge && (
            <span style={{ background: 'rgba(244,185,66,0.20)', color: '#f4b942', fontSize: 11, fontWeight: 600, borderRadius: 10, padding: '1px 7px', fontFamily: 'Manrope' }}>
              {badge}
            </span>
          )}
        </>
      )}
    </NavLink>
  );
}

export default function Sidebar() {
  const { isAuthenticated, role, username, walletAddress, logout, disconnectWallet } = useAuth();
  if (!isAuthenticated) return null;

  const isAdmin = role === 'admin';
  const signOut = () => isAdmin ? logout() : disconnectWallet?.();
  const displayName = username || (walletAddress ? `${walletAddress.slice(0,6)}...${walletAddress.slice(-4)}` : 'Researcher');

  return (
    <aside style={{
      width: 240,
      flexShrink: 0,
      background: '#0c1a22',
      borderRight: '1px solid rgba(56,217,242,0.08)',
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      overflowY: 'auto',
    }} className="hidden md:flex">

      {/* User profile block (researcher) */}
      {!isAdmin && (
        <div style={{ padding: '16px', borderBottom: '1px solid rgba(56,217,242,0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <div style={{
              width: 40, height: 40, borderRadius: '50%',
              background: 'linear-gradient(135deg, rgba(37,242,154,0.3), rgba(56,217,242,0.2))',
              border: '2px solid rgba(37,242,154,0.3)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 14, fontWeight: 700, color: '#25f29a', fontFamily: 'Space Grotesk',
              flexShrink: 0,
            }}>
              {displayName.slice(0,1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p style={{ fontFamily: 'Space Grotesk', fontWeight: 600, fontSize: 13, color: '#e8fff4', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {displayName}
              </p>
              <p style={{ fontSize: 11, color: '#25f29a', display: 'flex', alignItems: 'center', gap: 3, marginTop: 2 }}>
                <span style={{ fontSize: 10 }}>✓</span> Verified Researcher
              </p>
            </div>
          </div>
          {walletAddress && (
            <div style={{ fontFamily: 'JetBrains Mono', fontSize: 10, color: '#4d6b62', background: 'rgba(56,217,242,0.04)', borderRadius: 6, padding: '3px 8px' }}>
              GC-{walletAddress.slice(2,8).toUpperCase()}
            </div>
          )}
        </div>
      )}

      {/* Admin label */}
      {isAdmin && (
        <div style={{ padding: '12px 16px', borderBottom: '1px solid rgba(56,217,242,0.08)' }}>
          <p style={{ fontFamily: 'Manrope', fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#4d6b62' }}>
            Admin Control Center
          </p>
        </div>
      )}

      {/* Nav links */}
      <div style={{ flex: 1, padding: '8px 8px', overflowY: 'auto' }}>
        {isAdmin ? (
          ADMIN_SECTIONS.map(section => (
            <div key={section.label}>
              <p style={{ fontSize: 10, fontFamily: 'Manrope', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#4d6b62', padding: '14px 8px 4px' }}>
                {section.label}
              </p>
              {section.links.map(link => (
                <SideNavItem key={link.label + link.to} {...link} />
              ))}
            </div>
          ))
        ) : (
          <div className="space-y-0.5">
            {USER_LINKS.map(link => (
              <SideNavItem key={link.to} {...link} end={link.to === '/dashboard'} />
            ))}
          </div>
        )}
      </div>

      {/* Network status block */}
      <div style={{ borderTop: '1px solid rgba(56,217,242,0.08)', padding: '12px 16px' }}>
        <p style={{ fontFamily: 'Manrope', fontWeight: 600, fontSize: 12, color: '#e8fff4', marginBottom: 6 }}>GeneChain Network</p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#25f29a', boxShadow: '0 0 6px rgba(37,242,154,0.8)' }} />
          <span style={{ fontSize: 11, color: '#4d6b62', fontFamily: 'Manrope' }}>Block Height · </span>
          <span style={{ fontSize: 11, color: '#8db5a8', fontFamily: 'JetBrains Mono' }}>18,974,312</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#25f29a', animation: 'pulse-dot 2s ease-in-out infinite' }} />
          <span style={{ fontSize: 11, color: '#25f29a', fontFamily: 'Manrope' }}>Network Healthy</span>
        </div>
      </div>

      {/* Plan card */}
      <div style={{ margin: '0 10px 10px', borderRadius: 10, padding: 12, background: 'linear-gradient(135deg, rgba(37,242,154,0.08), rgba(56,217,242,0.06))', border: '1px solid rgba(37,242,154,0.15)' }}>
        <p style={{ fontFamily: 'Space Grotesk', fontWeight: 700, fontSize: 11, color: '#25f29a', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 2 }}>
          {isAdmin ? 'Admin Access' : 'GeneChain Pro'}
        </p>
        <p style={{ fontFamily: 'Manrope', fontSize: 11, color: '#8db5a8', marginBottom: 8 }}>
          {isAdmin ? 'Full Control Access' : 'Researcher Plan · Renews Jun 2025'}
        </p>
        <button onClick={signOut} style={{ width: '100%', background: 'transparent', border: '1px solid rgba(37,242,154,0.25)', color: '#25f29a', borderRadius: 7, padding: '6px 10px', fontFamily: 'Manrope', fontWeight: 600, fontSize: 11, cursor: 'pointer' }}>
          {isAdmin ? 'Logout' : 'Disconnect Wallet'}
        </button>
      </div>
    </aside>
  );
}
