import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useApp } from "../App.jsx";
import ConnectWallet from "./ConnectWallet.jsx";

const NAV_ITEMS = [
  { path: "/", label: "Dashboard", icon: "⬡", exact: true },
  { path: "/register", label: "Register Edit", icon: "＋" },
  { path: "/my-edits", label: "My Edits", icon: "◈" },
  { path: "/explore", label: "Explore", icon: "⊕" },
  { path: "/similarity", label: "Similarity Check", icon: "≋" },
  { path: "/provenance", label: "Provenance", icon: "◎" },
  { path: "/admin", label: "Admin Panel", icon: "⚙", adminOnly: true },
];

export default function Navbar() {
  const { sidebarOpen, setSidebarOpen, isAdmin } = useApp();
  const location = useLocation();

  const visibleItems = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  return (
    <>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-30
          flex flex-col bg-card border-r border-border
          transition-all duration-300 ease-in-out
          ${sidebarOpen ? "w-60" : "w-16"}
          h-full overflow-hidden
        `}
      >
        {/* Logo */}
        <div className="flex items-center h-16 px-4 border-b border-border flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-accent/10 border border-accent/30 flex items-center justify-center flex-shrink-0 text-accent font-bold text-sm">
              G
            </div>
            {sidebarOpen && (
              <div className="min-w-0">
                <div className="text-sm font-bold text-text truncate">GeneChain</div>
                <div className="text-xs text-text-dim truncate">Gene Edit Registry</div>
              </div>
            )}
          </div>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="ml-auto flex-shrink-0 text-text-dim hover:text-accent transition-colors p-1"
            aria-label="Toggle sidebar"
          >
            {sidebarOpen ? "◀" : "▶"}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 px-2 overflow-y-auto">
          <div className="space-y-1">
            {visibleItems.map((item) => {
              const isActive = item.exact
                ? location.pathname === item.path
                : location.pathname.startsWith(item.path);
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  title={!sidebarOpen ? item.label : undefined}
                  className={`
                    flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
                    transition-all duration-150 group relative
                    ${isActive
                      ? "bg-accent/10 text-accent border border-accent/20"
                      : "text-text-dim hover:text-text hover:bg-border/50"}
                  `}
                >
                  <span className={`text-base flex-shrink-0 ${isActive ? "text-accent" : "text-text-dim group-hover:text-text"}`}>
                    {item.icon}
                  </span>
                  {sidebarOpen && (
                    <span className="truncate">{item.label}</span>
                  )}
                  {isActive && (
                    <span className="absolute right-2 w-1.5 h-1.5 rounded-full bg-accent flex-shrink-0" />
                  )}
                </NavLink>
              );
            })}
          </div>
        </nav>

        {/* Wallet section */}
        <div className="border-t border-border p-3 flex-shrink-0">
          <ConnectWallet compact={!sidebarOpen} />
        </div>
      </aside>
    </>
  );
}
