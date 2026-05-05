import { Link } from 'react-router-dom';

// ─── Shared badge classes ────────────────────────────────────────────────────
export function Badge({ variant = 'green', children, className = '' }) {
  const cls = {
    green:  'badge-green',
    amber:  'badge-amber',
    red:    'badge-red',
    cyan:   'badge-cyan',
    purple: 'badge-purple',
  };
  return <span className={`${cls[variant] || 'badge-green'} ${className}`}>{children}</span>;
}

// ─── Page header ─────────────────────────────────────────────────────────────
export function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <header className="animate-slide-up mb-6">
      {eyebrow && (
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.28em]" style={{ color: '#25f29a', fontFamily: 'Manrope' }}>
          {eyebrow}
        </p>
      )}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div className="max-w-3xl">
          <h1 className="text-3xl font-bold tracking-tight" style={{ fontFamily: 'Space Grotesk', color: '#e8fff4' }}>
            {title}
          </h1>
          {description && (
            <p className="mt-2 text-sm leading-6" style={{ color: '#8db5a8' }}>{description}</p>
          )}
        </div>
        {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
      </div>
    </header>
  );
}

// ─── Stat card ────────────────────────────────────────────────────────────────
const TONE_ICON_BG = {
  green:  'rgba(37,242,154,0.10)',
  cyan:   'rgba(56,217,242,0.10)',
  amber:  'rgba(244,185,66,0.12)',
  red:    'rgba(255,93,108,0.12)',
  purple: 'rgba(155,140,255,0.12)',
};
const TONE_ICON_COLOR = {
  green:  '#25f29a',
  cyan:   '#38d9f2',
  amber:  '#f4b942',
  red:    '#ff5d6c',
  purple: '#9b8cff',
};

