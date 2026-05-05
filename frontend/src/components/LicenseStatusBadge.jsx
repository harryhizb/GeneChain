import StatusBadge from "./StatusBadge.jsx";

export default function LicenseStatusBadge({ status, verificationStatus }) {
  if (verificationStatus === "verified") return <StatusBadge status="verified" />;
  return <StatusBadge status={status || "pending"} />;
}
