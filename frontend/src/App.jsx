import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";

// Contexts
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import { Web3Provider } from "./context/Web3Context.jsx";
import { NotificationProvider } from "./context/NotificationContext.jsx";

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
import RegisterEdit from "./pages/RegisterEdit.jsx";
import MyEdits from "./pages/MyEdits.jsx";
import MyLicenses from "./pages/MyLicenses.jsx";
import LicenseRequests from "./pages/LicenseRequests.jsx";
import VerifyCertificate from "./pages/VerifyCertificate.jsx";
import SimilarityReport from "./pages/SimilarityReport.jsx";
import LicenseAgreementDetail from "./pages/LicenseAgreementDetail.jsx";
import LicenseVerify from "./pages/LicenseVerify.jsx";
import LicenseAccess from "./pages/LicenseAccess.jsx";
import Profile from "./pages/Profile.jsx";
import ResearcherPublicProfile from "./pages/ResearcherPublicProfile.jsx";
import Institutions from "./pages/Institutions.jsx";
import InstitutionDetail from "./pages/InstitutionDetail.jsx";
import IntegrityInspectorPage from "./pages/IntegrityInspectorPage.jsx";
import SimilarityReports from "./pages/SimilarityReports.jsx";
import Researchers from "./pages/Researchers.jsx";
import AdminContact from "./pages/AdminContact.jsx";
import AdminMessages from "./pages/AdminMessages.jsx";
import SecurityCenter from "./pages/SecurityCenter.jsx";
import SystemHealth from "./pages/SystemHealth.jsx";
import EventExplorer from "./pages/EventExplorer.jsx";

function AppLayout() {
  const { isAuthenticated } = useAuth();
  
  return (
    <div className="app-shell flex h-screen flex-col overflow-hidden">
      <Navbar />
      <div className="flex flex-1 overflow-hidden">
        {isAuthenticated && <Sidebar />}
        <main className="flex-1 overflow-y-auto">
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/explore" element={<Explore />} />
            <Route path="/verify" element={<VerifyCertificate />} />
            <Route path="/verify/:certificateId" element={<VerifyCertificate />} />
            <Route path="/verify/token/:tokenId" element={<VerifyCertificate />} />
            <Route path="/verify/hash/:sequenceHash" element={<VerifyCertificate />} />
            <Route path="/researchers" element={<Researchers />} />
            <Route path="/researchers/:address" element={<ResearcherPublicProfile />} />
            <Route path="/admin-contact" element={<AdminContact />} />
            <Route path="/institutions" element={<Institutions />} />
            <Route path="/institutions/:id" element={<InstitutionDetail />} />
            <Route path="/security" element={<SecurityCenter />} />
            <Route path="/events" element={<EventExplorer />} />

            {/* User Routes (MetaMask Auth) */}
            <Route path="/dashboard" element={<ProtectedRoute><UserDashboard /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/register" element={<ProtectedRoute><RegisterEdit /></ProtectedRoute>} />
            <Route path="/my-edits" element={<ProtectedRoute><MyEdits /></ProtectedRoute>} />
            <Route path="/my-licenses" element={<ProtectedRoute><MyLicenses /></ProtectedRoute>} />
            <Route path="/license-requests" element={<ProtectedRoute><LicenseRequests /></ProtectedRoute>} />
            <Route path="/licenses/agreement/:agreementId" element={<ProtectedRoute><LicenseAgreementDetail /></ProtectedRoute>} />
            <Route path="/licenses/verify/:agreementId" element={<LicenseVerify />} />
            <Route path="/licenses/:agreementId/access" element={<ProtectedRoute><LicenseAccess /></ProtectedRoute>} />
            <Route path="/similarity/report/:geneEditId" element={<ProtectedRoute><SimilarityReport /></ProtectedRoute>} />

            {/* Admin Routes (JWT Auth) */}
            <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
            <Route path="/admin/all-edits" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
            <Route path="/admin/flagged" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
            <Route path="/admin/stats" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
            <Route path="/admin/institutions" element={<AdminRoute><Institutions /></AdminRoute>} />
            <Route path="/admin/similarity-reports" element={<AdminRoute><SimilarityReports /></AdminRoute>} />
            <Route path="/admin/certificate-verification" element={<AdminRoute><VerifyCertificate /></AdminRoute>} />
            <Route path="/admin/integrity-inspector" element={<AdminRoute><IntegrityInspectorPage /></AdminRoute>} />
            <Route path="/admin/license-agreements" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
            <Route path="/admin/messages" element={<AdminRoute><AdminMessages /></AdminRoute>} />
            <Route path="/admin/system-health" element={<AdminRoute><SystemHealth /></AdminRoute>} />
            <Route path="/admin/events" element={<AdminRoute><EventExplorer /></AdminRoute>} />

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
          <NotificationProvider>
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
          </NotificationProvider>
        </Web3Provider>
      </AuthProvider>
    </BrowserRouter>
  );
}
