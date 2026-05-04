import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading, role } = useAuth();
  if (isLoading) return <div className="p-12 text-center text-[#00ff88]">Loading session...</div>;
  if (!isAuthenticated) return <Navigate to="/" replace />;
  if (role !== "researcher") return <Navigate to="/" replace />;
  return children;
}
