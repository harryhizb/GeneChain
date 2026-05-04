import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts";
import { useApp } from "../App.jsx";
import {
  getAllEdits, getTotalRegistrations, getUserEdits, getRegistrationEvents,
} from "../utils/contract.js";

function StatCard({ label, value, icon, color = "text-accent", loading }) {
  return (
    <div className="stat-card">
      <div className="flex items-center justify-between">
        <span className="text-2xl">{icon}</span>
        {loading ? (
          <div className="spinner w-5 h-5" />
        ) : (
          <span className={`text-2xl font-bold ${color}`}>{value}</span>
        )}
      </div>
      <div className="text-text-dim text-sm mt-1">{label}</div>
    </div>
  );
}

function ActivityItem({ event }) {
  const date = new Date(event.timestamp * 1000);
  return (
    <div className="flex items-start gap-3 py-2.5 border-b border-border/50 last:border-0">
      <div className="w-7 h-7 rounded-full bg-accent/10 border border-accent/20 flex items-center justify-center text-accent text-xs flex-shrink-0 mt-0.5">
        #
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium text-text">Token #{event.tokenId}</span>
          <span className="badge border-accent/30 bg-accent/10 text-accent">{event.licenseType}</span>
        </div>
        <div className="text-xs text-text-dim mt-0.5 font-mono truncate">
          {event.author?.slice(0, 6)}...{event.author?.slice(-4)}
        </div>
        <div className="text-xs text-muted">{date.toLocaleDateString()} {date.toLocaleTimeString()}</div>
      </div>
    </div>
  );
}

function CustomTooltip({ active, payload, label }) {
  if (active && payload && payload.length) {
    return (
      <div className="card text-xs px-3 py-2">
        <div className="text-text-dim">{label}</div>
        <div className="text-accent font-bold">{payload[0].value} registrations</div>
      </div>
    );
  }
  return null;
}

export default function Dashboard() {
  const { walletAddress, isConnected, connectWallet } = useApp();
  const navigate = useNavigate();

  const [stats, setStats] = useState({ total: 0, mine: 0, pending: 0, approved: 0 });
  const [events, setEvents] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, [walletAddress]);

  async function loadDashboardData() {
    setLoading(true);
    try {
      const [total, evts] = await Promise.all([
        getTotalRegistrations().catch(() => 0),
        getRegistrationEvents(20).catch(() => []),
      ]);

      setEvents(evts.slice(0, 5));

      // Build chart data — group events by date
      const byDate = {};
      evts.forEach((e) => {
        const d = new Date(e.timestamp * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric" });
        byDate[d] = (byDate[d] || 0) + 1;
      });
      const chartArr = Object.entries(byDate)
        .slice(-7)
        .map(([date, count]) => ({ date, count }));
      setChartData(chartArr);

      let mine = 0, pending = 0, approved = 0;
      if (walletAddress) {
        const myEdits = await getUserEdits(walletAddress).catch(() => []);
        mine = myEdits.length;
        pending = myEdits.reduce((sum, e) => sum + (e.pendingCount || 0), 0);
        approved = myEdits.reduce((sum, e) => sum + (e.approvedCount || 0), 0);
      }

      setStats({ total, mine, pending, approved });
    } catch (err) {
      console.error("Dashboard load error:", err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="page-title gradient-text">Gene Edit Registry</h1>
          <p className="page-subtitle">Decentralized platform for protecting and licensing gene edits</p>
        </div>
        <button onClick={loadDashboardData} className="btn-secondary text-xs" title="Refresh">
          ↻ Refresh
        </button>
      </div>

      {/* Not connected banner */}
      {!isConnected && (
        <div className="card border-accent/30 bg-accent/5 flex items-center justify-between gap-4">
          <div>
            <div className="font-semibold text-accent">Connect your wallet to get started</div>
            <div className="text-text-dim text-sm mt-0.5">
              MetaMask required to register gene edits and manage licenses.
            </div>
          </div>
          <button onClick={connectWallet} className="btn-primary flex-shrink-0">
            Connect Wallet
          </button>
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Registrations" value={stats.total} icon="🧬" loading={loading} />
        <StatCard label="Your Registrations" value={stats.mine} icon="◈" color="text-info" loading={loading} />
        <StatCard label="Pending Licenses" value={stats.pending} icon="⏳" color="text-warning" loading={loading} />
        <StatCard label="Approved Licenses" value={stats.approved} icon="✓" color="text-success" loading={loading} />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          id="quick-register-btn"
          onClick={() => navigate("/register")}
          className="card-hover flex items-center gap-4 cursor-pointer text-left group"
        >
          <div className="w-12 h-12 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
            🧬
          </div>
          <div>
            <div className="font-semibold text-text">Register New Gene Edit</div>
            <div className="text-xs text-text-dim">Upload FASTA, check similarity, mint NFT</div>
          </div>
          <span className="ml-auto text-text-dim group-hover:text-accent transition-colors">→</span>
        </button>

        <button
          id="quick-my-edits-btn"
          onClick={() => navigate("/my-edits")}
          className="card-hover flex items-center gap-4 cursor-pointer text-left group"
        >
          <div className="w-12 h-12 rounded-xl bg-info/10 border border-info/20 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
            📋
          </div>
          <div>
            <div className="font-semibold text-text">Manage My Edits</div>
            <div className="text-xs text-text-dim">View NFTs, handle license requests</div>
          </div>
          <span className="ml-auto text-text-dim group-hover:text-info transition-colors">→</span>
        </button>
      </div>

      {/* Charts + Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart */}
        <div className="card">
          <h2 className="font-semibold text-text mb-4">Registrations Over Time</h2>
          {chartData.length === 0 ? (
            <div className="flex items-center justify-center h-36 text-text-dim text-sm">
              No registration data yet
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e1e2e" />
                <XAxis dataKey="date" tick={{ fill: "#8888aa", fontSize: 11 }} />
                <YAxis tick={{ fill: "#8888aa", fontSize: 11 }} allowDecimals={false} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(0,255,136,0.05)" }} />
                <Bar dataKey="count" fill="#00ff88" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Recent Activity */}
        <div className="card">
          <div className="section-header">
            <h2 className="font-semibold text-text">Recent Activity</h2>
            <button onClick={() => navigate("/explore")} className="text-xs text-accent hover:underline">
              View all →
            </button>
          </div>
          {loading ? (
            <div className="flex items-center gap-2 text-text-dim text-sm py-4">
              <div className="spinner w-4 h-4" /> Loading...
            </div>
          ) : events.length === 0 ? (
            <div className="text-text-dim text-sm py-8 text-center">
              <div className="text-3xl mb-2">🔬</div>
              No registrations yet. Be the first to register a gene edit!
            </div>
          ) : (
            <div>{events.map((e, i) => <ActivityItem key={i} event={e} />)}</div>
          )}
        </div>
      </div>
    </div>
  );
}