export function StatCard({ label, value, detail, tone = 'green', demo, icon: Icon }) {
  const iconBg    = TONE_ICON_BG[tone]    || TONE_ICON_BG.green;
  const iconColor = TONE_ICON_COLOR[tone] || TONE_ICON_COLOR.green;
  return (
    <div className="stat-card hover-lift">
      <div className="flex items-start gap-3">
        {Icon && (
          <div style={{ background: iconBg, borderRadius: 10, width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Icon size={20} style={{ color: iconColor }} />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="stat-label">{label}</div>
          <div className="stat-value mt-1">{value ?? '—'}</div>
          {detail && <div className="stat-sublabel mt-1">{detail}</div>}
          {demo && <span className="mt-1 inline-block rounded text-[10px] uppercase tracking-wider" style={{ color: '#4d6b62' }}>Demo</span>}
        </div>
      </div>
    </div>
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────
export function EmptyState({ title, description, action, demo }) {
  return (
    <div className="surface-card p-10 text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl" style={{ background: 'rgba(37,242,154,0.10)', border: '1px solid rgba(37,242,154,0.2)' }}>
        <span style={{ fontFamily: 'Space Grotesk', fontWeight: 700, fontSize: 18, color: '#25f29a' }}>GC</span>
      </div>
      {demo && <div className="mb-2 text-xs font-bold uppercase tracking-wider" style={{ color: '#38d9f2' }}>Demo preview</div>}
      <h3 className="text-lg font-bold" style={{ fontFamily: 'Space Grotesk', color: '#e8fff4' }}>{title}</h3>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-6" style={{ color: '#8db5a8' }}>{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

// ─── Timeline ─────────────────────────────────────────────────────────────────
export function Timeline({ items = [] }) {
  return (
    <div className="space-y-3">
      {items.filter(Boolean).map((item, i) => (
        <div key={`${item.title || item.action}-${i}`} className="relative pl-8">
          <div className="absolute left-0 top-2 h-3.5 w-3.5 rounded-full" style={{ background: 'rgba(37,242,154,0.25)', border: '1px solid rgba(37,242,154,0.5)', boxShadow: '0 0 10px rgba(37,242,154,0.2)' }} />
          {i !== items.filter(Boolean).length - 1 && (
            <div className="absolute left-[6px] top-5 h-full w-px" style={{ background: 'rgba(56,217,242,0.10)' }} />
          )}
          <div className="card mb-0 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold" style={{ color: '#e8fff4' }}>{item.title || item.action}</p>
              {item.time && <span className="font-mono text-xs" style={{ color: '#4d6b62' }}>{item.time}</span>}
            </div>
            {(item.description || item.note) && (
              <p className="mt-1 text-xs leading-5" style={{ color: '#8db5a8' }}>{item.description || item.note}</p>
            )}
            {item.hash && <HashDisplay value={item.hash} className="mt-2" />}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Hash display ─────────────────────────────────────────────────────────────
export function HashDisplay({ value, label, className = '' }) {
  const shown = value ? `${value.slice(0, 10)}...${value.slice(-6)}` : 'Pending';
  return (
    <div className={className}>
      {label && <p className="mb-1 text-xs font-semibold uppercase tracking-wider" style={{ color: '#4d6b62' }}>{label}</p>}
      <div className="hash-display" onClick={() => value && navigator.clipboard.writeText(value)}>
        <code className="min-w-0 flex-1 truncate">{shown}</code>
        {value && <span className="text-[10px] opacity-60">Copy</span>}
      </div>
    </div>
  );
}

// ─── Network / Sepolia badge ───────────────────────────────────────────────────
export function NetworkBadge({ label = 'Sepolia Verified', active = true }) {
  return (
    <span style={{
      background: 'rgba(37,242,154,0.10)',
      border: '1px solid rgba(37,242,154,0.25)',
      color: '#25f29a',
      borderRadius: 20,
      padding: '5px 14px',
      fontSize: 13,
      fontFamily: 'Manrope',
      fontWeight: 500,
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
    }}>
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: active ? '#25f29a' : '#ff5d6c', boxShadow: active ? '0 0 8px rgba(37,242,154,0.8)' : 'none' }} />
      {label}
    </span>
  );
}

// ─── Filter bar ───────────────────────────────────────────────────────────────
export function FilterBar({ children }) {
  return (
    <div className="card flex flex-col gap-3 md:flex-row md:items-center">{children}</div>
  );
}

// ─── Demo label ───────────────────────────────────────────────────────────────
export function DemoLabel() {
  return (
    <span className="badge-cyan">Demo preview</span>
  );
}

// ─── Quick action ─────────────────────────────────────────────────────────────
export function QuickAction({ to, title, description, accent = 'green', icon: Icon }) {
  const colorMap = {
    green:  { bg: 'rgba(37,242,154,0.10)',  color: '#25f29a' },
    cyan:   { bg: 'rgba(56,217,242,0.10)',  color: '#38d9f2' },
    purple: { bg: 'rgba(155,140,255,0.10)', color: '#9b8cff' },
    amber:  { bg: 'rgba(244,185,66,0.10)',  color: '#f4b942' },
  };
  const c = colorMap[accent] || colorMap.green;
  return (
    <Link to={to} className="quick-tile hover-lift">
      <div style={{ background: c.bg, borderRadius: 10, width: 38, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        {Icon ? <Icon size={18} style={{ color: c.color }} /> : <span style={{ color: c.color, fontWeight: 700, fontSize: 18 }}>+</span>}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold" style={{ color: '#e8fff4', fontFamily: 'Space Grotesk' }}>{title}</p>
        <p className="mt-0.5 text-xs leading-4" style={{ color: '#8db5a8' }}>{description}</p>
      </div>
      <div style={{ width: 24, height: 24, borderRadius: '50%', border: '1px solid rgba(37,242,154,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <span style={{ color: '#25f29a', fontSize: 14, lineHeight: 1 }}>→</span>
      </div>
    </Link>
  );
}

// ─── Section label ────────────────────────────────────────────────────────────
export function SectionLabel({ children }) {
  return (
    <p style={{ fontSize: 10, fontFamily: 'Manrope', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#4d6b62', padding: '14px 16px 4px' }}>
      {children}
    </p>
  );
}

// ─── Glowing DNA cell visual (CSS only) ──────────────────────────────────────
export function GlowCell({ color = '#25f29a', size = 120, className = '' }) {
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ height: size, borderRadius: '10px 10px 0 0' }}>
      <div style={{
        position: 'absolute', inset: 0,
        background: `radial-gradient(circle at 40% 50%, ${color}30 0%, transparent 70%), radial-gradient(circle at 70% 30%, rgba(56,217,242,0.12) 0%, transparent 60%)`,
        backgroundColor: '#07131a',
      }} />
      <div style={{
        position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
        width: 60, height: 60, borderRadius: '50%',
        border: `1px solid ${color}40`,
        boxShadow: `0 0 24px ${color}50, inset 0 0 24px ${color}20`,
        background: `radial-gradient(circle, ${color}15 0%, transparent 70%)`,
      }} />
      <div style={{
        position: 'absolute', top: '20%', left: '20%',
        width: 30, height: 30, borderRadius: '50%',
        background: `${color}20`,
        filter: 'blur(8px)',
      }} />
    </div>
  );
}
