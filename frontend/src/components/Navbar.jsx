import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useWeb3 } from '../context/Web3Context.jsx';
import {
  Bell, Wallet, CheckCircle, Search, HelpCircle, Mail,
} from 'lucide-react';

function short(addr) {
  return addr ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : '';
}

// ─── DNA logo icon ─────────────────────────────────────────────────────────────
function DnaLogo() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
      <circle cx="13" cy="13" r="12" stroke="url(#dnag)" strokeWidth="1.5" fill="rgba(37,242,154,0.08)" />
      <path d="M9 7 Q13 10 17 7 M9 19 Q13 16 17 19 M9 7 Q8 13 9 19 M17 7 Q18 13 17 19" stroke="url(#dnag2)" strokeWidth="1.5" strokeLinecap="round" fill="none"/>
      <defs>
        <linearGradient id="dnag" x1="0" y1="0" x2="26" y2="26">
          <stop stopColor="#38d9f2"/><stop offset="1" stopColor="#25f29a"/>
        </linearGradient>
        <linearGradient id="dnag2" x1="0" y1="0" x2="26" y2="26">
          <stop stopColor="#25f29a"/><stop offset="1" stopColor="#9b8cff"/>
        </linearGradient>
      </defs>
    </svg>
  );
}

export default function Navbar() {
  const { isAuthenticated, role, email, username, logout } = useAuth();
  const { walletAddress, ethBalance, isConnecting, connectWallet, disconnectWallet } = useWeb3();

  const signOut = () => {
    if (role === 'researcher') disconnectWallet();
    else logout();
  };

  return (
    <nav style={{
      height: 60,
      background: 'rgba(6,13,18,0.92)',
      backdropFilter: 'blur(16px)',
      borderBottom: '1px solid rgba(56,217,242,0.08)',
      position: 'sticky',
      top: 0,
      zIndex: 50,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 24px',
      flexShrink: 0,
    }}>
      {/* Logo */}
      <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
        <DnaLogo />
        <span style={{ fontFamily: 'Space Grotesk', fontWeight: 700, fontSize: 18, color: '#e8fff4', letterSpacing: '-0.01em' }}>
          GENE<span style={{ color: '#25f29a' }}>CHAIN</span>
        </span>
      </Link>

      {/* Center nav links — public only */}
      {!isAuthenticated && (
        <div className="hidden lg:flex items-center gap-6">
          {[
            ['/explore', 'Registry'],
            ['/verify', 'Verify'],
            ['/researchers', 'Researchers'],
            ['/institutions', 'Institutions'],
            ['/admin-contact', 'Contact'],
          ].map(([to, label]) => (
            <Link key={to} to={to} style={{ fontFamily: 'Manrope', fontWeight: 500, fontSize: 14, color: '#8db5a8', textDecoration: 'none', transition: 'color 0.15s' }}
              onMouseEnter={e => e.target.style.color = '#e8fff4'}
              onMouseLeave={e => e.target.style.color = '#8db5a8'}
            >{label}</Link>
          ))}
        </div>
      )}

      {/* Authenticated — search bar */}
      {isAuthenticated && (
        <div className="hidden md:flex items-center gap-2" style={{
          flex: 1, maxWidth: 480, margin: '0 24px',
          background: 'rgba(6,13,18,0.6)',
          border: '1px solid rgba(56,217,242,0.12)',
          borderRadius: 8,
          padding: '0 12px',
          height: 36,
        }}>
          <Search size={15} style={{ color: '#4d6b62', flexShrink: 0 }} />
          <input
            placeholder="Search gene edits, certificates, licenses..."
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              fontFamily: 'Manrope',
              fontSize: 13,
              color: '#e8fff4',
              padding: 0,
            }}
          />
          <span style={{ fontFamily: 'JetBrains Mono', fontSize: 11, color: '#4d6b62', background: 'rgba(255,255,255,0.05)', borderRadius: 4, padding: '2px 6px' }}>⌘K</span>
        </div>
      )}

      {/* Right side */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {!isAuthenticated ? (
          <>
            {/* Sepolia verified badge */}
            <span style={{
              background: 'rgba(37,242,154,0.10)',
              border: '1px solid rgba(37,242,154,0.25)',
              color: '#25f29a',
              borderRadius: 20,
              padding: '5px 14px',
              fontSize: 12,
              fontFamily: 'Manrope',
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }} className="hidden sm:flex">
              <CheckCircle size={12} />
              Sepolia Verified
            </span>
            <Link to="/login" style={{ fontFamily: 'Manrope', fontWeight: 500, fontSize: 13, color: '#8db5a8', textDecoration: 'none' }} className="hidden sm:inline">
              Admin
            </Link>
            <button
              onClick={() => connectWallet(true)}
              disabled={isConnecting}
              className="btn-wallet"
              style={{ fontSize: 13, padding: '8px 16px' }}
            >
              <Wallet size={14} />
              {isConnecting ? 'Connecting...' : 'Connect Wallet'}
            </button>
          </>
        ) : role === 'admin' ? (
          <>
            <span className="badge-purple">Admin</span>
            <span className="hidden sm:inline" style={{ fontSize: 13, color: '#8db5a8', fontFamily: 'Manrope' }}>{email}</span>
            <button onClick={signOut} className="btn-secondary" style={{ padding: '6px 14px', fontSize: 13 }}>Logout</button>
          </>
        ) : (
          <>
            <button className="relative" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#8db5a8', padding: 4 }}>
              <Bell size={18} />
              <span style={{ position: 'absolute', top: 0, right: 0, width: 14, height: 14, background: '#f4b942', borderRadius: '50%', fontSize: 9, fontWeight: 700, color: '#060d12', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>3</span>
            </button>
            <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#8db5a8', padding: 4 }}><Mail size={18} /></button>
            <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#8db5a8', padding: 4 }}><HelpCircle size={18} /></button>
            <span style={{
              background: 'rgba(37,242,154,0.10)',
              border: '1px solid rgba(37,242,154,0.25)',
              color: '#25f29a',
              borderRadius: 20,
              padding: '4px 12px',
              fontSize: 12,
              fontFamily: 'Manrope',
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              gap: 5,
            }} className="hidden sm:flex">
              <CheckCircle size={11} />
              Sepolia
            </span>
            {walletAddress && (
              <span className="hidden sm:inline" style={{ fontFamily: 'JetBrains Mono', fontSize: 12, color: '#38d9f2', background: 'rgba(56,217,242,0.06)', borderRadius: 6, padding: '4px 8px' }}>
                {ethBalance || '0.00'} ETH
              </span>
            )}
            <button onClick={signOut} className="btn-secondary" style={{ padding: '6px 14px', fontSize: 13 }}>Disconnect</button>
          </>
        )}
      </div>
    </nav>
  );
}
