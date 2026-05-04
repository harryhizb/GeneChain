import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";

// Contexts
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import { Web3Provider } from "./context/Web3Context.jsx";

// Components
import Navbar from "./components/Navbar.jsx";
import Sidebar from "./components/Sidebar.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import AdminRoute from "./components/AdminRoute.jsx";

// Pages
import Landing from "./pages/Landing.jsx";
import Login from "./pages/Login.jsx";
import UserDashboard from "./pages/UserDashboard.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import Explore from "./pages/Explore.jsx";
import Provenance from "./pages/Provenance.jsx";
import RegisterEdit from "./pages/RegisterEdit.jsx";
import MyEdits from "./pages/MyEdits.jsx";
import MyLicenses from "./pages/MyLicenses.jsx";
import LicenseRequests from "./pages/LicenseRequests.jsx";

function AppLayout() {
  const { isAuthenticated } = useAuth();
  
  return (
    <div className="flex flex-col h-screen bg-[#0a0a0f] text-white overflow-hidden">
      <Navbar />
      <div className="flex flex-1 overflow-hidden">
        {isAuthenticated && <Sidebar />}
        <main className="flex-1 overflow-y-auto">
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/explore" element={<Explore />} />
            <Route path="/provenance" element={<Provenance />} />

            {/* User Routes (MetaMask Auth) */}
            <Route path="/dashboard" element={<ProtectedRoute><UserDashboard /></ProtectedRoute>} />
            <Route path="/register" element={<ProtectedRoute><RegisterEdit /></ProtectedRoute>} />
            <Route path="/my-edits" element={<ProtectedRoute><MyEdits /></ProtectedRoute>} />
            <Route path="/my-licenses" element={<ProtectedRoute><MyLicenses /></ProtectedRoute>} />
            <Route path="/license-requests" element={<ProtectedRoute><LicenseRequests /></ProtectedRoute>} />

            {/* Admin Routes (JWT Auth) */}
            <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
            {/* Placeholders for admin sub-pages routing to dashboard for now */}
            <Route path="/admin/all-edits" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
            <Route path="/admin/flagged" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
            <Route path="/admin/stats" element={<AdminRoute><AdminDashboard /></AdminRoute>} />

            {/* Catch All */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Web3Provider>
          <AppLayout />
          <Toaster
            position="top-right"
            toastOptions={{
              style: { background: "#12121a", color: "#ffffff", border: "1px solid #1e1e2e" },
              success: { iconTheme: { primary: "#00ff88", secondary: "#12121a" } },
              error: { iconTheme: { primary: "#ef4444", secondary: "#12121a" } },
              duration: 4000,
            }}
          />
        </Web3Provider>
      </AuthProvider>
    </BrowserRouter>
  );
}
