import { useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import {
  Activity, Award, ChevronLeft, ChevronRight, CircleHelp,
  Dna, FileText, Globe, LayoutDashboard, Lock, LogOut, Menu,
  Network, Plus, Scale, Settings, ShieldCheck, Wifi, X,
} from "lucide-react";

const RESEARCHER_SECTIONS = [
  { label: "Workspace", links: [
    { to: "/dashboard", label: "Overview", icon: LayoutDashboard, end: true },
    { to: "/my-edits", label: "My Registrations", icon: Dna },
    { to: "/license-requests", label: "Licensing", icon: Scale },
  ] },
  { label: "Discover", links: [
    { to: "/explore", label: "Public Registry", icon: Globe },
    { to: "/verify", label: "Verify Certificate", icon: Award },
  ] },
  { label: "Tools", links: [
    { to: "/security", label: "Security & Integrity", icon: ShieldCheck },
    { to: "/events", label: "Blockchain Explorer", icon: Network },
  ] },
  { label: "Account", links: [
    { to: "/profile", label: "DID Profile", icon: Settings },
    { to: "/admin-contact", label: "Help", icon: CircleHelp },
  ] },
];

const ADMIN_SECTIONS = [
  { label: "Monitoring", links: [
    { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
    { to: "/admin/all-edits", label: "Registry", icon: Dna },
    { to: "/admin/certificate-verification", label: "Certificates", icon: Award },
    { to: "/admin/license-agreements", label: "Licensing", icon: FileText },
    { to: "/admin/messages", label: "Support", icon: CircleHelp },
  ] },
  { label: "Analysis", links: [
    { to: "/admin/integrity-inspector", label: "Data Integrity", icon: Lock },
    { to: "/admin/similarity-reports", label: "Similarity Reports", icon: Activity },
    { to: "/admin/events", label: "Contract Events", icon: Network },
    { to: "/admin/system-health", label: "System Health", icon: Wifi },
  ] },
];

function Item({ link, collapsed, close }) {
  const Icon = link.icon;
  return <NavLink to={link.to} end={link.end} onClick={close} title={collapsed ? link.label : undefined} className={({ isActive }) => `flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition ${isActive ? "bg-[#00ff88]/10 text-[#00ff88]" : "text-slate-400 hover:bg-white/[0.04] hover:text-white"}`}>
    <Icon size={18} className="shrink-0" />
    {!collapsed && <span className="truncate">{link.label}</span>}
  </NavLink>;
}

export default function Sidebar() {
  const { isAuthenticated, role, username, name, email, walletAddress, did, authProvider, walletType, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  if (!isAuthenticated) return null;
  const admin = role === "admin";
  const sections = admin ? ADMIN_SECTIONS : RESEARCHER_SECTIONS;
  const displayName = name || username || email || "Researcher";
  const identity = authProvider === "google" ? "Google DID" : admin ? "Read-only admin" : "MetaMask";

  const content = <aside className={`flex h-full flex-col border-r border-white/[0.07] bg-[#081116] transition-all ${collapsed ? "w-[76px]" : "w-[248px]"}`}>
    <div className="flex h-16 items-center justify-between border-b border-white/[0.07] px-4">
      {!collapsed && <div><p className="font-black tracking-tight text-white">GeneChain</p><p className="text-[10px] uppercase tracking-[0.18em] text-slate-500">{admin ? "Command center" : "Research workspace"}</p></div>}
      <button onClick={() => setCollapsed((value) => !value)} className="hidden rounded-lg p-2 text-slate-500 hover:bg-white/5 hover:text-white md:block">{collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}</button>
      <button onClick={() => setOpen(false)} className="rounded-lg p-2 text-slate-500 md:hidden"><X size={19} /></button>
    </div>

    {!admin && <div className={`p-3 ${collapsed ? "px-2" : ""}`}>
      <NavLink to="/register" onClick={() => setOpen(false)} className={`flex h-11 items-center justify-center gap-2 rounded-xl bg-[#00ff88] font-black text-[#04110b] transition hover:bg-[#33ff9f] ${collapsed ? "px-0" : "px-4"}`}><Plus size={18} />{!collapsed && "Register Gene Edit"}</NavLink>
    </div>}

    <nav className="flex-1 overflow-y-auto px-2 pb-4">
      {sections.map((section) => <div key={section.label} className="mt-3">
        {!collapsed && <p className="mb-1 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-600">{section.label}</p>}
        <div className="space-y-1">{section.links.map((link) => <Item key={link.to} link={link} collapsed={collapsed} close={() => setOpen(false)} />)}</div>
      </div>)}
    </nav>

    <div className="border-t border-white/[0.07] p-3">
      {!collapsed && <div className="mb-3 min-w-0 rounded-xl bg-white/[0.03] p-3">
        <div className="flex items-center gap-2"><span className="h-2 w-2 shrink-0 rounded-full bg-[#00ff88]" /><p className="truncate text-sm font-bold text-white">{displayName}</p></div>
        <p className="mt-1 text-xs text-slate-500">{identity}{walletType === "embedded" ? " · Embedded wallet" : ""}</p>
        <p className="mt-1 truncate font-mono text-[10px] text-slate-600">{did || walletAddress || ""}</p>
      </div>}
      <button onClick={logout} title={collapsed ? "Sign out" : undefined} className="flex h-10 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-slate-500 transition hover:bg-red-400/10 hover:text-red-300"><LogOut size={18} />{!collapsed && "Sign out"}</button>
    </div>
  </aside>;

  return <>
    <button onClick={() => setOpen(true)} className="fixed bottom-5 left-5 z-[70] flex h-12 w-12 items-center justify-center rounded-2xl bg-[#00ff88] text-black shadow-xl md:hidden" aria-label="Open navigation"><Menu size={21} /></button>
    <div className="hidden shrink-0 md:block">{content}</div>
    {open && <div className="fixed inset-0 z-[80] md:hidden"><button className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setOpen(false)} aria-label="Close navigation" /><div className="relative h-full w-[278px]">{content}</div></div>}
  </>;
}
