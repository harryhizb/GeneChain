import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const USER_LINKS = [
  ["/dashboard", "Dashboard"],
  ["/register", "Register Edit"],
  ["/my-edits", "My Edits"],
  ["/my-licenses", "My Licenses"],
  ["/license-requests", "License Requests"],
  ["/explore", "Explore"],
  ["/provenance", "Provenance"],
];

const ADMIN_LINKS = [
  ["/admin", "Admin Dashboard"],
  ["/admin#all-edits", "All Edits"],
  ["/admin#flagged", "Flagged"],
  ["/admin#stats", "Stats"],
];

export default function Sidebar() {
  const { isAuthenticated, role, logout } = useAuth();
  if (!isAuthenticated) return null;
  const links = role === "admin" ? ADMIN_LINKS : USER_LINKS;
  return (
    <aside className="hidden w-64 shrink-0 border-r border-[#1e1e2e] bg-[#0a0a0f] p-4 md:block">
      <div className="mb-4 px-3 text-xs font-bold uppercase tracking-wider text-[#6b7280]">{role === "admin" ? "Admin" : "Researcher"}</div>
      <div className="space-y-1">
        {links.map(([to, label]) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/admin" || to === "/dashboard"}
            className={({ isActive }) => `block rounded-lg px-3 py-2.5 text-sm transition ${isActive ? "border border-[#00ff88]/20 bg-[#00ff88]/10 font-semibold text-[#00ff88]" : "text-[#9ca3af] hover:bg-[#1e1e2e] hover:text-white"}`}
          >
            {label}
          </NavLink>
        ))}
      </div>
      <button onClick={logout} className="mt-6 w-full rounded-lg border border-[#1e1e2e] px-3 py-2 text-left text-sm text-[#9ca3af] transition hover:text-white">
        {role === "admin" ? "Logout" : "Disconnect"}
      </button>
    </aside>
  );
}
